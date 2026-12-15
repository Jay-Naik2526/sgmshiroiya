import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import pages from './pages.json'
import dims from './dims.json'
import vids from './videos.json'
import vtitles from './videoTitles.json'
import FadeImg from './FadeImg'
import SiteHeader from './SiteHeader'
import { GROUP_OF, BANNERS, ORIGINAL } from './site'
import { SCHOOL } from './data'
import { pagePhoto } from './media'

const TITLES = { fairs_exihibitions: 'Fairs and exhibitions', dress_code: 'Dress code', water: 'Water conservation', visits_outgoings: 'Visits and outings', schoolcampus: 'Campus overview', holidays: 'FIT India movement', club: 'Clubs', whats_new: 'What’s new', application_availability: 'Application availability', events_gallery: 'Events gallery', vacancy_status: 'Vacancies', sports: 'Sports and other activities' }
const GAL_PAGES = new Set(['events_gallery', 'awards_gallery', 'aluna_gallery', 'sports_gallery', 'science_gallery', 'teachers_gallery', 'installation_gallery'])
const NO_BANNER_PHOTO = new Set(['awards_gallery', 'our_faculties', 'the_school', 'events_gallery', 'dress_code'])
const thumb = (src) => src.replace('/site/', '/site/t/')
const chunk = (t) => {   // long run-on paragraphs are broken at sentence ends so they read as paragraphs
  if (t.length < 520) return [t]
  const out = []; let cur = ''
  for (const part of t.split(/(?<=[.!?])\s+(?=[A-Z])/)) { if ((cur + ' ' + part).length > 340 && cur) { out.push(cur); cur = part } else cur = cur ? cur + ' ' + part : part }
  if (cur) out.push(cur); return out
}
const fileHref = (h) => (/^https?:/.test(h) ? h : `${ORIGINAL}/${h.replace(/^\//, '')}`)
const linkify = (t) => t.split(/(\u27e6[^\u27e7]+\u27e7|\b[\w.+-]+@[\w-]+\.[\w.]+\b|\(?0\d{4,5}\)?-?\d{6}\b|\b[6-9]\d{9}\b)/g).map((p, i) => {
  if (p.startsWith('\u27e6')) { const [x, h] = p.slice(1, -1).split('|'); return <a key={i} className="file" href={fileHref(h)} target="_blank" rel="noreferrer">{x}</a> }
  if (/@/.test(p)) return <a key={i} href={'mailto:' + p}>{p}</a>
  if (/^\d/.test(p) && /^(\(?0\d{4,5}\)?-?\d{6}|[6-9]\d{9})$/.test(p)) return <a key={i} href={'tel:' + p.replace(/[^\d]/g, '')}>{p}</a>
  return p
})

function Lightbox({ list, caps, i, set, opener }) {
  const closeRef = useRef(), box = useRef(), touch = useRef(null)
  const n = list.length
  const go = (d) => set((i + d + n) % n)
  useEffect(() => {
    if (i == null) return
    const prevFocus = opener.current
    closeRef.current?.focus()
    const k = (e) => {
      if (e.key === 'Escape') set(null)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Tab' && box.current) {   // keep focus inside the dialog
        const f = [...box.current.querySelectorAll('button')]
        const idx = f.indexOf(document.activeElement)
        if (e.shiftKey && idx <= 0) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && idx === f.length - 1) { e.preventDefault(); f[0].focus() }
      }
    }
    addEventListener('keydown', k); document.body.classList.add('lock')
    return () => { removeEventListener('keydown', k); document.body.classList.remove('lock'); prevFocus && prevFocus.focus && prevFocus.focus() }
  }, [i == null])
  useEffect(() => { if (i == null) return; [1, -1].forEach((d) => { const im = new Image(); im.src = list[(i + d + n) % n] }) }, [i])
  if (i == null || !list[i]) return null
  const cap = caps[list[i]]
  return (
    <div className="lb" ref={box} role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => set(null)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1) }}>
      <FadeImg key={list[i]} src={list[i]} alt={cap || `Photo ${i + 1} of ${n}`} onClick={(e) => e.stopPropagation()} />
      <button ref={closeRef} className="lb-x" aria-label="Close" onClick={() => set(null)}>×</button>
      <button className="lb-n prev" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); go(-1) }}>‹</button>
      <button className="lb-n next" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); go(1) }}>›</button>
      <span className="lb-c" aria-live="polite">{cap ? cap + ' · ' : ''}{i + 1} of {n}</span>
    </div>
  )
}

