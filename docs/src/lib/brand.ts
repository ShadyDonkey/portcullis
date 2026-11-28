// Single source for the Portcullis mark: an angular shield outline with a
// crossbar and three tines. The static copies in public/favicon.svg and
// public/brand/ are written from the same path data.
export const brandViewBox = '0 0 64 64';

export interface BrandPath {
  d: string;
  fillRule?: 'evenodd';
}

export const brandPaths: readonly BrandPath[] = [
  { d: 'M32 4L58 13V36L32 60L6 36V13ZM32 10.5L52 17.5V34.3L32 53.5L12 34.3V17.5Z', fillRule: 'evenodd' },
  { d: 'M12 24H52V28H12Z' },
  { d: 'M20 11H24V36L22 42L20 36ZM30 8H34V42L32 50L30 42ZM40 11H44V36L42 42L40 36Z' },
];
