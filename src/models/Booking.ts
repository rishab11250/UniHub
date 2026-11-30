import mongoose, { Schema, Document, Model } from "mongoose";
import { BOOKING_STATUSES, BookingStatus } from "@/lib/constants";

export interface IBookingDocument extends Document {
  bookingCode: string;
  resourceId: mongoose.Types.ObjectId;
  studentName: string;
  studentEmail: string;
  studentId: string;
  department: string;
  purpose: string;
  quantity: number;
  startAt: Date;
  endAt: Date;
  status: BookingStatus;
  managerNotes?: string;
  approvedAt?: Date;
  issuedAt?: Date;
  returnedAt?: Date;
  returnCondition?: string;
  seeded?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBookingDocument>(
  {
    bookingCode: {
      type: String,
      required: [true, "Booking code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    resourceId: {
      type: Schema.Types.ObjectId,
      ref: "Resource",
      required: [true, "Resource reference is required"],
      index: true,
    },
    studentName: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
      maxlength: [100, "Student name cannot exceed 100 characters"],
    },
    studentEmail: {
      type: String,
      required: [true, "Student email is required"],
      trim: true,
      lowercase: true,
      index: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    studentId: {
      type: String,
      required: [true, "Student ID is required"],
      trim: true,
      maxlength: [50, "Student ID cannot exceed 50 characters"],
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
      maxlength: [100, "Department cannot exceed 100 characters"],
    },
    purpose: {
      type: String,
      required: [true, "Booking purpose is required"],
      trim: true,
      maxlength: [1000, "Booking purpose cannot exceed 1000 characters"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },
    startAt: {
      type: Date,
      required: [true, "Start date and time is required"],
    },
    endAt: {
      type: Date,
      required: [true, "End date and time is required"],
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: "{VALUE} is not a valid booking status",
      },
      default: "pending",
      index: true,
    },
    managerNotes: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Manager notes cannot exceed 1000 characters"],
    },
    approvedAt: {
      type: Date,
    },
    issuedAt: {
      type: Date,
    },
    returnedAt: {
      type: Date,
    },
    returnCondition: {
      type: String,
      trim: true,
      maxlength: [500, "Return condition cannot exceed 500 characters"],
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

// Compound indexes for availability querying and student history
BookingSchema.index({ resourceId: 1, status: 1, startAt: 1, endAt: 1 });
BookingSchema.index({ studentEmail: 1, createdAt: -1 });

export const Booking: Model<IBookingDocument> =
  mongoose.models?.Booking ||
  mongoose.model<IBookingDocument>("Booking", BookingSchema);

export default Booking;
