export function Logo({ size = 24, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const background = tone === "dark" ? "#17171a" : "rgba(255,255,255,0.1)";

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill={background} />
      <path
        d="M6.5 14.2 12 8.3l5.5 5.9"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 17.4h10"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.45"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
