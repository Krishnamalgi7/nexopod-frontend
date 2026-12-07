
import { io, type Socket } from "socket.io-client";
import API_BASE_URL from "@/services/common/api";

let shopOwnerSocket: Socket | null = null;

export const connectShopOwnerSocket = (token: string): Socket => {
  if (shopOwnerSocket?.connected) {
    return shopOwnerSocket;
  }

  if (shopOwnerSocket) {
    shopOwnerSocket.disconnect();
  }

  shopOwnerSocket = io(API_BASE_URL, {
    auth: {
      token,
    },
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });

  return shopOwnerSocket;
};

export const disconnectShopOwnerSocket = () => {
  if (shopOwnerSocket) {
    shopOwnerSocket.disconnect();
    shopOwnerSocket = null;
  }
};
