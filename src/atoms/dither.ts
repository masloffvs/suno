/** Names for people are in the locale: `system.image.palettes`. */
export const palettes = {
  gold: ["060608", "3c3a37", "6c562b", "c6904a", "ffdf80", "fffceb"],
  graphite: ["08090a", "303136", "62636a", "929399", "caced2", "ffffff"],
  ice: ["051124", "112b54", "285692", "549eda", "99e3ff", "efffff"],
  mint: ["051b18", "0e4635", "178161", "49bf83", "baf780", "fcffdc"],
  sunset: ["210d32", "512054", "9e3355", "f36c55", "ffb468", "fff3c9"],
};
export const patterns = ["bayer", "checker", "lines"] as const;
export type DitherSettings = {
  palette: keyof typeof palettes;
  pattern: number;
  cell: number;
  contrast: number;
  brightness: number;
  strength: number;
};
export const defaults: DitherSettings = {
  palette: "gold",
  pattern: 0,
  cell: 3,
  contrast: 112,
  brightness: 0,
  strength: 175,
};
export function colors(name: keyof typeof palettes) {
  return palettes[name].map((hex) =>
    [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The CPU twin of the shader in gold.ts. */
export function ditherPixels(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  settings: DitherSettings,
) {
  const palette = colors(settings.palette);
  const frame = ctx.getImageData(0, 0, w, h),
    p = frame.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x);
      const l = (p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722) / 255;
      const t =
        settings.pattern === 1
          ? (x + h - 1 - y) % 2
            ? 0.25
            : -0.25
          : settings.pattern === 2
            ? (h - 1 - y) % 2
              ? 0.25
              : -0.25
            : (bayer[(x % 4) + ((h - 1 - y) % 4) * 4] - 7.5) / 16;
      const level = Math.round(
        Math.min(
          1,
          Math.max(
            0,
            (settings.contrast / 100) * (l - 0.5) +
              0.5 +
              settings.brightness / 100,
          ),
        ) *
          5 +
          (t * settings.strength) / 100,
      );
      p.set(palette[Math.min(5, Math.max(0, level))], i);
    }
  ctx.putImageData(frame, 0, 0);
}
