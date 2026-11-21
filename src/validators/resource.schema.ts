import { z } from "zod";
import { RESOURCE_CATEGORIES, RESOURCE_STATUSES } from "@/lib/constants";

export const locationSchema = z
  .object({
    building: z.string().trim().min(1, "Building is required").max(100),
    floor: z.string().trim().min(1, "Floor is required").max(50),
    room: z.string().trim().min(1, "Room is required").max(50),
  })
  .strict();

export const updateLocationSchema = z
  .object({
    building: z.string().trim().min(1, "Building cannot be empty").max(100).optional(),
    floor: z.string().trim().min(1, "Floor cannot be empty").max(50).optional(),
    room: z.string().trim().min(1, "Room cannot be empty").max(50).optional(),
  })
  .strict();

export const createResourceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Resource name is required")
      .max(120, "Name cannot exceed 120 characters"),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(2000, "Description cannot exceed 2000 characters"),
    category: z
      .string()
      .trim()
      .min(1, "Category is required"),
    location: locationSchema,
    totalQuantity: z
      .number({ invalid_type_error: "Total quantity must be a number" })
      .int("Total quantity must be an integer")
      .min(1, "Total quantity must be at least 1"),
    images: z
      .array(z.string().url("Image URL must be valid"))
      .default([]),
    instructions: z
      .string()
      .trim()
      .max(2000, "Instructions cannot exceed 2000 characters")
      .optional()
      .default(""),
    status: z.enum(RESOURCE_STATUSES).default("active"),
  })
  .strict();

export const updateResourceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Resource name cannot be empty")
      .max(120, "Name cannot exceed 120 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .min(1, "Description cannot be empty")
      .max(2000, "Description cannot exceed 2000 characters")
      .optional(),
    category: z
      .string()
      .trim()
      .min(1, "Category cannot be empty")
      .optional(),
    location: updateLocationSchema.optional(),
    totalQuantity: z
      .number({ invalid_type_error: "Total quantity must be a number" })
      .int("Total quantity must be an integer")
      .min(1, "Total quantity must be at least 1")
      .optional(),
    images: z
      .array(z.string().url("Image URL must be valid"))
      .optional(),
    instructions: z
      .string()
      .trim()
      .max(2000, "Instructions cannot exceed 2000 characters")
      .optional(),
    status: z.enum(RESOURCE_STATUSES).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
  );

export const resourceQuerySchema = z
  .object({
    search: z.string().trim().optional(),
    category: z.string().trim().optional(),
    status: z.enum(RESOURCE_STATUSES).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
export type ResourceQueryParamsInput = z.infer<typeof resourceQuerySchema>;
