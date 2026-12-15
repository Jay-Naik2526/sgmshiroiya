import { useState } from 'react'
import vtitles from './videoTitles.json'
import FadeImg from './FadeImg'

const idOf = (u) => u.split('/embed/')[1].split('?')[0]

// Click-to-play YouTube cards. The player only loads when a card is clicked.
export default function Videos({ list, step = 9, more = true }) {
  const [on, setOn] = useState(null), [n, setN] = useState(step)
  if (!list?.length) return null
  return (
    <>
      <div className="vgrid">
        {list.slice(0, n).map((u) => {
          const id = idOf(u), title = vtitles[id] || 'School video'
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
      {more && n < list.length && <p className="more-wrap"><button className="more-btn" onClick={() => setN(n + step)}>Show more videos <span>{list.length - n} left</span></button></p>}
    </>
  )
}
