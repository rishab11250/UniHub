import mongoose, { FilterQuery } from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Resource, { IResourceDocument } from "@/models/Resource";
import Booking from "@/models/Booking";
import {
  CreateResourceInput,
  UpdateResourceInput,
  ResourceQueryParamsInput,
} from "@/validators/resource.schema";
import { PaginatedResponse, IResource } from "@/types";

export class CommitmentViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CommitmentViolationError";
  }
}

/**
 * Escapes special characters for safe regular expression queries.
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Maps raw Mongoose document to clean serialized IResource type.
 */
function mapResourceDocument(doc: {
  _id: mongoose.Types.ObjectId | string;
  name: string;
  description: string;
  category: string;
  location: {
    building: string;
    floor: string;
    room: string;
  };
  totalQuantity: number;
  maintenanceQuantity?: number;
  damagedQuantity?: number;
  missingQuantity?: number;
  lockVersion?: number;
  images?: string[];
  instructions?: string;
  status: "active" | "inactive" | "maintenance";
  createdAt: Date | string;
  updatedAt: Date | string;
}): IResource {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    category: doc.category,
    location: {
      building: doc.location?.building ?? "",
      floor: doc.location?.floor ?? "",
      room: doc.location?.room ?? "",
    },
    totalQuantity: doc.totalQuantity,
    maintenanceQuantity: doc.maintenanceQuantity ?? 0,
    damagedQuantity: doc.damagedQuantity ?? 0,
    missingQuantity: doc.missingQuantity ?? 0,
    lockVersion: doc.lockVersion ?? 0,
    images: doc.images ?? [],
    instructions: doc.instructions ?? "",
    status: doc.status,
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : String(doc.updatedAt),
  };
}

export class ResourceService {
  /**
   * List resources with safe search, category/status filtering, and pagination.
   */
  static async listResources(
    params: ResourceQueryParamsInput
  ): Promise<PaginatedResponse<IResource>> {
    await connectToDatabase();

    const { page, limit, search, category, status } = params;
    const query: FilterQuery<IResourceDocument> = {};

    if (category) {
      query.category = String(category);
    }

    if (status) {
      query.status = status;
    }

    if (search) {
      const sanitized = escapeRegex(search.trim());
      query.$or = [
        { name: { $regex: sanitized, $options: "i" } },
        { description: { $regex: sanitized, $options: "i" } },
        { "location.building": { $regex: sanitized, $options: "i" } },
        { "location.room": { $regex: sanitized, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [resources, total] = await Promise.all([
      Resource.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Resource.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      success: true,
      data: resources.map(mapResourceDocument),
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Retrieve a single resource by its MongoDB ObjectId.
   */
  static async getResourceById(id: string): Promise<IResource | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    await connectToDatabase();
    const resource = await Resource.findById(id).lean();

    if (!resource) {
      return null;
    }

    return mapResourceDocument(resource);
  }

  /**
   * Create a new resource record.
   */
  static async createResource(data: CreateResourceInput): Promise<IResource> {
    await connectToDatabase();
    const resource = await Resource.create(data);
    const lean = resource.toObject();

    return mapResourceDocument(lean);
  }

  /**
   * Update an existing resource safely with commitment verification.
   */
  static async updateResource(
    id: string,
    data: UpdateResourceInput
  ): Promise<IResource | null> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    await connectToDatabase();

    const existing = await Resource.findById(id).lean();
    if (!existing) {
      return null;
    }

    // Verify inventory commitments before reducing totalQuantity
    if (data.totalQuantity !== undefined && data.totalQuantity < existing.totalQuantity) {
      const now = new Date();
      const [issuedDocs, approvedDocs] = await Promise.all([
        Booking.find({
          resourceId: id,
          status: "issued",
          returnedAt: null,
        }).select("quantity").lean(),
        Booking.find({
          resourceId: id,
          status: "approved",
          endAt: { $gt: now },
        }).select("quantity").lean(),
      ]);

      const checkedOut = issuedDocs.reduce((sum, b) => sum + b.quantity, 0);
      const reserved = approvedDocs.reduce((sum, b) => sum + b.quantity, 0);
      const damaged = existing.damagedQuantity || 0;
      const missing = existing.missingQuantity || 0;
      const committedUnits = checkedOut + reserved + damaged + missing;

      if (data.totalQuantity < committedUnits) {
        throw new CommitmentViolationError(
          `Cannot reduce total quantity to ${data.totalQuantity}. Resource has ${committedUnits} committed units (${checkedOut} checked out, ${reserved} reserved, ${damaged} damaged, ${missing} missing).`
        );
      }
    }

    // Verify active commitments before deactivation
    if (data.status === "inactive" && existing.status !== "inactive") {
      const activeBookings = await Booking.countDocuments({
        resourceId: id,
        status: { $in: ["approved", "issued"] },
      });

      if (activeBookings > 0) {
        throw new CommitmentViolationError(
          `Cannot deactivate resource while it has ${activeBookings} active reservation(s) or issued checkouts.`
        );
      }
    }

    // Flatten nested location to avoid blowing away sibling location fields
    const updatePayload: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(data)) {
      if (key === "location" && value && typeof value === "object") {
        for (const [locKey, locVal] of Object.entries(value)) {
          if (locVal !== undefined) {
            updatePayload[`location.${locKey}`] = locVal;
          }
        }
      } else if (
        value !== undefined &&
        key !== "_id" &&
        key !== "createdAt" &&
        key !== "updatedAt" &&
        key !== "__v"
      ) {
        updatePayload[key] = value;
      }
    }

    const updated = await Resource.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return null;
    }

    return mapResourceDocument(updated);
  }

  /**
   * Safely deactivate a resource instead of permanent deletion.
   */
  static async deactivateResource(
    id: string
  ): Promise<{ resource: IResource | null; alreadyInactive: boolean }> {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return { resource: null, alreadyInactive: false };
    }

    await connectToDatabase();
    const existing = await Resource.findById(id).lean();

    if (!existing) {
      return { resource: null, alreadyInactive: false };
    }

    if (existing.status === "inactive") {
      return { resource: mapResourceDocument(existing), alreadyInactive: true };
    }

    // Block deactivation if active approved or issued bookings exist
    const activeBookings = await Booking.countDocuments({
      resourceId: id,
      status: { $in: ["approved", "issued"] },
    });

    if (activeBookings > 0) {
      throw new CommitmentViolationError(
        `Cannot deactivate resource while it has ${activeBookings} active reservation(s) or issued checkouts.`
      );
    }

    const deactivated = await Resource.findByIdAndUpdate(
      id,
      { $set: { status: "inactive" } },
      { new: true }
    ).lean();

    return {
      resource: deactivated ? mapResourceDocument(deactivated) : null,
      alreadyInactive: false,
    };
  }
}
