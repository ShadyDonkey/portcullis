import { useId } from 'react';

interface WordmarkProps {
  size?: number;
}

export function Wordmark({ size = 22 }: WordmarkProps) {
  // Unique gradient ids per instance: the nav renders twice (visible header
  // plus hidden mobile header), and url(#…) into a display:none subtree
  // paints black.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const prefix = `pc-nav-${uid}`;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        width={size}
        height={size}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${prefix}-gd`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffa63d" />
            <stop offset="1" stopColor="#e2501a" />
          </linearGradient>
          <linearGradient id={`${prefix}-g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc766" />
            <stop offset="1" stopColor="#ff6b2c" />
          </linearGradient>
        </defs>
        <path d="M8 3h48l5 5v30L32 61 3 38V8z" fill={`url(#${prefix}-gd)`} />
        <path d="M8 3h48l5 5" fill="none" stroke="#ffd9a0" strokeOpacity=".55" strokeWidth="1.2" />
        <path d="M12 12h40v24L32 52 12 36z" style={{ fill: 'var(--pc-bg)' }} />
        <g fill={`url(#${prefix}-g)`}>
          <path d="M17 12h3.4v22l-1.7 4-1.7-4z" />
          <path d="M24 12h3.4v26l-1.7 4-1.7-4z" />
          <path d="M30.3 12h3.4v30l-1.7 4-1.7-4z" />
          <path d="M36.6 12h3.4v26l-1.7 4-1.7-4z" />
          <path d="M43.6 12h3.4v22l-1.7 4-1.7-4z" />
          <rect x="12" y="20" width="40" height="3" />
        </g>
      </svg>
      Portcullis
    </span>
  );
}
