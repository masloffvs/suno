import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { Select } from "../atoms/Select";
import { useLocale } from "../i18n";

/** First, last and the neighbours of the current page; null stands for a gap. */
function pageList(page: number, count: number): (number | null)[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  // Always seven slots, so the arrows stay put while paging.
  if (page <= 4) return [1, 2, 3, 4, 5, null, count];
  if (page >= count - 3)
    return [1, null, count - 4, count - 3, count - 2, count - 1, count];
  return [1, null, page - 1, page, page + 1, null, count];
}

export function Pagination({
  page,
  pageSize,
  total,
  sizes = [10, 25, 50],
  onPageChange,
  onPageSizeChange,
  compact,
}: {
  page: number;
  pageSize: number;
  total: number;
  sizes?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** Only the arrows, for a narrow place. */
  compact?: boolean;
}) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const { system, number } = useLocale();
  const first = total ? (page - 1) * pageSize + 1 : 0;
  return (
    <nav
      aria-label={system.pagination.label}
      className="flex flex-wrap items-center gap-2 px-3 py-1.5 text-xs tabular-nums"
    >
      <span className="text-muted">
        {system.pagination.range(
          number(first),
          number(Math.min(total, page * pageSize)),
          number(total),
        )}
      </span>
      {onPageSizeChange && (
        <Select
          aria-label={system.pagination.size}
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {sizes.map((size) => (
            <option key={size} value={size}>
              {system.pagination.perPage(number(size))}
            </option>
          ))}
        </Select>
      )}
      <div className="ml-auto flex items-center gap-0.5">
        <IconButton
          label={system.pagination.previous}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={14} />
        </IconButton>
        {(compact ? [] : pageList(page, count)).map((item, index) =>
          item === null ? (
            <span key={"gap" + index} className="w-6 text-center text-muted">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-label={system.pagination.page(number(item))}
              aria-current={item === page ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className="h-6 min-w-6 rounded-lg px-1 text-muted hover:bg-line hover:text-ink aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-forest"
            >
              {number(item)}
            </button>
          ),
        )}
        <IconButton
          label={system.pagination.next}
          disabled={page >= count}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight size={14} />
        </IconButton>
      </div>
    </nav>
  );
}
