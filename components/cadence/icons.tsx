// Zyper icon set — drawn for this app: 24px grid, 1.6 stroke, round caps/joins,
// one solid "signature" detail per glyph (Airbnb-category style: friendly line + a single filled accent).
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };
function Icon({ size = 24, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}
const Solid = (props: SVGProps<SVGPathElement>) => <path fill="currentColor" stroke="none" {...props} />;

/** Adaptive — a target whose bullseye learns: rings + solid centre + a small spark. */
export const IconAdaptive = (p: P) => (
  <Icon {...p}>
    <circle cx="11" cy="13" r="8" />
    <circle cx="11" cy="13" r="4.2" />
    <Solid d="M11 11.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6Z" />
    <path d="M17 7l3.2-3.2M18.2 3.6h2.2v2.2" />
  </Icon>
);

/** Unfamiliar words — a compass: you are off the practised map. */
export const IconUnfamiliar = (p: P) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6Z" />
    <Solid d="M15.5 8.5 13.4 13.4 10.6 10.6Z" />
    <path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21" />
  </Icon>
);

/** 60-second sprint — a stopwatch with a filled sweep. */
export const IconSprint = (p: P) => (
  <Icon {...p}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M10 2.8h4M12 2.8V6M18.2 6.8l1.4-1.4" />
    <Solid d="M12 13.5V8.6a4.9 4.9 0 0 1 4.6 3.2Z" />
  </Icon>
);

/** Code — brackets around a solid cursor block. */
export const IconCode = (p: P) => (
  <Icon {...p}>
    <path d="M8 7.5 3.5 12 8 16.5M16 7.5l4.5 4.5-4.5 4.5" />
    <Solid d="M10.6 10.2h2.8v3.6h-2.8z" />
  </Icon>
);

/** Your text — a page with a folded corner and a filled quote mark. */
export const IconYourText = (p: P) => (
  <Icon {...p}>
    <path d="M6 3h8.5L19 7.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    <path d="M14.5 3v4.5H19M8.5 16h7M8.5 18.5h4.5" />
    <Solid d="M8.4 9.5h2.2v2.2c0 1-.6 1.8-1.6 2l-.3-.8c.5-.2.7-.5.8-1H8.4zm3.6 0h2.2v2.2c0 1-.6 1.8-1.6 2l-.3-.8c.5-.2.7-.5.8-1H12z" />
  </Icon>
);

/** Friend duel — a race flag with a checkered field. */
export const IconRace = (p: P) => (
  <Icon {...p}>
    <path d="M5 21V3.5" />
    <path d="M5 4h13l-2.5 4.5L18 13H5" />
    <Solid d="M7.5 4h3v4.5h-3zm3 4.5h3V13h-3z" />
  </Icon>
);

/** Settings — three sliders, knobs filled. */
export const IconSettings = (p: P) => (
  <Icon {...p}>
    <path d="M4 6h16M4 12h16M4 18h16" />
    <Solid d="M9 3.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM15.5 9.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM7 15.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z" />
  </Icon>
);

/** How it works — a speech bubble with a question mark. */
export const IconHelp = (p: P) => (
  <Icon {...p}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 15.5Z" />
    <path d="M9.8 8.2a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.8-2.2 3.1" />
    <Solid d="M12 13.4a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9Z" />
  </Icon>
);

/** Results — rising bars, last one filled. */
export const IconResults = (p: P) => (
  <Icon {...p}>
    <path d="M3.5 20.5h17" />
    <path d="M5.5 17v-4M10 17V9.5" />
    <Solid d="M13.4 17V6.5a1 1 0 0 1 1-1h1.2a1 1 0 0 1 1 1V17z" />
    <path d="M19 17v-6" />
  </Icon>
);

/** New lesson — a circular arrow around a dot. */
export const IconShuffle = (p: P) => (
  <Icon {...p}>
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
    <path d="M19.8 3.8v3.6h-3.6" />
    <Solid d="M12 10.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Z" />
  </Icon>
);

/** Keyboard layout — a small keyboard. */
export const IconLayout = (p: P) => (
  <Icon {...p}>
    <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
    <path d="M6 9.5h.01M9.3 9.5h.01M12.6 9.5h.01M15.9 9.5h.01M18 9.5h.01M6 12.5h.01M9.3 12.5h.01M12.6 12.5h.01M15.9 12.5h.01M18 12.5h.01" strokeWidth={2.2} />
    <Solid d="M8 14.6h8a.7.7 0 0 1 0 1.4H8a.7.7 0 0 1 0-1.4Z" />
  </Icon>
);

/** Light mode — a sun with a filled core. */
export const IconSun = (p: P) => (
  <Icon {...p}>
    <Solid d="M12 8.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6Z" />
    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
  </Icon>
);

/** Dark mode — a crescent with one filled star. */
export const IconMoon = (p: P) => (
  <Icon {...p}>
    <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z" />
    <Solid d="M16.6 3.2l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55Z" />
  </Icon>
);
