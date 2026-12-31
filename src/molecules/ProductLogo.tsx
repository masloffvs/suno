/** A product's picture, or its initials when there is none. */
export function ProductLogo({
  name,
  src,
  color = "var(--color-forest)",
  large = false,
}: {
  name: string;
  src?: string;
  /** Behind the initials. */
  color?: string;
  large?: boolean;
}) {
  const size = large ? "size-20 rounded-3xl text-2xl" : "size-10 rounded-xl";
  // The name is printed beside it, so the picture says nothing more.
  return src ? (
    <img src={src} alt="" className={`shrink-0 object-contain ${size}`} />
  ) : (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center font-semibold text-white ${size}`}
      style={{ background: color }}
    >
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
