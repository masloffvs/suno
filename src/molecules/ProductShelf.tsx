import {
  Children,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "../i18n";

/** Cards in as many columns as fit. */
export function ProductGrid({ children }: { children: ReactNode }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] gap-3">
      {Children.map(children, (child) => (
        <li>{child}</li>
      ))}
    </ul>
  );
}

const arrow =
  "absolute top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-line text-ink shadow-lg hover:brightness-110";

/** How far a row dissolves at an edge that has more behind it. */
const FADE = 72;

/** A titled row of cards that scrolls sideways. */
export function ProductShelf({
  title,
  count,
  onViewAll,
  children,
}: {
  title: string;
  /** All there are, of which the row may show a few. */
  count?: number;
  onViewAll?: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const { system, number } = useLocale();
  const row = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState({ back: false, forward: false });
  function measure() {
    const { scrollLeft, scrollWidth, clientWidth } = row.current!;
    const back = scrollLeft > 1,
      forward = scrollLeft + clientWidth < scrollWidth - 1;
    setMore((old) =>
      old.back === back && old.forward === forward ? old : { back, forward },
    );
  }
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(row.current!);
    return () => observer.disconnect();
  }, []);
  // The cards may have changed without the row changing its size.
  useEffect(measure);
  const scroll = (side: 1 | -1) =>
    row.current!.scrollBy({
      left: side * row.current!.clientWidth * 0.8,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  return (
    <section aria-labelledby={id}>
      <header className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2 id={id} className="text-sm font-semibold">
          {title}
        </h2>
        {onViewAll && (
          <button
            type="button"
            className="text-xs font-medium text-leaf hover:underline"
            onClick={onViewAll}
          >
            {system.market.viewAll(number(count ?? Children.count(children)))}
          </button>
        )}
      </header>
      <div className="relative">
        <ul
          ref={row}
          onScroll={measure}
          // A card snaps clear of the fade, not under it.
          className="-my-2 flex snap-x scroll-px-18 gap-3 overflow-x-auto py-2 [scrollbar-width:none]"
          // A mask, so that it works over any background.
          style={{
            maskImage: `linear-gradient(to right, transparent, black ${more.back ? FADE : 0}px, black calc(100% - ${more.forward ? FADE : 0}px), transparent)`,
          }}
        >
          {Children.map(children, (child) => (
            <li className="w-56 shrink-0 snap-start">{child}</li>
          ))}
        </ul>
        {more.back && (
          <button
            type="button"
            aria-label={system.market.previous}
            className={`${arrow} left-1`}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft size={16} />
          </button>
        )}
        {more.forward && (
          <button
            type="button"
            aria-label={system.market.next}
            className={`${arrow} right-1`}
            onClick={() => scroll(1)}
          >
            <ChevronRight size={16} />
          </button>
        )}
      </div>
    </section>
  );
}
