import type { CSSProperties, JSX } from "react";

/** Only the props the demo uses; the component has more. */
export default function Antigravity(props: {
  colors?: string[];
  count?: number;
  magnetRadius?: number;
  ringRadius?: number;
  particleSize?: number;
  ambient?: number;
  lightMode?: boolean;
  autoAnimate?: boolean;
  clickRipple?: boolean;
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}): JSX.Element;
