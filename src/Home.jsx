import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { store } from './scroll'
import FadeImg from './FadeImg'
import Videos from './Videos'
import vids from './videos.json'
import SiteHeader from './SiteHeader'
import { allPhotos } from './media'
import { NAV_TREE } from './site'
import { Link } from 'react-router-dom'
import { SCHOOL, NAV, STOPS, FACTS, LEVELS, ROOMS, SPORTS, EVENTS, TOPPERS, STEPS, OFFICIAL } from './data'

const Scene = lazy(() => import('./Scene.jsx'))

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/* Rooms you walk into: the camera reaches the entrance door, the doorway dims, and each room zooms in. */
const PLATES = [
  { id: 'class', src: 'classroom', win: [1.45, 1.95, 2.45, 2.8] },
  { id: 'lab', src: 'lab', win: [2.45, 2.8, 3.05, 3.35] },
  { id: 'library', src: 'library', win: [3.05, 3.35, 3.55, 3.8] },
]

function Rooms() {
  const els = useRef([]), door = useRef(), root = useRef()
  useEffect(() => {
    let raf
    const tick = () => {
      const s = store.cur
      PLATES.forEach((p, i) => {
        const [a, b, c, d] = p.win, el = els.current[i]
        if (!el) return
        const inn = sm(a, b, s), out = sm(c, d, s), o = inn * (1 - out)
        const scale = (1 + 0.34 * (1 - inn)) * (1 + 0.22 * out) * (1 + 0.035 * Math.min(1, Math.max(0, (s - b) / (c - b))))
        el.style.opacity = o.toFixed(3)
        el.style.visibility = o < 0.004 ? 'hidden' : 'visible'
        el.style.transform = `translate3d(${(store.px * -10).toFixed(1)}px, ${(store.py * 6).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
      })
      const dark = sm(1.5, 1.75, s) * (1 - sm(1.75, 2.05, s))
      door.current.style.opacity = (dark * 0.8).toFixed(3)
      root.current.style.visibility = s > 1.4 && s < 4.1 ? 'visible' : 'hidden'
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div className="rooms" ref={root} aria-hidden="true">
      {PLATES.map((p, i) => (
        <figure className="plate" key={p.id} ref={(el) => (els.current[i] = el)}>
          <picture>
            <source media="(max-width: 800px)" srcSet={`/rooms/${p.src}_m.webp`} />
            <img src={`/rooms/${p.src}.webp`} alt="" decoding="async" />
          </picture>
          <figcaption>{ROOMS[i].t} · {ROOMS[i].note}</figcaption>
        </figure>
      ))}
      <div className="doorway" ref={door} />
    </div>
  )
}

function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    document.querySelectorAll('[data-r]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

const pick = (slug, n, off = 0) => { const a = allPhotos(slug); const step = Math.max(1, Math.floor(a.length / n)); return Array.from({ length: n }, (_, i) => a[(off + i * step) % a.length]).filter(Boolean) }
const MOM_A = [...pick('events_gallery', 8, 3), ...pick('core_activities', 4, 1)]
const MOM_B = [...pick('sports_gallery', 6, 2), ...pick('events_celebrations', 6, 5)]
const Rule = () => <i className="rule" aria-hidden="true"><b /><b /><b /></i>

function Rail({ go }) {
  const fill = useRef(), dots = useRef([])
  useEffect(() => {
    let raf
    const tick = () => {
      const s = store.cur, n = STOPS.length - 1
      if (fill.current) fill.current.style.transform = `scaleY(${Math.min(1, s / n).toFixed(4)})`
      dots.current.forEach((d, i) => d && d.classList.toggle('on', Math.abs(s - i) < 0.5))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const label = ['Home', 'About', 'Academics', 'Facilities', 'Campus life', 'Results', 'Admissions']
  return (
    <nav className="rail" aria-label="Page sections">
      <i className="rail-line" aria-hidden="true"><b ref={fill} /></i>
      {STOPS.map((id, i) => (
        <button key={id} ref={(el) => (dots.current[i] = el)} onClick={() => go(id)} aria-label={label[i]}><span>{label[i]}</span></button>
      ))}
    </nav>
  )
}

export default function Home() {
  const [ready, setReady] = useState(false)
  const [solid, setSolid] = useState(false)
  const [gl] = useState(webglOK)
  const lenis = useRef()
  useReveal()

  useEffect(() => {
    const l = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85, touchMultiplier: 1.1, smoothWheel: !store.reduced })
    lenis.current = l
    let raf
    const loop = (t) => { l.raf(t); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    let centers = []
    const secs = STOPS.map((id) => document.getElementById(id))
    const measure = () => { centers = secs.map((s) => s.offsetTop + s.offsetHeight / 2) }
    const onScroll = () => {
      setSolid(window.scrollY > 40)
      const y = window.scrollY + window.innerHeight / 2
      let i = 0
      while (i < centers.length - 1 && y > centers[i + 1]) i++
      const a = centers[i], b = centers[Math.min(i + 1, centers.length - 1)]
      const f = b > a ? Math.min(1, Math.max(0, (y - a) / (b - a))) : 0
      store.stop = i + (y < centers[0] ? 0 : f)
    }
    const onMove = (e) => { store.px = (e.clientX / innerWidth - 0.5) * 2; store.py = -(e.clientY / innerHeight - 0.5) * 2 }
    measure(); onScroll()
    l.on('scroll', onScroll)
    addEventListener('resize', measure); addEventListener('load', measure)
    if (matchMedia('(hover: hover)').matches && !store.reduced) addEventListener('pointermove', onMove)
    const t = setTimeout(measure, 900)
    return () => { cancelAnimationFrame(raf); l.destroy(); removeEventListener('resize', measure); removeEventListener('pointermove', onMove); clearTimeout(t) }
  }, [])

  useEffect(() => { document.getElementById('boot')?.remove() }, [])
  useEffect(() => { document.body.classList.toggle('lock', !ready); return () => document.body.classList.remove('lock') }, [ready])
  useEffect(() => { if (!gl) setReady(true) }, [gl])
  useEffect(() => { const t = setTimeout(() => setReady(true), 30000); return () => clearTimeout(t) }, [])

  const go = (id) => {
    const el = document.getElementById(id)
    if (el) lenis.current?.scrollTo(el, { offset: id === 'hero' ? 0 : -8, duration: 2.2 })
  }

  return (
    <>
      <a className="skip" href="#hero">Skip to content</a>
      <div className={'loader' + (ready ? ' done' : '')} aria-hidden={ready}>
        <img src="/img/logo.gif" alt="" width="72" height="72" />
        <p>{SCHOOL.name}</p>
        <i />
      </div>

      <div className="stage" style={!gl ? { backgroundImage: 'url(/hero/hero_m.webp)' } : undefined} aria-hidden="true">
        {gl && <Suspense fallback={null}><Scene onReady={() => setTimeout(() => setReady(true), 400)} /></Suspense>}
      </div>
      <Rooms />

      <SiteHeader solid={solid} />
      <Rail go={go} />

      <main>
        <section id="hero" className="sec hero">
          <div className="wrap">
            <p className="eyebrow" data-r>A CBSE school in Navsari, teaching since 1996</p>
            <h1 data-r style={{ '--d': '70ms' }}>Moulding the global citizens</h1>
            <p className="lead" data-r style={{ '--d': '140ms' }}>Nursery to Class XII on Chhapra Road, on a campus that grew from one hired room and 27 students.</p>
            <div className="cta" data-r style={{ '--d': '210ms' }}>
              <button className="btn primary" onClick={() => go('admissions')}>Admissions</button>
              <button className="btn link" onClick={() => go('about')}>Take the tour</button>
            </div>
          </div>
          <div className="scrollhint" aria-hidden="true"><span /></div>
        </section>

        <section id="about" className="sec right">
          <div className="wrap">
            <article className="panel" data-r>
              <p className="eyebrow">About the school</p>
              <FadeImg className="panel-photo" src="/img/School3.JPG" alt="The school building" loading="lazy" decoding="async" />
              <h2>A school built on values</h2>
              <Rule />
              <p><b>Vision.</b> To enhance and perfect the individual’s physical, mental and spiritual faculties to face boldly the challenges of life.</p>
              <p><b>Mission.</b> To shape young minds with values and the virtues of life, so they grow into committed and excellent citizens.</p>
              <dl className="facts">
                {FACTS.map((f) => <div key={f.n}><dt>{f.n}</dt><dd>{f.t}</dd></div>)}
              </dl>
              <figure className="quote">
                <FadeImg className="quote-photo" src="/img/principal.jpg" alt="Joy Thaliyachira K, founder and principal" width="64" height="64" /><blockquote>One becomes what one thinks and does.</blockquote>
                <figcaption>Joy Thaliyachira K, founder and trustee</figcaption>
              </figure>
              <p className="more"><Link to="/page/about">Read about the school</Link></p>
              <p className="more"><Link to="/page/fast_facts">Fast facts</Link><Link to="/page/from_the_principal-desk">From the principal’s desk</Link></p>
            </article>

          </div>
        </section>

        <section id="academics" className="sec left">
          <div className="wrap">
            <article className="panel wide" data-r>
              <p className="eyebrow">Academics</p>
              <FadeImg className="panel-photo" src="/img/gs2.JPG" alt="Students in class" loading="lazy" decoding="async" />
              <h2>From nursery to Class XII</h2>
              <Rule />
              <ul className="levels">
                {LEVELS.map((l) => (
                  <li key={l.t}><h3>{l.t}</h3><small>{l.g}</small><p>{l.d}</p><p className="meta">{l.time}</p></li>
                ))}
              </ul>
              <p className="more"><Link to="/page/primary_school">Primary school</Link></p>
              <p className="more"><Link to="/page/middle_school">Middle</Link><Link to="/page/secondary_school">Secondary</Link><Link to="/page/sr_secondary_school">Senior secondary</Link><Link to="/page/our_faculties">Faculty</Link></p>
            </article>
          </div>
        </section>

        <section id="facilities" className="sec right">
          <div className="wrap">
            <article className="panel" data-r>
              <p className="eyebrow">Facilities</p>
              <div className="duo"><FadeImg src="/rooms/lab.webp" alt="Physics laboratory" loading="lazy" /><FadeImg src="/rooms/library.webp" alt="Library" loading="lazy" /><FadeImg src="/rooms/art.webp" alt="Art room (illustration)" loading="lazy" /></div>
              <h2>Rooms built for learning</h2>
              <Rule />
              <ul className="rooms-list">
                {ROOMS.map((r) => <li key={r.id}><h3>{r.t}</h3><p>{r.d}</p></li>)}
              </ul>
              <p className="more"><Link to="/page/classrooms">Classrooms</Link><Link to="/page/laboratories">Laboratories</Link><Link to="/page/library">Library</Link><Link to="/page/club">Clubs</Link></p>
              <p className="meta">Classroom image is an illustration. Laboratory and library images are photographs from the school.</p>
            </article>
          </div>
        </section>

        <section id="life" className="sec left">
          <div className="wrap">
            <article className="panel" data-r>
              <p className="eyebrow">Campus life</p>
              <FadeImg className="panel-photo" src="/rooms/playground.webp" alt="The school field" loading="lazy" decoding="async" />
              <h2>A field, four stands and a full calendar</h2>
              <Rule />
              <p>Four coloured seating stands look across the field, where the school plays and gathers for its events.</p>
              <h3>Sports</h3>
              <p className="tags">{SPORTS.map((s) => <span key={s}>{s}</span>)}</p>
              <h3>Through the year</h3>
              <p className="tags">{EVENTS.map((s) => <span key={s}>{s}</span>)}</p>
              <p className="more"><Link to="/page/sports_games">Sports and games</Link><Link to="/page/events_celebrations">Events</Link><Link to="/page/events_gallery">Gallery</Link><Link to="/page/creativity">Creativity</Link></p>
            </article>
          </div>
        </section>

        <section id="achievers" className="sec right">
          <div className="wrap">
            <article className="panel wide" data-r>
              <p className="eyebrow">Board results 2025-26</p>
              <h2>Our toppers</h2>
              <Rule />
              <div className="board">
                {TOPPERS.map((g) => (
                  <section key={g.group}>
                    <h3>{g.group}</h3>
                    <ol>{g.rows.map(([n, p]) => <li key={n}><span>{n}</span><b>{p}%</b></li>)}</ol>
                  </section>
                ))}
              </div>
              <p className="more"><Link to="/page/awards_gallery">All achievers</Link><Link to="/page/news_of_month">News of the month</Link></p>
              <p className="meta">The school reports a 100% result across its batches.</p>
            </article>
          </div>
        </section>

        <section id="admissions" className="sec end">
          <div className="wrap">
            <article className="panel wide" data-r>
              <p className="eyebrow">Admissions</p>
              <h2>Join the Shiroiya family</h2>
              <Rule />
              <ol className="steps">{STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
              <p className="more"><Link to="/page/admission_process">Full admission process</Link><Link to="/page/fee_structure">Fees</Link><Link to="/page/key_admission_dates">Key dates</Link><Link to="/page/contact_us">Contact</Link></p>
              <p className="meta">The school’s website lists Nursery to Class IX as full. Call the office for the current position.</p>
              <div className="contact" id="contact">
                <div><h3>Visit</h3><p>{SCHOOL.name}<br />{SCHOOL.place}</p></div>
                <div><h3>Call</h3><ul>{SCHOOL.phones.map((p) => <li key={p.value}><a href={'tel:' + p.value.replace(/-/g, '')}>{p.value}</a><small>{p.label}</small></li>)}</ul></div>
                <div><h3>Write</h3><p><a href={'mailto:' + SCHOOL.email}>{SCHOOL.email}</a></p></div>
              </div>
              <div className="cta">
                <a className="btn primary" href={'mailto:' + SCHOOL.email + '?subject=Admission%20enquiry'}>Email the admission office</a>
              </div>
              <h3 className="docs-h">Official documents</h3>
              <ul className="docs">{OFFICIAL.map(([t, u]) => <li key={t}>{u.startsWith('/page/') ? <Link to={u}>{t}</Link> : <a href={SCHOOL.site + u} target="_blank" rel="noreferrer">{t}</a>}</li>)}</ul>
            </article>
          </div>
        </section>

        <section className="moments" aria-label="Moments from school life">
          <div className="moments-head">
            <p className="eyebrow">Moments</p>
            <h2>Life at SGM, in photographs</h2>
            <p className="more"><Link to="/page/events_gallery">Events gallery</Link><Link to="/page/aluna_gallery">Aluna festival</Link><Link to="/page/sports_gallery">Sports gallery</Link><Link to="/page/science_gallery">Science gallery</Link></p>
          </div>
          {[MOM_A, MOM_B].map((row, r) => (
            <div className={'marquee' + (r ? ' rev' : '')} key={r}>
              <div className="track">{[...row, ...row].map((src, i) => <FadeImg key={i} src={src} alt="" loading="lazy" decoding="async" />)}</div>
            </div>
          ))}
        </section>
        <section className="vhome" aria-label="Videos">
          <div className="moments-head">
            <p className="eyebrow">Videos</p>
            <h2>The school on video</h2>
            <p className="more"><Link to="/page/videos">All {vids.videos.length} videos</Link></p>
          </div>
          <div className="vwrap"><Videos list={vids.videos} step={3} more={false} /></div>
        </section>
      </main>
      <footer className="site-foot big">
        <div className="map">
          {NAV_TREE.map((g) => (
            <div key={g.label}><h3>{g.label}</h3><ul>{g.items.slice(0, 6).map(([sl, t]) => <li key={sl}><Link to={'/page/' + sl}>{t}</Link></li>)}</ul></div>
          ))}
        </div>
        <p>{SCHOOL.formal}, {SCHOOL.place}</p>
        <p>A concept redesign made by an alumnus. The official website is <a href={SCHOOL.site} target="_blank" rel="noreferrer">sgmshiroiya.org</a>.</p>
      </footer>
    </>
  )
}
