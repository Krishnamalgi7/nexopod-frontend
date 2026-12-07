
import API_BASE_URL from "@/services/common/api";

export interface ShopOwnerNotification {
  _id: string;
  bookingId: string;
  type: "new_booking" | "booking_completed" | "booking_cancelled";
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationResponse {
  success: boolean;
  message: string;
  data: {
    notifications: ShopOwnerNotification[];
    unreadCount: number;
  };
}

export const getShopOwnerNotifications = async (token: string) => {
  const response = await fetch(
    `${API_BASE_URL}/api/shop-owners/notifications`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    },
  );

  const result: NotificationResponse = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to fetch notifications.");
  }

  return result.data;
};

export const markShopOwnerNotificationRead = async (
  token: string,
  notificationId: string,
) => {
  const response = await fetch(
    `${API_BASE_URL}/api/shop-owners/notifications/${notificationId}/read`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update notification.");
  }

  return result;
};


export const markAllShopOwnerNotificationsRead = async (token: string) => {
  const response = await fetch(
    `${API_BASE_URL}/api/shop-owners/notifications/read-all`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Unable to update notifications.");
  }

  return result;
};
