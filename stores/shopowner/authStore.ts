import { create } from "zustand";

interface ShopOwnerAuthState {
  token: string | null;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useShopOwnerAuthStore = create<ShopOwnerAuthState>((set) => ({
  // Restore the session only within the current browser tab.
  token:
    typeof window !== "undefined"
      ? sessionStorage.getItem("shopOwnerToken")
      : null,

  // Save the Shopowner session for the current tab.
  setToken: (token) => {
    sessionStorage.setItem("shopOwnerToken", token);
    set({ token });
  },

  // Clear the current tab's session during logout.
  logout: () => {
    sessionStorage.removeItem("shopOwnerToken");
    set({ token: null });
  },
}));
