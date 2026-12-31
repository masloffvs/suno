import { useState, type CSSProperties } from "react";
export const accents = [
  { label: "Лайм", color: "#d1fa76", dark: "#153e30", link: "#287250" },
  { label: "Мята", color: "#74ebc4", dark: "#073f3b", link: "#00695c" },
  { label: "Небо", color: "#93cbff", dark: "#112f57", link: "#215c98" },
  { label: "Лаванда", color: "#c8b3ff", dark: "#36225d", link: "#6440a0" },
  { label: "Роза", color: "#ffaecb", dark: "#541833", link: "#9b295d" },
  { label: "Мандарин", color: "#ffba75", dark: "#50280d", link: "#914212" },
];
const key = "suno.accent";
export function useAccent(dark = false) {
  const [color, setColor] = useState(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  const current = accents.find((a) => a.color === color) ?? accents[0];
  function change(next: string) {
    setColor(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* Keep the in-memory preference when storage is disabled. */
    }
  }
  const style = {
    "--color-accent": current.color,
    "--color-forest": current.dark,
    "--color-leaf": dark ? current.color : current.link,
  } as CSSProperties;
  return { style, color: current.color, change };
}
