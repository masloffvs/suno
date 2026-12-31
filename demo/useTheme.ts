import { useState } from "react";
const key = "suno.theme";
export function useTheme() {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(key) !== "light";
    } catch {
      return true;
    }
  });
  function toggle() {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem(key, next ? "dark" : "light");
    } catch {
      /* Session only */
    }
  }
  return { dark, toggle };
}
