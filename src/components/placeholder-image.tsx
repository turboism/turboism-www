import { cn } from "@/lib/utils";

interface PlaceholderImageProps {
  label: string;
  width?: number;
  height?: number;
  className?: string;
}

export function PlaceholderImage({
  label,
  width = 400,
  height = 240,
  className,
}: PlaceholderImageProps) {
  const id = `placeholder-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border-soft bg-surface-code shadow-glow-blue-placeholder",
        className
      )}
      style={{ width, height }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0"
        aria-labelledby={`${id}-title`}
      >
        <title id={`${id}-title`}>{label} placeholder</title>
        <defs>
          <linearGradient id={`${id}-glow`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--blue)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--blue)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width={width} height={height} fill={`url(#${id}-glow)`} />
        <g opacity="0.15">
          <line x1="0" y1={height * 0.33} x2={width} y2={height * 0.33} stroke="var(--foreground-base)" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="0" y1={height * 0.66} x2={width} y2={height * 0.66} stroke="var(--foreground-base)" strokeWidth="1" strokeDasharray="4 4" />
        </g>
        <circle cx={width * 0.8} cy={height * 0.2} r={height * 0.15} fill="var(--blue)" fillOpacity="0.2" />
        <circle cx={width * 0.2} cy={height * 0.8} r={height * 0.1} fill="var(--blue)" fillOpacity="0.15" />
        <rect x={width * 0.15} y={height * 0.45} width={width * 0.7} height={height * 0.12} rx="4" fill="var(--surface)" />
        <rect x={width * 0.25} y={height * 0.62} width={width * 0.5} height={height * 0.08} rx="4" fill="var(--surface)" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="rounded-md bg-surface-glass-opaque px-3 py-1 text-xs font-mono text-primary ring-1 ring-primary/30">
          {label}
        </span>
      </div>
    </div>
  );
}
