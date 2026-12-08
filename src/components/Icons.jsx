const svgProps = (size = 14) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  style: { flexShrink: 0, verticalAlign: '-2px' },
  'aria-hidden': 'true',
});

export function PlayIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)} fill="currentColor" stroke="none">
      <polygon points="6,4 20,12 6,20" />
    </svg>
  );
}

export function PauseIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)} fill="currentColor" stroke="none">
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

export function StepBackIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function StepForwardIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export function SkipStartIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <line x1="6" y1="5" x2="6" y2="19" />
      <polygon points="18,5 9,12 18,19" fill="currentColor" />
    </svg>
  );
}

export function SkipEndIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <line x1="18" y1="5" x2="18" y2="19" />
      <polygon points="6,5 15,12 6,19" fill="currentColor" />
    </svg>
  );
}

export function DatabaseIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
    </svg>
  );
}

export function CodeIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  );
}

export function LayoutIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </svg>
  );
}

export function SparkIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
    </svg>
  );
}

export function GraphIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="12" cy="18" r="3" />
      <line x1="8.5" y1="7.5" x2="15.5" y2="7.5" />
      <line x1="7.5" y1="8.5" x2="10.8" y2="15.3" />
      <line x1="16.5" y1="8.5" x2="13.2" y2="15.3" />
    </svg>
  );
}

export function ClockIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  );
}

export function MemoryIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <line x1="9" y1="1" x2="9" y2="4" />
      <line x1="15" y1="1" x2="15" y2="4" />
      <line x1="9" y1="20" x2="9" y2="23" />
      <line x1="15" y1="20" x2="15" y2="23" />
    </svg>
  );
}

export function AlertIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function InfoIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

export function CheckIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function CloseIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function KeyIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="M21 2l-9.6 9.6" />
      <path d="M15.5 7.5l3 3L22 7l-3-3" />
    </svg>
  );
}

export function GlobeIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18" />
    </svg>
  );
}

export function ShuffleIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="16 3 21 3 21 8" />
      <line x1="4" y1="20" x2="21" y2="3" />
      <polyline points="21 16 21 21 16 21" />
      <line x1="15" y1="15" x2="21" y2="21" />
      <line x1="4" y1="4" x2="9" y2="9" />
    </svg>
  );
}

export function MonitorIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

export function TabletIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

export function MobileIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

export function TerminalIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  );
}

export function TreeIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <path d="M6 3v12" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M18 9a9 9 0 0 1-9 9" />
    </svg>
  );
}

export function ZoomInIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="11" y1="8" x2="11" y2="14" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  );
}

export function ZoomOutIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  );
}

export function MaximizeIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="15 3 21 3 21 9" />
      <polyline points="9 21 3 21 3 15" />
      <line x1="21" y1="3" x2="14" y2="10" />
      <line x1="3" y1="21" x2="10" y2="14" />
    </svg>
  );
}

export function MinimizeIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polyline points="4 14 10 14 10 20" />
      <polyline points="20 10 14 10 14 4" />
      <line x1="14" y1="10" x2="21" y2="3" />
      <line x1="3" y1="21" x2="10" y2="14" />
    </svg>
  );
}

export function BoltIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

export function EditIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  );
}

export function ThemeIcon({ size = 14 }) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor" />
    </svg>
  );
}

export function LabIcon({ kind, size = 14 }) {
  switch (kind) {
    case 'sql': return <DatabaseIcon size={size} />;
    case 'frontend': return <LayoutIcon size={size} />;
    case 'ai': return <SparkIcon size={size} />;
    case 'dsa': return <GraphIcon size={size} />;
    case 'bolt': return <BoltIcon size={size} />;
    default: return <CodeIcon size={size} />;
  }
}
