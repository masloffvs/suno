import { RotateCcw } from "lucide-react";
import { Button, Select, Slider, useLocale } from "../src";
import {
  defaults,
  palettes,
  patterns,
  type DitherSettings,
} from "../src/atoms/dither";

const controls = [
  { key: "cell", label: "Размер ячейки", min: 1, max: 16, unit: " px" },
  { key: "strength", label: "Сила растра", min: 0, max: 300, unit: "%" },
  { key: "contrast", label: "Контраст", min: 0, max: 250, unit: "%" },
  { key: "brightness", label: "Яркость", min: -100, max: 100, unit: "%" },
] as const;
export function ShaderSettings({
  settings,
  set,
}: {
  settings: DitherSettings;
  set: (next: DitherSettings) => void;
}) {
  const { system } = useLocale();
  return (
    <div className="space-y-3 px-4 pb-3">
      <label className="grid gap-1 text-xs">
        Палитра
        <Select
          value={settings.palette}
          onChange={(e) =>
            set({
              ...settings,
              palette: e.target.value as DitherSettings["palette"],
            })
          }
        >
          {Object.entries(system.image.palettes).map(([name, label]) => (
            <option key={name} value={name}>
              {label}
            </option>
          ))}
        </Select>
      </label>
      <div className="flex h-5 overflow-hidden rounded-lg">
        {palettes[settings.palette].map((c) => (
          <span
            key={c}
            className="flex-1"
            style={{ backgroundColor: "#" + c }}
          />
        ))}
      </div>
      <label className="grid gap-1 text-xs">
        Узор
        <Select
          value={settings.pattern}
          onChange={(e) =>
            set({ ...settings, pattern: Number(e.target.value) })
          }
        >
          {patterns.map((name, i) => (
            <option key={name} value={i}>
              {system.image.patterns[name]}
            </option>
          ))}
        </Select>
      </label>
      {controls.map(({ key, ...props }) => (
        <Slider
          key={key}
          {...props}
          value={settings[key]}
          onChange={(value) => set({ ...settings, [key]: value })}
        />
      ))}
      <Button tone="secondary" className="w-full" onClick={() => set(defaults)}>
        <RotateCcw size={13} />
        Сбросить настройки
      </Button>
    </div>
  );
}
