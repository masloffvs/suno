import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  Blend,
  Contrast,
  Download,
  Grid2X2,
  Hash,
  Image,
  ImagePlus,
  MonitorCheck,
  Palette,
} from "lucide-react";
import { Button, IconButton, Select, Slider, useLocale } from "../src";
import {
  NodeControl,
  NodeInput,
  NodeOutput,
  type NodeBodyProps,
  type NodeKind,
} from "../src/node-editor";
import { palettes, patterns } from "../src/atoms/dither";
import { useImage } from "./ImageProvider";
import {
  blends,
  params,
  type PaletteName,
  Results,
  type Value,
} from "./node-values";

export const ResultsContext = createContext(new Results());
function useResult(id: string) {
  const results = useContext(ResultsContext);
  return useSyncExternalStore(
    (listener) => results.subscribe(id, listener),
    () => results.get(id),
  );
}

function Preview({ image }: { image: Value | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const picture = image instanceof HTMLCanvasElement ? image : null;
  useLayoutEffect(() => {
    if (!picture) return;
    const ctx = ref.current!.getContext("2d")!;
    ctx.clearRect(0, 0, picture.width, picture.height);
    ctx.drawImage(picture, 0, 0);
  }, [picture]);
  // The frame keeps its shape: a node that grows while React Flow is measuring
  // it makes the browser report a ResizeObserver loop.
  return (
    <div className="relative grid aspect-2/1 place-items-center overflow-hidden rounded-[10px] bg-paper text-xs text-muted">
      {picture ? (
        <canvas
          ref={ref}
          width={picture.width}
          height={picture.height}
          className="absolute size-full object-contain"
        />
      ) : (
        "Нет картинки"
      )}
    </div>
  );
}

/** A slider for every parameter of the node, each with its own port. */
function Params({ type, id, data, update }: NodeBodyProps & { type: string }) {
  const resolved = useResult(id)?.resolved;
  return Object.entries(params[type]).map(([key, range]) => (
    <NodeInput
      key={key}
      port={key}
      value={resolved && resolved[key] + range.unit}
    >
      <Slider
        {...range}
        value={data[key]}
        onChange={(value) => update({ [key]: value })}
      />
    </NodeInput>
  ));
}
const paramPorts = (type: string) =>
  Object.entries(params[type]).map(([id, { label }]) => ({
    id,
    label,
    type: "number",
  }));

function PaletteSelect({
  value,
  onChange,
}: {
  value: PaletteName;
  onChange: (value: PaletteName) => void;
}) {
  const { system } = useLocale();
  return (
    <Select
      aria-label="Палитра"
      className="w-full"
      value={value}
      onChange={(event) => onChange(event.target.value as PaletteName)}
    >
      {Object.entries(system.image.palettes).map(([name, label]) => (
        <option key={name} value={name}>
          {label}
        </option>
      ))}
    </Select>
  );
}

function ImageBody({ id, data, update }: NodeBodyProps) {
  const { url, setUrl } = useImage();
  const input = useRef<HTMLInputElement>(null);
  const output = useResult(id)?.output;
  return (
    <>
      <NodeControl>
        <Preview image={output} />
        <div className="mt-2 flex items-center gap-1">
          <Select
            aria-label="Источник"
            className="min-w-0 flex-1"
            value={data.source}
            onChange={(event) => update({ source: event.target.value })}
          >
            <option value="landscape">Пейзаж</option>
            <option value="own" disabled={!url}>
              Своя картинка
            </option>
          </Select>
          <input
            hidden
            type="file"
            ref={input}
            accept="image/png,image/jpeg,image/webp,image/avif"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setUrl(URL.createObjectURL(file));
              update({ source: "own" });
            }}
          />
          <IconButton
            label="Выбрать картинку"
            onClick={() => input.current?.click()}
          >
            <ImagePlus size={14} />
          </IconButton>
        </div>
      </NodeControl>
      <NodeOutput port="out" />
    </>
  );
}

function PaletteBody({ data, update }: NodeBodyProps) {
  return (
    <>
      <NodeControl>
        <PaletteSelect
          value={data.palette}
          onChange={(palette) => update({ palette })}
        />
        <div className="mt-2 flex h-4 overflow-hidden rounded-md">
          {palettes[data.palette as PaletteName].map((color) => (
            <span
              key={color}
              className="flex-1"
              style={{ backgroundColor: "#" + color }}
            />
          ))}
        </div>
      </NodeControl>
      <NodeOutput port="out" />
    </>
  );
}

function NumberBody({ data, update }: NodeBodyProps) {
  return (
    <>
      <NodeControl>
        <Slider
          label="Значение"
          min={0}
          max={100}
          unit="%"
          value={data.value}
          onChange={(value) => update({ value })}
        />
      </NodeControl>
      <NodeOutput port="out" />
    </>
  );
}

