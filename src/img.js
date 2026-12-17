import credits from './credits.json';
// Responsive <img> for a locally stored, optimised WebP photo.
export const photo = (id, alt, sizes = '(max-width:700px) 92vw, 380px', eager = false) => {
  const c = credits[id]; if (!c) return '';
  const w = c.widths, h = (x) => Math.round(x * c.ratio[1] / c.ratio[0]);
  return `<img src="/img/${id}-${w[1]}.webp" srcset="${w.map((x) => `/img/${id}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}" width="${w[1]}" height="${h(w[1])}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
};
export const creditList = () => Object.entries(credits).map(([id, c]) => ({ id, ...c }));
export const hasPhoto = (id) => !!credits[id];
