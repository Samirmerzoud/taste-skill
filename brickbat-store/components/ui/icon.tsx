const PATHS = {
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Zm11.5-1a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12",
  muted: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Zm12 0 5 5m0-5-5 5",
  pause: "M8.5 5.5v13m7-13v13",
  close: "m6.5 6.5 11 11m0-11-11 11",
  bag: "M5.5 8.5h13l-1 11h-11l-1-11Zm3.5 0V8a3 3 0 0 1 6 0v.5",
  down: "m6.5 9.5 5.5 5.5 5.5-5.5",
  arrow: "M5 12h14M13 6l6 6-6 6",
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
