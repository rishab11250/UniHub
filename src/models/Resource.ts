import mongoose, { Schema, Document, Model } from "mongoose";

export interface IResourceDocument extends Document {
  name: string;
  description: string;
  category: string;
  location: {
    building: string;
    floor: string;
    room: string;
  };
  totalQuantity: number;
  maintenanceQuantity: number;
  damagedQuantity: number;
  missingQuantity: number;
  lockVersion: number;
  images: string[];
  instructions?: string;
  status: "active" | "inactive" | "maintenance";
  seeded?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LocationSchema = new Schema(
  {
    building: {
      type: String,
      required: [true, "Building is required"],
      trim: true,
      maxlength: [100, "Building cannot exceed 100 characters"],
    },
    floor: {
      type: String,
      required: [true, "Floor is required"],
      trim: true,
      maxlength: [50, "Floor cannot exceed 50 characters"],
    },
    room: {
      type: String,
      required: [true, "Room is required"],
      trim: true,
      maxlength: [50, "Room cannot exceed 50 characters"],
    },
  },
  { _id: false }
);

const ResourceSchema = new Schema<IResourceDocument>(
  {
    name: {
      type: String,
      required: [true, "Resource name is required"],
      trim: true,
      maxlength: [120, "Resource name cannot exceed 120 characters"],
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      index: true,
    },
    location: {
      type: LocationSchema,
      required: [true, "Location is required"],
    },
    totalQuantity: {
      type: Number,
      required: [true, "Total quantity is required"],
      min: [1, "Total quantity must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Total quantity must be an integer",
      },
    },
    maintenanceQuantity: {
      type: Number,
      default: 0,
      min: [0, "Maintenance quantity cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Maintenance quantity must be an integer",
      },
    },
    damagedQuantity: {
      type: Number,
      default: 0,
      min: [0, "Damaged quantity cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Damaged quantity must be an integer",
      },
    },
    missingQuantity: {
      type: Number,
      default: 0,
      min: [0, "Missing quantity cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Missing quantity must be an integer",
      },
    },
    lockVersion: {
      type: Number,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: "Lock version must be an integer",
      },
    },
    images: {
      type: [String],
      default: [],
    },
    instructions: {
      type: String,
      trim: true,
      default: "",
      maxlength: [2000, "Instructions cannot exceed 2000 characters"],
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive", "maintenance"],
        message: "{VALUE} is not a valid status",
      },
      default: "active",
      index: true,
    },
    seeded: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

ResourceSchema.index({ name: "text", description: "text" });

export const Resource: Model<IResourceDocument> =
  mongoose.models?.Resource ||
  mongoose.model<IResourceDocument>("Resource", ResourceSchema);

export default Resource;
