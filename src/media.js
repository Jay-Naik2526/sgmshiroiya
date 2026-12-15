import pages from './pages.json'
// first real photo on a page, used for banners and cards
const cache = {}
export function pagePhoto(slug) {
  if (slug in cache) return cache[slug]
  const p = Object.hasOwn(pages, slug) ? pages[slug] : null
  let src = null
  if (p) for (const b of p.blocks) {
    if (b.t === 'gallery' && b.s.length) { src = b.s[Math.min(2, b.s.length - 1)]; break }
    if (b.t === 'figs' && b.f.length) { src = b.f[Math.min(2, b.f.length - 1)].s; break }
    if (b.t === 'img') { src = b.s; break }
  }
  return (cache[slug] = src)
}
export function allPhotos(slug) {
  const p = pages[slug]; if (!p) return []
  return p.blocks.flatMap((b) => (b.t === 'gallery' ? b.s : b.t === 'img' ? [b.s] : b.t === 'figs' ? b.f.map((f) => f.s) : []))
}
