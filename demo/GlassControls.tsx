import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  Button,
  Segments,
  Slider,
  detectGlass,
  glassDefaults,
  type GlassSettings,
} from "../src";

const levels = {
  auto: "Авто",
  refract: "Линза",
  blur: "Блюр",
  flat: "Плоский",
} as const;
const names = Object.values(levels);
const controls = [
  { key: "bezel", label: "Ширина кромки", min: 4, max: 60, unit: " px" },
  { key: "depth", label: "Толщина стекла", min: 0, max: 120, unit: " px" },
  { key: "blur", label: "Матовость центра", min: 0, max: 24, unit: " px" },
] as const;

export function GlassControls({
  settings,
  set,
}: {
  settings: GlassSettings;
  set: (next: GlassSettings) => void;
}) {
  const [detected, setDetected] = useState("");
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-transparency: reduce)");
    setDetected(
      levels[detectGlass()].toLowerCase() +
        (reduced.matches ? " (в системе выключена прозрачность)" : ""),
    );
  }, []);
  return (
    <div className="space-y-3 px-4 pb-3">
      <Segments
        label="Качество стекла"
        values={names}
        value={levels[settings.quality]}
        onChange={(name) =>
          set({
            ...settings,
            quality: (Object.keys(levels) as GlassSettings["quality"][]).find(
              (key) => levels[key] === name,
            )!,
          })
        }
      />
      <p className="text-xs text-muted">Авто на этом устройстве: {detected}</p>
      {controls.map(({ key, ...props }) => (
        <Slider
          key={key}
          {...props}
          value={settings[key]}
          onChange={(value) => set({ ...settings, [key]: value })}
        />
      ))}
      <p className="text-xs text-muted">Ползунки влияют только на линзу.</p>
      <Button
        tone="secondary"
        className="w-full"
        onClick={() => set(glassDefaults)}
      >
        <RotateCcw size={13} />
        Сбросить настройки
      </Button>
    </div>
  );
}
