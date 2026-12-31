export type GlassQuality = "refract" | "blur" | "flat";
export type GlassSettings = {
  quality: GlassQuality | "auto";
  /** Width of the curved edge, px. */
  bezel: number;
  /** Glass thickness, px: how far the edge bends the page behind it. */
  depth: number;
  /** Frosting of the flat middle, px. */
  blur: number;
};
export const glassDefaults: GlassSettings = {
  quality: "auto",
  bezel: 26,
  depth: 56,
  blur: 10,
};

let gpu: boolean | undefined;
function hasGpu() {
  if (gpu !== undefined) return gpu;
  const gl = document
    .createElement("canvas")
    .getContext("webgl", { failIfMajorPerformanceCaveat: true });
  if (!gl) return (gpu = false);
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(
    gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  );
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return (gpu = !/swiftshader|llvmpipe|softpipe|basic render/i.test(name));
}

export function detectGlass(): GlassQuality {
  if (
    matchMedia(
      "(prefers-reduced-transparency: reduce), (forced-colors: active)",
    ).matches ||
    !hasGpu()
  )
    return "flat";
  const device = navigator as Navigator & {
    deviceMemory?: number;
    userAgentData?: { brands: { brand: string }[] };
  };
  // Safari and Firefox accept url() in backdrop-filter but do not draw it,
  // so CSS.supports() cannot answer this.
  const chromium = device.userAgentData?.brands.some(
    ({ brand }) => brand === "Chromium",
  );
  const weak =
    (device.deviceMemory ?? 8) < 4 || (device.hardwareConcurrency ?? 8) < 4;
  return chromium && !weak ? "refract" : "blur";
}

const INDEX = 1.5;
// Sine of the surface angle at the very rim. At 1 the wall is vertical and the
// whole bend collapses into a couple of mirrored pixels.
const RIM = 0.9;
const refraction = (sine: number) =>
  Math.tan(Math.asin(sine) - Math.asin(sine / INDEX));
const MAX_BEND = refraction(RIM);

/**
 * Displacement map of a slab with a rounded edge, bent by Snell's law.
 * R and G hold the bend direction, B marks the edge.
 */
function lensMap(
  w: number,
  h: number,
  radius: number,
  power: number,
  bezel: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  // The flat middle bends nothing: fill it once and compute only the edge.
  ctx.fillStyle = "rgb(128 128 0)";
  ctx.fillRect(0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  // A corner tighter than the bezel would crease the lens along its diagonal.
  const r = Math.min(Math.max(radius, bezel), w / 2, h / 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2,
        py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - w / 2 + r,
        qy = Math.abs(py) - h / 2 + r;
      let nx = 0,
        ny = 0,
        distance: number;
      if (qx > 0 && qy > 0) {
        distance = r - (qx ** power + qy ** power) ** (1 / power);
        nx = qx ** (power - 1);
        ny = qy ** (power - 1);
        const length = Math.hypot(nx, ny);
        nx /= length;
        ny /= length;
      } else {
        distance = r - Math.max(qx, qy);
        if (qx > qy) nx = 1;
        else ny = 1;
      }
      if (distance >= bezel) continue;
      const t = Math.max(0, distance / bezel);
      // On a circular edge the sine of the incidence angle falls off linearly.
      const bend = refraction(RIM * (1 - t)) / MAX_BEND;
      const fade = Math.min(1, Math.max(0, (t - 0.2) / 0.8));
      const i = 4 * (y * w + x);
      data[i] = 127.5 - Math.sign(px) * nx * bend * 127.5;
      data[i + 1] = 127.5 - Math.sign(py) * ny * bend * 127.5;
      data[i + 2] = 255 * (1 - fade * fade * (3 - 2 * fade));
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

let count = 0;

/** Bends whatever is painted behind `node`. Chromium only. */
export function attachLens(
  node: HTMLElement,
  { bezel, depth, blur }: Omit<GlassSettings, "quality">,
) {
  let svg: SVGSVGElement | null = null;
  let frame = 0;
  let version = 0;
  let size = "";
  async function build() {
    const w = node.offsetWidth,
      h = node.offsetHeight;
    if (!w || !h || size === w + "x" + h) return;
    size = w + "x" + h;
    const current = ++version;
    const css = getComputedStyle(node);
    const squircle = /squircle|superellipse\(2\)/.test(
      css.getPropertyValue("corner-top-left-shape"),
    );
    const half = Math.min(w, h) / 2;
    const map = lensMap(
      w,
      h,
      parseFloat(css.borderTopLeftRadius) || 0,
      squircle ? 4 : 2,
      Math.max(1, Math.min(bezel, half)),
    );
    // Decode first, otherwise the new filter paints one frame without its map.
    const image = new Image();
    image.src = map;
    await image.decode().catch(() => {});
    if (current !== version) return;
    // A fresh id per build: Chromium may keep painting an edited filter as it was.
    const id = "suno-lens-" + ++count;
    const box = `x="0" y="0" width="${w}" height="${h}"`;
    const holder = document.createElement("div");
    holder.innerHTML = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="${id}" ${box} filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feImage href="${map}" ${box} preserveAspectRatio="none" result="map"/>
<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="frost"/>
<feDisplacementMap in="SourceGraphic" in2="map" scale="${2 * MAX_BEND * Math.min(depth, half)}" xChannelSelector="R" yChannelSelector="G" result="bent"/>
<feColorMatrix in="map" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0" result="edge"/>
<feComposite in="bent" in2="edge" operator="in" result="rim"/>
<feMerge><feMergeNode in="frost"/><feMergeNode in="rim"/></feMerge>
</filter></svg>`;
    const next = holder.firstElementChild as SVGSVGElement;
    document.body.append(next);
    node.style.backdropFilter = `saturate(1.35) url("#${id}")`;
    svg?.remove();
    svg = next;
  }
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(build);
  });
  observer.observe(node, { box: "border-box" });
  return () => {
    version++;
    cancelAnimationFrame(frame);
    observer.disconnect();
    node.style.backdropFilter = "";
    svg?.remove();
  };
}
