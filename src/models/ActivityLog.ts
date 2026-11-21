import mongoose, { Schema, Document, Model } from "mongoose";

export interface IActivityLogDocument extends Document {
  bookingId: mongoose.Types.ObjectId;
  action:
    | "submitted"
    | "approved"
    | "rejected"
    | "issued"
    | "returned"
    | "cancelled";
  description: string;
  actor: {
    role: "student" | "manager" | "system";
    name?: string;
    email?: string;
  };
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLogDocument>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking ID is required"],
      index: true,
    },
    action: {
      type: String,
      required: [true, "Action is required"],
      enum: [
        "submitted",
        "approved",
        "rejected",
        "issued",
        "returned",
        "cancelled",
      ],
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    actor: {
      role: {
        type: String,
        enum: ["student", "manager", "system"],
        default: "manager",
      },
      name: { type: String, trim: true },
      email: { type: String, trim: true },
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

ActivityLogSchema.index({ bookingId: 1, createdAt: -1 });

export const ActivityLog: Model<IActivityLogDocument> =
  mongoose.models?.ActivityLog ||
  mongoose.model<IActivityLogDocument>("ActivityLog", ActivityLogSchema);

export default ActivityLog;
