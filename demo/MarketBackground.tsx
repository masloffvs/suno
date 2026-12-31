import { useEffect, useRef, useState } from "react";
import { colorReader, useThemeVersion } from "../src/atoms/node-canvas";
import Antigravity from "./vendor/Antigravity";

/** Particles behind the hero, in the colours of the theme and the accent. */
export function MarketBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const version = useThemeVersion(ref);
  const [theme, setTheme] = useState<{ colors: string[]; light: boolean }>();
  // The component wants colour values, not var().
  useEffect(() => {
    const color = colorReader(ref.current!);
    setTheme({
      colors: ["accent", "leaf", "info"].map((name) =>
        color(`var(--color-${name})`),
      ),
      light:
        ref.current!.closest<HTMLElement>("[data-theme]")?.dataset.theme !==
        "dark",
    });
  }, [version]);
  return (
    // Thinned out in the middle, where the text is.
    <div
      ref={ref}
      className="size-full blur-[1.5px] [mask-image:radial-gradient(ellipse_80%_62%_at_center,rgb(0_0_0/12%)_65%,black)] @xl:[mask-image:radial-gradient(ellipse_38%_60%_at_center,rgb(0_0_0/12%)_55%,black)]"
    >
      {theme && (
        <Antigravity
          colors={theme.colors}
          lightMode={theme.light}
          // Radii are in 1/31.5 of the height: the ring passes beside the text.
          count={2200}
          magnetRadius={40}
          ringRadius={32}
          particleSize={3}
          ambient={0.22}
          autoAnimate
          clickRipple
        />
      )}
    </div>
  );
}
