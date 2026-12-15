// An image that fades in once it has loaded, so photos never pop in abruptly.
export default function FadeImg({ className = '', ...p }) {
  const ref = (el) => { if (el && el.complete && el.naturalWidth) el.classList.add('on') }
  return <img ref={ref} className={('fx ' + className).trim()} onLoad={(e) => e.currentTarget.classList.add('on')} onError={(e) => e.currentTarget.classList.add('on')} {...p} />
}
