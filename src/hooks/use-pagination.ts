import { useState } from "react";

export function usePagination<T>(items: readonly T[], initialSize = 10) {
  const [requested, setPage] = useState(1);
  const [pageSize, setSize] = useState(initialSize);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  // The list may have shrunk since the page was chosen.
  const page = Math.min(requested, pageCount);
  const pageItems = items.slice((page - 1) * pageSize, page * pageSize);
  /** Keeps the first row on screen when the size changes. */
  function setPageSize(size: number) {
    setPage(Math.floor(((page - 1) * pageSize) / size) + 1);
    setSize(size);
  }
  return {
    page,
    pageSize,
    pageCount,
    pageItems,
    total: items.length,
    setPage,
    setPageSize,
  };
}
