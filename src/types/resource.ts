import { ResourceCategory, ResourceStatus } from "@/lib/constants";

export interface ResourceLocation {
  building: string;
  floor: string;
  room: string;
}

export interface IResource {
  _id: string;
  name: string;
  description: string;
  category: ResourceCategory | string;
  location: ResourceLocation;
  totalQuantity: number;
  maintenanceQuantity?: number;
  damagedQuantity?: number;
  missingQuantity?: number;
  lockVersion?: number;
  availableQuantity?: number;
  images: string[];
  instructions?: string;
  status: ResourceStatus;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ResourceQueryParams {
  search?: string;
  category?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  details?: unknown;
}
