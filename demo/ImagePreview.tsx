import { useImage } from "./ImageProvider";
import type { DitherSettings } from "../src";
import { useState, useRef } from "react";
import { ImagePlus, RotateCcw } from "lucide-react";
import { DitherImage, Glass } from "../src";
import landscape from "./landscape.svg" with { type: "file" };

export function ImagePreview({ settings }: { settings?: DitherSettings }) {
  const { url, setUrl } = useImage();
  const [enabled, setEnabled] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const src = url || landscape;
  return (
    <div className="relative size-full">
      {enabled ? (
        <DitherImage settings={settings} key={src} src={src} alt="Растр" />
      ) : (
        <img
          className="absolute inset-0 size-full object-cover"
          src={src}
          alt="Оригинал"
        />
      )}
      <div data-theme="dark" className="absolute right-2 bottom-2">
        <Glass className="flex items-center gap-1 rounded-xl p-1 text-[11px] text-ink">
          <button
            className="px-1.5"
            type="button"
            aria-pressed={enabled}
            onClick={() => setEnabled(!enabled)}
          >
            {enabled ? "Показать оригинал" : "Растр"}
          </button>
          <input
            hidden
            type="file"
            ref={input}
            accept="image/png,image/jpeg,image/webp,image/avif"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) setUrl(URL.createObjectURL(file));
              event.target.value = "";
            }}
          />
          <button
            type="button"
            title="Выбрать картинку"
            aria-label="Выбрать картинку"
            className="p-1"
            onClick={() => input.current?.click()}
          >
            <ImagePlus size={14} />
          </button>
          {url && (
            <button
              type="button"
              aria-label="Вернуть пейзаж"
              className="p-1"
              onClick={() => setUrl("")}
            >
              <RotateCcw size={14} />
            </button>
          )}
        </Glass>
      </div>
    </div>
  );
}
