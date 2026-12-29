
import API_BASE_URL from "@/services/common/api";
import { useAuthStore } from "@/stores/superadmin/authStore";

export type SupportDateFilter =
  | "all"
  | "today"
  | "last7days"
  | "month"
  | "year";

export interface SupportRequestImage {
  type: "upload";
  path: string;
}

export interface SupportRequest {
  _id: string;
  name: string;
  phone: string;
  email: string;
  description: string;
  images: SupportRequestImage[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportRequestsResponse {
  success: boolean;
  message?: string;
  data: {
    requests: SupportRequest[];
    totalRequests: number;
    pagination: {
      limit: number;
      hasNextPage: boolean;
      nextCursor: string | null;
    };
  };
}

export interface GetSupportRequestsParams {
  dateFilter?: SupportDateFilter;
  date?: string;
  search?: string;
  cursor?: string | null;
  limit?: number;
}

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("nexopodToken");

  if (!token) {
    useAuthStore.getState().clearSession();
    throw new Error("Your session has expired. Please log in again.");
  }

  return {
    Authorization: `Bearer ${token}`,
  };
};

const handleUnauthorized = (status: number) => {
  if (status === 401) {
    useAuthStore.getState().clearSession();
  }
};

export const getSupportRequests = async (
  params: GetSupportRequestsParams = {},
): Promise<SupportRequestsResponse> => {
  const queryParams = new URLSearchParams();

  queryParams.set("limit", String(params.limit ?? 20));
  queryParams.set("dateFilter", params.dateFilter ?? "all");

  if (params.date) {
    queryParams.set("date", params.date);
  }

  if (params.search?.trim()) {
    queryParams.set("search", params.search.trim());
  }

  if (params.cursor) {
    queryParams.set("cursor", params.cursor);
  }

  const response = await fetch(
    `${API_BASE_URL}/api/stores/support?${queryParams.toString()}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
      cache: "no-store",
    },
  );

  const result: SupportRequestsResponse = await response.json();

  if (!response.ok) {
    handleUnauthorized(response.status);
    throw new Error(result.message || "Unable to fetch Support requests.");
  }

  return result;
};

export const getSupportRequestById = async (
  requestId: string,
): Promise<SupportRequest> => {
  const response = await fetch(
    `${API_BASE_URL}/api/stores/support/${requestId}`,
    {
      method: "GET",
      headers: getAuthHeaders(),
      cache: "no-store",
    },
  );

  const result = await response.json();

  if (!response.ok) {
    handleUnauthorized(response.status);
    throw new Error(result.message || "Unable to fetch Support request.");
  }

  return result.data.request as SupportRequest;
};
