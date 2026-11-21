import { z } from "zod";
import mongoose from "mongoose";
import { BOOKING_STATUSES } from "@/lib/constants";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createBookingSchema = z
  .object({
    resourceId: z
      .string()
      .trim()
      .regex(objectIdRegex, "Invalid resource ID format"),
    studentName: z
      .string()
      .trim()
      .min(1, "Student name is required")
      .max(100, "Student name cannot exceed 100 characters"),
    studentEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("A valid student email address is required"),
    studentId: z
      .string()
      .trim()
      .min(1, "Student ID is required")
      .max(50, "Student ID cannot exceed 50 characters"),
    department: z
      .string()
      .trim()
      .min(1, "Department is required")
      .max(100, "Department cannot exceed 100 characters"),
    purpose: z
      .string()
      .trim()
      .min(1, "Booking purpose is required")
      .max(1000, "Purpose cannot exceed 1000 characters"),
    quantity: z
      .number({ invalid_type_error: "Quantity must be a number" })
      .int("Quantity must be an integer")
      .min(1, "Quantity must be at least 1"),
    startAt: z.coerce.date({
      errorMap: () => ({ message: "Start date and time is invalid" }),
    }),
    endAt: z.coerce.date({
      errorMap: () => ({ message: "End date and time is invalid" }),
    }),
  })
  .strict()
  .refine(
    (data) => {
      // Must be in the future (with 2-minute grace period for clock skew / network transmission)
      return data.startAt.getTime() > Date.now() - 120000;
    },
    {
      message: "Start date and time must be in the future",
      path: ["startAt"],
    }
  )
  .refine(
    (data) => {
      return data.endAt.getTime() > data.startAt.getTime();
    },
    {
      message: "End date and time must be after start date and time",
      path: ["endAt"],
    }
  );

export const availabilityQuerySchema = z
  .object({
    startAt: z.coerce.date({
      errorMap: () => ({ message: "Valid startAt timestamp is required" }),
    }),
    endAt: z.coerce.date({
      errorMap: () => ({ message: "Valid endAt timestamp is required" }),
    }),
    quantity: z.coerce.number().int().min(1).default(1),
  })
  .strict()
  .refine(
    (data) => data.endAt.getTime() > data.startAt.getTime(),
    {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }
  );

export const bookingQuerySchema = z
  .object({
    studentEmail: z
      .string({ required_error: "studentEmail query parameter is required to access reservation history" })
      .trim()
      .email("Valid student email format is required"),
    status: z.enum(BOOKING_STATUSES).optional(),
    resourceId: z
      .string()
      .trim()
      .regex(objectIdRegex, "Invalid resource ID format")
      .optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>;
export type BookingQueryParamsInput = z.infer<typeof bookingQuerySchema>;
