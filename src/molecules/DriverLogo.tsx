import type { CSSProperties } from "react";
import { DriverArt } from "./DriverArt";
import { driverLogos } from "./driver-logos";

// VictoriaLogs has no logo of its own here; it is a VictoriaMetrics product.
const shared: Record<string, string> = { victorialogs: "victoriametrics" };

/**
 * The brand colour where it can be seen. A dark logo turns white in the dark
 * theme, a yellow one black in the light theme.
 */
function paint(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255;
  if (light > 0.65) return "fill-black in-data-[theme=dark]:fill-(--brand)";
  if (light < 0.3) return "fill-(--brand) in-data-[theme=dark]:fill-white";
  return "fill-(--brand)";
}

/**
 * The official logo of a driver on a tile that follows the theme. Without one
 * (S3, or an unknown driver) it is the kit's drawing.
 */
export function DriverLogo({
  driver,
  className = "",
}: {
  driver: string;
  className?: string;
}) {
  const logo = driverLogos[shared[driver] ?? driver];
  if (!logo) return <DriverArt driver={driver} className={className} />;
  return (
    <svg
      viewBox="0 0 160 120"
      aria-hidden="true"
      className={className}
      style={{ "--brand": logo.hex } as CSSProperties}
    >
      {/* Faint, so that it sits on any surface of either theme. */}
      <rect width="160" height="120" rx="18" className="fill-muted/15" />
      <path
        d={logo.path}
        className={paint(logo.hex)}
        transform="translate(44 24) scale(3)"
      />
    </svg>
  );
}
