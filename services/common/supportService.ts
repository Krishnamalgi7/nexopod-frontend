
import API_BASE_URL from "@/services/common/api";

export interface SupportRequestData {
  name: string;
  phone: string;
  email: string;
  description: string;
  images: File[];
}

interface SupportStatusResponse {
  success: boolean;
  data: {
    enabled: boolean;
  };
}

export const getSupportStatus = async (): Promise<boolean> => {
  const response = await fetch(`${API_BASE_URL}/api/support/status`, {
    method: "GET",
    cache: "no-store",
  });

  const result: SupportStatusResponse = await response.json();

  if (!response.ok || !result.success) {
    throw new Error("Unable to check Support availability.");
  }

  return result.data.enabled;
};

export const submitSupportRequest = async (
  data: SupportRequestData,
) => {
  const formData = new FormData();

  formData.append("name", data.name.trim());
  formData.append("phone", data.phone.trim());
  formData.append("email", data.email.trim());
  formData.append("description", data.description.trim());

  data.images.forEach((image) => {
    formData.append("images", image);
  });

  const response = await fetch(`${API_BASE_URL}/api/support`, {
    method: "POST",
    body: formData,
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to submit Support request.");
  }

  return result;
};
