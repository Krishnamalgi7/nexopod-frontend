
import API_BASE_URL from "@/services/common/api";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface ShopOwnerAuthData {
  token: string;
  store: {
    isActive: boolean;
    [key: string]: unknown;
  };
}

const readResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Something went wrong.");
  }

  return result;
};

export const sendShopOwnerOtp = async (phone: string) => {
  const response = await fetch(
    `${API_BASE_URL}/api/shop-owners/send-otp`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phone }),
    },
  );

  const result = await readResponse<{ expiresIn?: number }>(response);

  return result.data;
};

// Check whether a previously requested OTP is still active.
export const getShopOwnerOtpStatus = async (phone: string) => {
  const response = await fetch(
    `${API_BASE_URL}/api/shop-owners/otp-status`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phone }),
      cache: "no-store",
    },
  );

  const result = await readResponse<{
    otpActive: boolean;
    expiresIn: number;
  }>(response);

  return result.data;
};

export const verifyShopOwnerOtp = async (
  phone: string,
  otp: string,
): Promise<ShopOwnerAuthData> => {
  const response = await fetch(
    `${API_BASE_URL}/api/shop-owners/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phone, otp }),
    },
  );

  const result = await readResponse<ShopOwnerAuthData>(response);

  if (!result.data.token) {
    throw new Error("Unable to authenticate Shop Owner.");
  }

  return result.data;
};
