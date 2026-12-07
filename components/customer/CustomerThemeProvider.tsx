"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Theme = "light" | "dark";

interface CustomerThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const CustomerThemeContext = createContext<
  CustomerThemeContextType | undefined
>(undefined);

export default function CustomerThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>("light");
  const [themeLoaded, setThemeLoaded] = useState(false);

  useEffect(() => {
    const landingTheme = localStorage.getItem("nexopod-landing-theme");
    const customerTheme = localStorage.getItem("nexopod-customer-theme");

    const savedTheme =
      landingTheme === "light" || landingTheme === "dark"
        ? landingTheme
        : customerTheme;

    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
    }

    setThemeLoaded(true);
  }, []);

    useEffect(() => {
    if (!themeLoaded) return;

    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("nexopod-customer-theme", theme);
    localStorage.setItem("nexopod-landing-theme", theme);
  }, [theme, themeLoaded]);

  const toggleTheme = () => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  return (
    <CustomerThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </CustomerThemeContext.Provider>
  );
}

export function useCustomerTheme() {
  const context = useContext(CustomerThemeContext);

  if (!context) {
    throw new Error(
      "useCustomerTheme must be used within CustomerThemeProvider",
    );
  }

  return context;
}
