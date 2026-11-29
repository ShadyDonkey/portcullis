import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

interface IconProps {
  icon: PhosphorIcon;
  size?: 14 | 16 | 20 | 24;
  label?: string;
  children?: never;
}

export function I({ icon: C, size = 16, label }: IconProps): ReactNode {
  if (label) {
    return (
      <C size={size} weight="regular" role="img" aria-label={label} />
    );
  }
  return <C size={size} weight="regular" aria-hidden="true" />;
}
