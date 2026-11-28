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
    building: z.string().trim().optional(),
    status: z.enum(RESOURCE_STATUSES).optional(),
    from: z.coerce.date({ invalid_type_error: "'from' must be a valid ISO datetime" }).optional(),
    to: z.coerce.date({ invalid_type_error: "'to' must be a valid ISO datetime" }).optional(),
    quantity: z.coerce
      .number({ invalid_type_error: "'quantity' must be a valid integer" })
      .int("'quantity' must be an integer")
      .min(1, "'quantity' must be at least 1")
      .default(1),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasFrom = data.from !== undefined;
    const hasTo = data.to !== undefined;
    if (hasFrom !== hasTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: hasFrom ? ["to"] : ["from"],
        message: "Both 'from' and 'to' query parameters are required together",
      });
    }
    if (hasFrom && hasTo && data.to!.getTime() <= data.from!.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "'to' must be strictly after 'from'",
      });
    }
  });

export const unavailableQuerySchema = z
  .object({
    from: z.coerce.date({ invalid_type_error: "'from' must be a valid ISO datetime" }),
    to: z.coerce.date({ invalid_type_error: "'to' must be a valid ISO datetime" }),
    quantity: z.coerce
      .number({ invalid_type_error: "'quantity' must be a valid integer" })
      .int("'quantity' must be an integer")
      .min(1, "'quantity' must be at least 1")
      .default(1),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.to.getTime() <= data.from.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "'to' must be strictly after 'from'",
      });
    }
    const maxRangeMs = 31 * 24 * 60 * 60 * 1000;
    if (data.to.getTime() - data.from.getTime() > maxRangeMs) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "Date range cannot exceed 31 days",
      });
    }
  });

export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
export type ResourceQueryParamsInput = z.infer<typeof resourceQuerySchema>;
export type UnavailableQueryParamsInput = z.infer<typeof unavailableQuerySchema>;
