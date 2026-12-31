import { useRef } from "react";
import { motion } from "framer-motion";
import { Glass } from "../src";
import landscape from "./landscape.svg" with { type: "file" };

const lines = Array.from({ length: 14 }, (_, i) => i);

export function GlassPreview() {
  const area = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={area}
      className="card-surface relative h-[calc(100dvh-84px)] min-h-80 overflow-hidden"
    >
      <img
        src={landscape}
        alt=""
        className="absolute inset-0 size-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden text-4xl leading-tight font-semibold whitespace-nowrap text-white/80"
      >
        {lines.map((i) => (
          <p key={i} style={{ marginLeft: -40 * (i % 4) }}>
            {"Suno свет стекло линза ".repeat(6)}
          </p>
        ))}
      </div>
      <motion.div
        drag
        dragConstraints={area}
        dragMomentum={false}
        className="absolute top-16 left-8 cursor-grab active:cursor-grabbing"
      >
        <Glass className="card-surface w-72 max-w-[80vw] p-5">
          <h2 className="text-sm font-semibold">Перетащи меня</h2>
          <p className="mt-1 text-xs">
            Кромка преломляет всё, что под ней: текст, картинки и другие
            компоненты.
          </p>
        </Glass>
      </motion.div>
      <motion.div
        drag
        dragConstraints={area}
        dragMomentum={false}
        className="absolute right-12 bottom-12 cursor-grab active:cursor-grabbing"
      >
        <Glass className="grid size-32 place-items-center rounded-full text-xs font-medium">
          Линза
        </Glass>
      </motion.div>
    </div>
  );
}
