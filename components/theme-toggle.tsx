"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "vercel-test-theme";

type Theme = "dark" | "light";
type ThemeToggleVariant = "toolbar" | "menu";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  window.localStorage.setItem(STORAGE_KEY, theme);
}

export function ThemeToggle({ variant = "toolbar" }: { variant?: ThemeToggleVariant }) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const currentTheme =
      document.documentElement.dataset.theme === "light" ? "light" : "dark";

    setTheme(currentTheme);
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    applyTheme(nextTheme);
  };

  if (!mounted) {
    if (variant === "menu") {
      return null;
    }

    return <div className="toolbar-control--placeholder" />;
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={variant === "menu" ? "toolbar-menu__action" : "toolbar-control"}
      aria-label={`Trocar para tema ${theme === "dark" ? "claro" : "escuro"}`}
      role={variant === "menu" ? "menuitem" : undefined}
    >
      <span className="toolbar-control__indicator" />
      <span>{theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}</span>
    </button>
  );
}
