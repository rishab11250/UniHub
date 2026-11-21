import { z } from "zod";
import { BOOKING_STATUSES } from "@/lib/constants";

export const approveBookingSchema = z
  .object({
    managerNotes: z
      .string()
      .trim()
      .max(1000, "Manager notes cannot exceed 1000 characters")
      .optional()
      .default(""),
  })
  .strict();

export const rejectBookingSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(1, "Rejection reason is required")
      .max(1000, "Rejection reason cannot exceed 1000 characters"),
    managerNotes: z
      .string()
      .trim()
      .max(1000, "Manager notes cannot exceed 1000 characters")
      .optional()
      .default(""),
  })
  .strict();

export const issueBookingSchema = z
  .object({
    managerNotes: z
      .string()
      .trim()
      .max(1000, "Manager notes cannot exceed 1000 characters")
      .optional()
      .default(""),
  })
  .strict();

export const returnBookingSchema = z
  .object({
    returnCondition: z.enum(["good", "damaged", "missing"]).optional(),
    condition: z.enum(["good", "damaged", "missing"]).optional(),
    managerNotes: z
      .string()
      .trim()
      .max(1000, "Manager notes cannot exceed 1000 characters")
      .optional()
      .default(""),
    actorRole: z.string().optional(),
  })
  .transform((data) => ({
    returnCondition: (data.returnCondition || data.condition || "good") as "good" | "damaged" | "missing",
    managerNotes: data.managerNotes || "",
    actorRole: data.actorRole,
  }));

export const cancelBookingSchema = z
  .object({
    studentEmail: z.string().trim().email().optional(),
    cancellationReason: z
      .string()
      .trim()
      .max(1000, "Cancellation reason cannot exceed 1000 characters")
      .optional(),
    reason: z
      .string()
      .trim()
      .max(1000)
      .optional(),
    actorRole: z.string().optional(),
  })
  .transform((data) => ({
    studentEmail: data.studentEmail,
    cancellationReason: data.cancellationReason || data.reason || "",
    actorRole: data.actorRole,
  }));

export const managerBookingQuerySchema = z
  .object({
    search: z.string().trim().optional(),
    status: z.enum(BOOKING_STATUSES).optional(),
    category: z.string().trim().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export type ApproveBookingInput = z.infer<typeof approveBookingSchema>;
export type RejectBookingInput = z.infer<typeof rejectBookingSchema>;
export type IssueBookingInput = z.infer<typeof issueBookingSchema>;
export type ReturnBookingInput = z.infer<typeof returnBookingSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type ManagerBookingQueryParamsInput = z.infer<typeof managerBookingQuerySchema>;
