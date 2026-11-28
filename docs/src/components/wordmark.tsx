import { Logo } from '@/components/Logo';

interface WordmarkProps {
  size?: number;
}

export function Wordmark({ size = 24 }: WordmarkProps) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <Logo size={size} />
      Portcullis
    </span>
  );
}
