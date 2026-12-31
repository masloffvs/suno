import { useEffect, useState } from "react";

/**
 * `Date.now()`, renewed on every whole multiple of `every` milliseconds, so
 * that a minute changes when the clock does. `null` stops it.
 */
export function useTickingNow(every: number | null) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (every === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      timer = setTimeout(tick, every - (time % every));
    };
    tick();
    return () => clearTimeout(timer);
  }, [every]);
  return now;
}
