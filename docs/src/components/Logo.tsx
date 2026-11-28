import { brandPaths, brandViewBox } from '@/lib/brand';

interface LogoProps {
  size?: number;
}

export function Logo({ size = 24 }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={brandViewBox}
      width={size}
      height={size}
      style={{ color: 'var(--pc-accent)' }}
      aria-hidden="true"
    >
      {brandPaths.map((path) => (
        <path key={path.d} d={path.d} fill="currentColor" fillRule={path.fillRule} />
      ))}
    </svg>
  );
}
