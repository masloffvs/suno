import type { Locale } from "../i18n";

const UNITS = [
  "byte",
  "kilobyte",
  "megabyte",
  "gigabyte",
  "terabyte",
  "petabyte",
];

/** 1536 becomes "1.5 kB" in the language of the locale. 1 kB is 1024 bytes. */
export function formatBytes(bytes: number, number: Locale["number"]) {
  const power = Math.min(
    UNITS.length - 1,
    Math.max(0, Math.floor(Math.log2(Math.abs(bytes) || 1) / 10)),
  );
  return number(bytes / 1024 ** power, {
    style: "unit",
    unit: UNITS[power],
    maximumFractionDigits: power > 1 ? 1 : 0,
  });
}