function Img({ src, alt = '' }) {
  const d = dims[src]
  return <FadeImg src={thumb(src)} alt={alt} width={d?.[0]} height={d?.[1]} loading="lazy" decoding="async" />
}

const PAGE = 24
function More({ shown, total, onMore, what = 'photos' }) {
  if (shown >= total) return null
  return <p className="more-wrap"><button className="more-btn" onClick={onMore}>Show more {what} <span>{total - shown} left</span></button></p>
}

function Gallery({ s, onOpen, name }) {
  const [n, setN] = useState(PAGE)
  if (s.length <= 2) {   // posters (toppers, notices) show large and in full
    return <div className="posters">{s.map((src, i) => <button key={i} onClick={(e) => onOpen(src, e.currentTarget)} aria-label={`Open ${name} image ${i + 1} full size`}><FadeImg src={src} alt="" loading="lazy" decoding="async" /></button>)}</div>
  }
  return (
    <>
      <div className="gal">
        {s.slice(0, n).map((src, i) => (
          <button key={src} onClick={(e) => onOpen(src, e.currentTarget)} aria-label={`Open photo ${i + 1} of ${s.length}`}><Img src={src} /></button>
        ))}
      </div>
      <More shown={n} total={s.length} onMore={() => setN(n + PAGE * 2)} />
    </>
  )
}

function Figs({ f, onOpen }) {
  const [n, setN] = useState(PAGE)
  return (
    <>
      <div className="gal figs">
        {f.slice(0, n).map((x, i) => (
          <figure key={x.s}>
            <button onClick={(e) => onOpen(x.s, e.currentTarget)} aria-label={x.c || `Open photo ${i + 1}`}><Img src={x.s} alt={x.c || ''} /></button>
            {x.c && <figcaption>{x.c.replace(/^[:\s"“]+|[:\s"”]+$/g, '')}</figcaption>}
          </figure>
        ))}
      </div>
      <More shown={n} total={f.length} onMore={() => setN(n + PAGE * 2)} />
    </>
  )
}

function Videos({ slug }) {
  const list = vids[slug] || []
  const [on, setOn] = useState(null), [n, setN] = useState(9)
  if (!list.length) return null
  return (
    <section id="videos" className="videos" aria-label="Videos">
      <h2>Videos</h2>
      <div className="vgrid">
        {list.slice(0, n).map((u) => {
          const id = u.split('/embed/')[1].split('?')[0], title = vtitles[id] || 'School video'
          return (
            <figure key={id} className="vid">
              {on === id
                ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                : <button onClick={() => setOn(id)} aria-label={`Play video: ${title}`}>
                    <FadeImg src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" width="480" height="360" />
                    <i aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></i>
                  </button>}
              <figcaption>{title}</figcaption>
            </figure>
          )
        })}
      </div>
      <More shown={n} total={list.length} onMore={() => setN(n + 9)} what="videos" />
    </section>
  )
}

