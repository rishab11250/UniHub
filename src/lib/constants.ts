export const RESOURCE_CATEGORIES = [
  "Lab Equipment",
  "Audio/Visual",
  "Computing",
  "Study Spaces",
  "Sports Equipment",
  "Musical Instruments",
  "Other",
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const RESOURCE_STATUSES = ["active", "inactive", "maintenance"] as const;

export type ResourceStatus = (typeof RESOURCE_STATUSES)[number];

export const BOOKING_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
  "issued",
  "returned",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 50;
