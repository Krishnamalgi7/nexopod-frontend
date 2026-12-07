"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const STORAGE_KEY = "nexopod-shopowner-theme";

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ShopOwnerThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let savedTheme: Theme = "light";

    try {
      const shopOwnerTheme = localStorage.getItem(STORAGE_KEY);
      const landingTheme = localStorage.getItem("nexopod-landing-theme");

      if (shopOwnerTheme === "light" || shopOwnerTheme === "dark") {
        savedTheme = shopOwnerTheme;
      } else if (landingTheme === "light" || landingTheme === "dark") {
        savedTheme = landingTheme;
      }
    } catch {
      savedTheme = "light";
    }

    document.documentElement.setAttribute("data-theme", savedTheme);
    setTheme(savedTheme);
    setReady(true);

    return () => {
      document.documentElement.setAttribute("data-theme", "light");
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";

    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Theme still changes for the current session.
    }

    document.documentElement.setAttribute("data-theme", nextTheme);
    setTheme(nextTheme);
  };

  if (!ready) return null;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useShopOwnerTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useShopOwnerTheme must be used inside ShopOwnerThemeProvider",
    );
  }

  return context;
}