function Awards({ years, onOpen }) {
  return (
    <div className="awards">
      {years.map((y) => (
        <section key={y.year} className="year">
          <h2>{y.year}</h2>
          <i className="rule" aria-hidden="true"><b /><b /><b /></i>
          <div className="streams">
            {y.groups.map((g, i) => (
              <article key={i} className="stream">
                <h3>{g.label}</h3>
                {g.posters.map((src) => <button key={src} className="poster" onClick={(e) => onOpen(src, e.currentTarget)} aria-label={`Open ${g.label} ${y.year} poster full size`}><FadeImg src={thumb(src)} alt={`${g.label} rankers ${y.year}`} width={dims[src]?.[0]} height={dims[src]?.[1]} loading="lazy" decoding="async" /></button>)}
                {g.people.map((p, j) => (
                  <figure key={j}>
                    <button onClick={(e) => onOpen(p.s, e.currentTarget)} aria-label={`Open photo of ${p.c}`}><FadeImg src={thumb(p.s)} alt={p.c} width={dims[p.s]?.[0]} height={dims[p.s]?.[1]} loading="lazy" decoding="async" /></button>
                    <figcaption>{p.c}</figcaption>
                  </figure>
                ))}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function Table({ r, label }) {
  // a first row with a single filled cell is the table's title; the next short row is its header
  let rows = r, title = null
  if (rows.length > 2 && rows[0].filter(Boolean).length === 1) { title = rows[0].find(Boolean); rows = rows.slice(1) }
  const head = rows.length > 1 && rows[0].filter(Boolean).length > 0 && rows[0].every((c) => c.length < 60)
  return (
    <div className="tbl" tabIndex={0} role="region" aria-label={title || label || 'Table'}><table>
      {title && <caption>{title}</caption>}
      {head && <thead><tr>{rows[0].map((c, i) => <th scope="col" key={i}>{c}</th>)}</tr></thead>}
      <tbody>{(head ? rows.slice(1) : rows).map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} style={/^\s{2,}/.test(c) ? { paddingLeft: 32 } : undefined}>{linkify(c.trim())}</td>)}</tr>)}</tbody>
    </table></div>
  )
}

export default function PageView() {
  const { slug } = useParams()
  const page = Object.hasOwn(pages, slug) ? pages[slug] : null
  const [lb, setLb] = useState(null)
  const opener = useRef(null)
  useEffect(() => { window.scrollTo(0, 0); setLb(null) }, [slug])
  const bannerImg = useRef()
  useLayoutEffect(() => {
    const els = [...document.querySelectorAll('.prose > *:not(.awards), .year > h2, .stream, .gal > *, .posters > *, .related a, .related h2')]
    els.forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--d', `${(i % 6) * 60}ms`) })
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: 0.01, rootMargin: '0px 0px -4% 0px' })
    els.forEach((el) => io.observe(el))
    let raf
    const par = () => { if (bannerImg.current) bannerImg.current.style.transform = `translate3d(0, ${Math.min(window.scrollY, 600) * 0.22}px, 0) scale(1.06)`; raf = 0 }
    const onS = () => { if (!raf) raf = requestAnimationFrame(par) }
    addEventListener('scroll', onS, { passive: true })
    return () => { io.disconnect(); removeEventListener('scroll', onS) }
  }, [slug])
  useEffect(() => { document.title = page ? `${page.title && (TITLES[slug] || page.title)} · ${SCHOOL.name}` : `Page not found · ${SCHOOL.name}` }, [slug])
  if (!page) return <><SiteHeader solid /><main className="inner nf"><h1>Page not found</h1><p>That page does not exist. Try the menu above, or <Link to="/">go to the home page</Link>.</p></main></>
  const group = GROUP_OF[slug]
  const title = TITLES[slug] || page.title
  const all = page.blocks.flatMap((b) => (b.t === 'awards' ? b.years.flatMap((y) => y.groups.flatMap((g) => [...g.posters, ...g.people.map((p) => p.s)])) : b.t === 'gallery' ? b.s : b.t === 'img' ? [b.s] : b.t === 'figs' ? b.f.map((f) => f.s) : []))
  const fi = page.blocks.findIndex((b) => b.t === 'p' && b.x.length > 60 && b.x.length < 320)
  const firstP = fi === 0 || (fi === 1 && page.blocks[0].t === 'h') ? fi : -1
  const rel = group ? group.items.filter(([s]) => s !== slug && pagePhoto(s) && !NO_BANNER_PHOTO.has(s)).slice(0, 4) : []
  const caps = {}
  page.blocks.forEach((b) => { if (b.t === 'figs') b.f.forEach((f) => f.c && (caps[f.s] = f.c)); if (b.t === 'awards') b.years.forEach((y) => y.groups.forEach((g) => g.people.forEach((p) => (caps[p.s] = p.c + ' · ' + y.year)))) })
  const open = (src, el) => { opener.current = el; setLb(all.indexOf(src)) }
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <SiteHeader solid />
      <div className="banner">
        <img ref={(el) => { bannerImg.current = el; if (el && el.complete && el.naturalWidth) el.classList.add('on') }} onLoad={(e) => e.currentTarget.classList.add('on')} className="banner-img fx" src={(!NO_BANNER_PHOTO.has(slug) && pagePhoto(slug)) || BANNERS[group?.label] || '/img/School1.JPG'} alt="" decoding="async" />
        <div className="banner-in">
          <p className="crumbs"><Link to="/">Home</Link>{group && <> <span aria-hidden="true">/</span> <Link to={group.to}>{group.label}</Link></>}</p>
          <h1>{title}</h1>
          <i className="rule" aria-hidden="true"><b /><b /><b /></i>
        </div>
      </div>
      <div className={'inner' + (group && group.items.length > 1 ? '' : ' solo')}>
        {group && group.items.length > 1 && (
          <>
            <details className="secnav" key={slug}>
              <summary><span>{group.label}</span><b>{title}</b></summary>
              <ul>{group.items.map(([s2, t]) => <li key={s2}><Link to={'/page/' + s2} aria-current={s2 === slug ? 'page' : undefined}>{t}</Link></li>)}</ul>
            </details>
            <aside className="side" aria-label={group.label}>
              <p>{group.label}</p>
              <ul>{group.items.map(([s2, t]) => <li key={s2}><Link to={'/page/' + s2} aria-current={s2 === slug ? 'page' : undefined}>{t}</Link></li>)}</ul>
            </aside>
          </>
        )}
        <main id="content" className="prose" tabIndex={-1}>
          {page.blocks.map((b, i) => {
            switch (b.t) {
              case 'h': if (GAL_PAGES.has(slug) && !['gallery', 'figs', 'img'].includes(page.blocks[i + 1]?.t)) return null; return b.l <= 2 ? <h2 key={i}>{b.x}</h2> : <h3 key={i}>{b.x}</h3>
              case 'p': return chunk(b.x).map((t, j) => <p key={i + '-' + j} className={i === firstP && j === 0 ? 'lead' : undefined}>{linkify(t)}</p>)
              case 'awards': return <Awards key={i} years={b.years} onOpen={open} />
              case 'note': return <p key={i} className="note" role="note">{b.x}</p>
              case 'ilink': return <p key={i}><Link className="more-link" to={b.h}>{b.x} →</Link></p>
              case 'stats': return <dl key={i} className="stats">{b.f.map(([n, t]) => <div key={n}><dt>{n}</dt><dd>{t}</dd></div>)}</dl>
              case 'ul': { const L = b.o ? 'ol' : 'ul'; return <L key={i}>{b.i.map((x, j) => <li key={j}>{linkify(x)}</li>)}</L> }
              case 'table': return <Table key={i} r={b.r} label={title} />
              case 'figs': return <Figs key={i} f={b.f} onOpen={open} />
              case 'gallery': return <Gallery key={i} s={b.s} onOpen={open} name={title} />
              case 'img': return <Gallery key={i} s={[b.s]} onOpen={open} name={title} />
              case 'link': return <p key={i}><a className="file" href={fileHref(b.h)} target="_blank" rel="noreferrer">{b.x}</a></p>
              case 'video': return null // videos come in the last phase
              case 'hr': return <hr key={i} />
              default: return null
            }
          })}
          <Videos slug={slug} />
          {slug === 'contact_us' && <p><a className="btn primary" href={'mailto:' + SCHOOL.email}>Email the school</a></p>}
        </main>
      </div>
      {rel.length > 0 && (
        <section className="related" aria-label="More from this section">
          <h2>More in {group.label.toLowerCase()}</h2>
          <div>{rel.map(([s, t]) => <Link key={s} to={'/page/' + s} style={{ backgroundImage: `url(${pagePhoto(s)})` }}><span>{t}</span></Link>)}</div>
        </section>
      )}
      <Lightbox list={all} caps={caps} i={lb} set={setLb} opener={opener} />
      <footer className="site-foot">
        <p>{SCHOOL.formal}, {SCHOOL.place}</p>
        <p>A concept redesign made by an alumnus. The official website is <a href={SCHOOL.site} target="_blank" rel="noreferrer">sgmshiroiya.org</a>.</p>
      </footer>
    </>
  )
}
