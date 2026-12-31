import { useId } from "react";
export function AuthArtwork() {
  const id = useId();
  return (
    <div
      aria-hidden="true"
      className="card-surface relative hidden overflow-hidden bg-[#101010] md:block"
    >
      <svg
        className="absolute size-full"
        viewBox="0 0 540 760"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="var(--color-accent)" />
            <stop offset="1" stopColor="var(--color-forest)" />
          </linearGradient>
          <pattern
            id={id + "dots"}
            patternUnits="userSpaceOnUse"
            width="5"
            height="5"
          >
            <circle cx="2" cy="2" r="1" fill="#060606" />
          </pattern>
        </defs>
        <circle cx="275" cy="366" r="189" fill={`url(#${id})`} />
        <circle cx="275" cy="366" r="189" fill={`url(#${id}dots)`} />
        <g transform="rotate(-32 270 380)">
          {Array.from({ length: 32 }, (_, i) => (
            <ellipse
              key={i}
              cx="270"
              cy={310 + i * 5}
              rx={425 - i * 3}
              ry={170 - i * 4}
              stroke="var(--color-accent)"
              strokeOpacity={0.3 + i * 0.02}
              strokeWidth=".85"
              fill="none"
            />
          ))}
        </g>
      </svg>
      <div className="absolute inset-x-7 bottom-6 flex items-end justify-between text-white">
        <span className="text-6xl font-medium tracking-tighter">Suno</span>
        <span className="pb-1 font-mono text-xs">UI KIT / 01</span>
      </div>
    </div>
  );
}
