import { BookingStatus } from "@/lib/constants";
import { IResource } from "./resource";

export type { BookingStatus };

export interface IBooking {
  _id: string;
  bookingCode: string;
  resourceId: string | IResource;
  studentName: string;
  studentEmail: string;
  studentId: string;
  department: string;
  purpose: string;
  quantity: number;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  managerNotes?: string;
  approvedAt?: string;
  issuedAt?: string;
  returnedAt?: string;
  returnCondition?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityResult {
  resourceId: string;
  totalQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  requestedQuantity: number;
  canRequest: boolean;
  startAt: string;
  endAt: string;
}

export interface BookingQueryParams {
  studentEmail?: string;
  status?: BookingStatus;
  resourceId?: string;
  page?: number;
  limit?: number;
}
