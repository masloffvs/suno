import type { ReactNode } from "react";

/*
 * Original drawings of how each kind of storage holds data. None of them
 * copies a product's logo or mascot.
 */

const paper = "var(--color-panel)";
const quiet = "var(--color-muted)";

/** A muted stroke of text. */
function Line({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <rect x={x} y={y} width={w} height="5" rx="2.5" fill={quiet} opacity=".4" />
  );
}

function Table({ x, y, rows }: { x: number; y: number; rows: number }) {
  return (
    <g>
      <rect x={x} y={y} width="54" height={22 + rows * 12} rx="8" fill={paper} />
      <path
        d={`M${x} ${y + 16}V${y + 8}a8 8 0 0 1 8-8h38a8 8 0 0 1 8 8v8z`}
        fill="currentColor"
      />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <circle cx={x + 10} cy={y + 26 + i * 12} r="3" fill="currentColor" />
          <Line x={x + 18} y={y + 23.5 + i * 12} w={i % 2 ? 20 : 28} />
        </g>
      ))}
    </g>
  );
}

const scenes: Record<string, { color: string; draw: ReactNode }> = {
  // Tables related by keys.
  postgres: {
    color: "#4b7bd6",
    draw: (
      <>
        <Table x={17} y={18} rows={4} />
        <Table x={90} y={44} rows={3} />
        <path
          d="M71 44C86 44 75 70 90 70"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
        <circle cx="71" cy="44" r="4" fill="currentColor" />
        <circle cx="90" cy="70" r="4" fill="currentColor" />
      </>
    ),
  },
  // One table, a row picked out by its key.
  mysql: {
    color: "#d9822b",
    draw: (
      <>
        <rect x="20" y="22" width="112" height="76" rx="10" fill={paper} />
        <path
          d="M20 40v-8a10 10 0 0 1 10-10h92a10 10 0 0 1 10 10v8z"
          fill="currentColor"
        />
        <rect x="20" y="59" width="112" height="19" fill="currentColor" opacity=".25" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((col) => (
            <Line
              key={`${row}-${col}`}
              x={29 + col * 34}
              y={47 + row * 19}
              w={(row + col) % 2 ? 18 : 25}
            />
          )),
        )}
        <g stroke="currentColor" strokeWidth="6" fill="none" strokeLinecap="round">
          <circle cx="122" cy="90" r="10" />
          <path d="M132 90h17M143 90v8" />
        </g>
      </>
    ),
  },
  // The whole database is one file.
  sqlite: {
    color: "#2f9fc4",
    draw: (
      <>
        <path
          d="M50 14h44l22 22v64a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z"
          fill={paper}
        />
        <path d="M94 14l22 22H100a6 6 0 0 1-6-6z" fill="currentColor" />
        <rect x="52" y="50" width="54" height="46" rx="6" fill="currentColor" opacity=".18" />
        <rect x="52" y="50" width="54" height="11" rx="5.5" fill="currentColor" />
        {[68, 79, 89].map((y) => (
          <g key={y}>
            <Line x={57} y={y - 2} w={18} />
            <Line x={81} y={y - 2} w={20} />
          </g>
        ))}
      </>
    ),
  },
  // Data lies in columns, and a query reads only what it needs.
  clickhouse: {
    color: "#c29b00",
    draw: (
      <>
        <rect x="18" y="18" width="124" height="84" rx="10" fill={paper} />
        {[0, 1, 2, 3, 4, 5].map((col) =>
          [0, 1, 2, 3, 4].map((row) => (
            <rect
              key={`${col}-${row}`}
              x={27 + col * 18.5}
              y={27 + row * 14}
              width="13"
              height="10"
              rx="3"
              fill="currentColor"
              opacity={col === 2 ? 1 : col === 4 ? 0.65 : 0.2}
            />
          )),
        )}
      </>
    ),
  },
  // Documents with nested fields.
  mongodb: {
    color: "#3b9e5a",
    draw: (
      <>
        <rect x="56" y="14" width="80" height="70" rx="9" fill="currentColor" opacity=".25" />
        <rect x="43" y="24" width="80" height="70" rx="9" fill="currentColor" opacity=".45" />
        <rect x="28" y="34" width="82" height="72" rx="9" fill={paper} />
        <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M45 46c-5 0-3 9-8 10 5 1 3 10 8 10" />
          <path d="M94 76c5 0 3 9 8 10-5 1-3 10-8 10" />
        </g>
        <Line x={52} y={47} w={40} />
        <Line x={60} y={60} w={24} />
        <Line x={60} y={72} w={32} />
        <Line x={52} y={86} w={28} />
      </>
    ),
  },
  // A key leads straight to a value, and fast.
  redis: {
    color: "#d4493f",
    draw: (
      <>
        {[24, 52, 80].map((y, i) => (
          <g key={y}>
            <rect x="16" y={y} width="34" height="18" rx="9" fill="currentColor" opacity={1 - i * 0.22} />
            <path d={`M54 ${y + 9}h14m-5-5 5 5-5 5`} fill="none" stroke="currentColor" strokeWidth="2.5" />
            <rect x="72" y={y} width="48" height="18" rx="6" fill={paper} />
            <Line x={79} y={y + 6.5} w={[32, 22, 28][i]!} />
          </g>
        ))}
        <path d="M141 28l-16 33h11l-6 31 22-40h-12l8-24z" fill="currentColor" />
      </>
    ),
  },
  // Text searched by its words.
  elasticsearch: {
    color: "#0f9d8f",
    draw: (
      <>
        <rect x="22" y="18" width="94" height="84" rx="10" fill={paper} />
        <Line x={32} y={31} w={66} />
        <Line x={32} y={44} w={24} />
        <rect x="60" y="42" width="30" height="9" rx="4.5" fill="currentColor" />
        <Line x={32} y={57} w={58} />
        <Line x={32} y={70} w={40} />
        <Line x={32} y={83} w={52} />
        <circle cx="109" cy="70" r="23" fill="currentColor" opacity=".25" />
        <g fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round">
          <circle cx="109" cy="70" r="23" />
          <path d="M126 87l15 15" />
        </g>
      </>
    ),
  },
  // A stream of timestamped lines, some of them alarming.
  victorialogs: {
    color: "#8b5cd6",
    draw: (
      <>
        <rect x="16" y="16" width="128" height="88" rx="10" fill={paper} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} opacity={i === 5 ? 0.45 : 1}>
            <rect x="26" y={27 + i * 12.5} width="20" height="5" rx="2.5" fill="currentColor" opacity=".55" />
            <circle
              cx="55"
              cy={29.5 + i * 12.5}
              r="3.5"
              fill={i === 2 ? "var(--color-danger)" : i === 4 ? "var(--color-warning)" : "currentColor"}
            />
            <Line x={65} y={27 + i * 12.5} w={[58, 42, 68, 36, 52, 46][i]!} />
          </g>
        ))}
      </>
    ),
  },
  // Numbers over time.
  victoriametrics: {
    color: "#d2622a",
    draw: (
      <>
        <rect x="16" y="16" width="128" height="88" rx="10" fill={paper} />
        {[38, 60, 82].map((y) => (
          <path key={y} d={`M26 ${y}h108`} stroke={quiet} strokeWidth="1" opacity=".3" />
        ))}
        <path d="M26 82l18-20 18 8 18-32 18 18 18-24 18 10v52H26z" fill="currentColor" opacity=".2" />
        <path
          d="M26 82l18-20 18 8 18-32 18 18 18-24 18 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M26 90l27-7 27 4 27-12 27 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" />
        <circle cx="116" cy="32" r="5" fill={paper} stroke="currentColor" strokeWidth="3" />
      </>
    ),
  },
  // A bucket that takes objects of any shape.
  s3: {
    color: "#b7791f",
    draw: (
      <>
        <rect x="47" y="17" width="23" height="23" rx="5" fill="currentColor" opacity=".55" transform="rotate(-14 58 28)" />
        <circle cx="87" cy="23" r="12" fill="currentColor" />
        <path d="M107 22l15 25H94z" fill="currentColor" opacity=".8" />
        <path d="M36 52h88l-10 48a10 10 0 0 1-10 8H56a10 10 0 0 1-10-8z" fill={paper} />
        <rect x="30" y="46" width="100" height="13" rx="6.5" fill="currentColor" />
        <Line x={60} y={74} w={40} />
        <Line x={66} y={87} w={28} />
      </>
    ),
  },
  // Messages queue up in partitions and are read in order.
  kafka: {
    color: "#6d68e8",
    draw: (
      <>
        {[23, 50, 77].map((y, row) => (
          <g key={y}>
            <rect x="14" y={y} width="116" height="21" rx="7" fill={paper} />
            {Array.from({ length: [5, 3, 4][row]! }, (_, i) => (
              <rect
                key={i}
                x={108 - i * 21}
                y={y + 4}
                width="17"
                height="13"
                rx="4"
                fill="currentColor"
                opacity={1 - i * 0.17}
              />
            ))}
          </g>
        ))}
        <path d="M136 46l14 14-14 14" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
};

// Anything else: the familiar stack of disks.
const unknown = {
  color: "#7b857f",
  draw: (
    <>
      {[68, 48, 28].map((y) => (
        <g key={y}>
          <path d={`M46 ${y}v14c0 7 15 12 34 12s34-5 34-12V${y}z`} fill={paper} />
          <ellipse cx="80" cy={y} rx="34" ry="11" fill="currentColor" opacity=".55" />
        </g>
      ))}
    </>
  ),
};

/**
 * The drawing of a storage driver, by its id; an unknown one gets a plain
 * database. Decoration: print the name beside it.
 */
export function DriverArt({
  driver,
  className = "",
}: {
  driver: string;
  className?: string;
}) {
  const scene = scenes[driver] ?? unknown;
  return (
    <svg
      viewBox="0 0 160 120"
      aria-hidden="true"
      className={className}
      style={{ color: scene.color }}
    >
      <rect width="160" height="120" rx="18" fill="currentColor" opacity=".13" />
      {scene.draw}
    </svg>
  );
}
