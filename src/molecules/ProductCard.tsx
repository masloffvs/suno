import type { ReactNode } from "react";

/** One product of a catalog. All of the card opens it. */
export function ProductCard({
  name,
  vendor,
  description,
  logo,
  tags,
  note,
  onOpen,
}: {
  name: string;
  vendor: string;
  description?: string;
  logo: ReactNode;
  /** Short marks, such as what it works with. */
  tags?: readonly string[];
  /** The last line, such as the kind of product. */
  note?: string;
  onOpen: () => void;
}) {
  return (
    // No frame: the surface itself sets it apart and lifts under the pointer.
    // The transparent outline shows up in forced colours.
    <article className="card-surface relative flex h-full min-h-48 flex-col gap-3 bg-panel p-4 text-xs outline-1 outline-transparent transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-xl has-focus-visible:shadow-[0_0_0_3px_var(--color-leaf)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {logo}
      <div>
        <h3 className="text-sm leading-snug font-semibold">
          <button
            type="button"
            className="text-left after:absolute after:inset-0 focus-visible:shadow-none"
            onClick={onOpen}
          >
            {name}
          </button>
        </h3>
        <p className="text-muted">{vendor}</p>
      </div>
      {description && <p className="line-clamp-2">{description}</p>}
      {/* One quiet line instead of a row of little boxes. */}
      {(note || tags?.length) && (
        <p className="mt-auto truncate text-[11px] text-muted">
          {[note, ...(tags ?? [])].filter(Boolean).join(" · ")}
        </p>
      )}
    </article>
  );
}
