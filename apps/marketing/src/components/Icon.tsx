const PATHS = {
  check: "m4 12 5 5 11-11",
  pause: "M8 5v14m8-14v14",
  play: "M6 4l14 8-14 8Z",
  restart: "M3 4v6h6M3 10a9 9 0 1 1 1 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  trend: "M5 19 19 5M6 5h13v13",
  shield: "M12 2C14 4 18 5 21 6v5c0 5-4 9-9 11-5-2-9-6-9-11V6c3-1 7-2 9-4ZM8 12l3 3 5-6",
  bag: "M5 6h14q3 0 3 3v9q0 3-3 3H5q-3 0-3-3V9q0-3 3-3ZM8 6V4q0-1 1-1h6q1 0 1 1v2M3 11q9 5 18 0M12 12v3",
};

export function Icon({ name, size = 18 }: { name: keyof typeof PATHS; size?: number }) {
  const sharp = name === "arrow";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sharp ? 1.75 : 1.8}
      strokeLinecap={sharp ? "square" : "round"}
      strokeLinejoin={sharp ? undefined : "round"}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