function ToneBody(props: NodeBodyProps) {
  return (
    <>
      <NodeOutput port="out" />
      <NodeInput port="image" />
      <Params type="tone" {...props} />
    </>
  );
}

function RasterBody(props: NodeBodyProps) {
  const { id, data, update } = props;
  const { system } = useLocale();
  const palette: PaletteName | undefined = useResult(id)?.resolved.palette;
  return (
    <>
      <NodeOutput port="out" />
      <NodeInput port="image" />
      <NodeInput
        port="palette"
        value={palette && system.image.palettes[palette]}
      >
        <PaletteSelect
          value={data.palette}
          onChange={(palette) => update({ palette })}
        />
      </NodeInput>
      <NodeControl>
        <Select
          aria-label="Узор"
          className="w-full"
          value={data.pattern}
          onChange={(event) => update({ pattern: Number(event.target.value) })}
        >
          {patterns.map((name, i) => (
            <option key={name} value={i}>
              {system.image.patterns[name]}
            </option>
          ))}
        </Select>
      </NodeControl>
      <Params type="raster" {...props} />
    </>
  );
}

function MixBody(props: NodeBodyProps) {
  const { data, update } = props;
  return (
    <>
      <NodeOutput port="out" />
      <NodeInput port="a" />
      <NodeInput port="b" />
      <NodeControl>
        <Select
          aria-label="Режим"
          className="w-full"
          value={data.blend}
          onChange={(event) => update({ blend: event.target.value })}
        >
          {Object.keys(blends).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      </NodeControl>
      <Params type="mix" {...props} />
    </>
  );
}

function download(canvas: HTMLCanvasElement) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "suno.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url));
  });
}
function ResultBody({ id }: NodeBodyProps) {
  const output = useResult(id)?.output;
  const picture = output instanceof HTMLCanvasElement ? output : null;
  return (
    <>
      <NodeInput
        port="image"
        value={picture && `${picture.width} × ${picture.height}`}
      />
      <NodeControl>
        <Preview image={picture} />
        <Button
          tone="secondary"
          className="mt-2 w-full"
          disabled={!picture}
          onClick={() => picture && download(picture)}
        >
          <Download size={13} />
          Скачать PNG
        </Button>
      </NodeControl>
    </>
  );
}

const picture = { id: "image", label: "Картинка", type: "image" };
const out = { ...picture, id: "out" };
const icon = 13;
export const kinds: NodeKind[] = [
  {
    type: "image",
    title: "Картинка",
    group: "Источники",
    icon: <Image size={icon} />,
    height: 215,
    inputs: [],
    outputs: [out],
    data: { source: "landscape" },
    Body: ImageBody,
  },
  {
    type: "palette",
    title: "Палитра",
    group: "Источники",
    icon: <Palette size={icon} />,
    width: 180,
    height: 130,
    inputs: [],
    outputs: [{ id: "out", label: "Палитра", type: "palette" }],
    data: { palette: "sunset" },
    Body: PaletteBody,
  },
  {
    type: "number",
    title: "Число",
    group: "Источники",
    icon: <Hash size={icon} />,
    width: 180,
    height: 120,
    inputs: [],
    outputs: [{ id: "out", label: "Число", type: "number" }],
    data: { value: 50 },
    Body: NumberBody,
  },
  {
    type: "tone",
    title: "Тон",
    group: "Обработка",
    icon: <Contrast size={icon} />,
    height: 238,
    inputs: [picture, ...paramPorts("tone")],
    outputs: [out],
    data: { contrast: 100, brightness: 0, saturation: 100 },
    Body: ToneBody,
  },
  {
    type: "raster",
    title: "Растр",
    group: "Обработка",
    icon: <Grid2X2 size={icon} />,
    height: 254,
    inputs: [
      picture,
      { id: "palette", label: "Палитра", type: "palette" },
      ...paramPorts("raster"),
    ],
    outputs: [out],
    data: { palette: "gold", pattern: 0, cell: 4, strength: 175 },
    Body: RasterBody,
  },
  {
    type: "mix",
    title: "Смешать",
    group: "Обработка",
    icon: <Blend size={icon} />,
    height: 190,
    inputs: [
      { ...picture, id: "a", label: "Картинка А" },
      { ...picture, id: "b", label: "Картинка Б" },
      ...paramPorts("mix"),
    ],
    outputs: [out],
    data: { blend: "Обычный", amount: 50 },
    Body: MixBody,
  },
  {
    type: "result",
    title: "Результат",
    group: "Вывод",
    icon: <MonitorCheck size={icon} />,
    width: 300,
    height: 250,
    inputs: [picture],
    outputs: [],
    data: {},
    Body: ResultBody,
  },
];
