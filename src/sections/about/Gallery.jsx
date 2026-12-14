import { useState } from 'react'
import './Gallery.css'

// Match the original filenames so adding or reordering photos keeps descriptions with them.
const ALTS = {
  '01.webp': 'Attendees pose on stage in front of the Code & Connect 3.0 banner.',
  '02.webp': 'Community members gather for a group photo under lanterns and gold drapes.',
  '03.webp': 'Teams face the panel on stage at the SheBuilds Chennai × CCCL Hack.',
  '06.webp': 'Four attendees kneel in front of the meetup group beneath hanging lights.',
  '07.webp': 'Teams work together on laptops at tables across a red-carpeted hall.',
  '08.webp': 'A crowd fills the front of the auditorium for a photo taken from the stage.',
  '11.webp': 'Two speakers lead a discussion with a small group in an office.',
}

// Every image in src/assets/gallery/, sorted by file name, at most 10. The photos there are
// WebP made by scripts/optimize-gallery.mjs (longest side 1200px); run it after adding a JPG or
// PNG. Upper-case extensions are listed because the glob is case-sensitive. HEIC is left out
// on purpose: most browsers can't display it.
const modules = import.meta.glob(
  '/src/assets/gallery/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true, import: 'default' },
)
const IMAGES = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .slice(0, 10)
  .map(([path, src]) => ({ src, alt: ALTS[path.split('/').pop()] ?? '' }))

// The list is rendered twice so the track can loop from 0 to -50% without a jump.
// The second copy is hidden from screen readers and has empty alt text.
function Cards({ duplicate = false }) {
  return (
    <ul className="gallery__list" aria-hidden={duplicate ? 'true' : undefined}>
      {IMAGES.map(({ src, alt }) => (
        <li key={src} className="gallery__card">
          <img
            className="gallery__img"
            src={src}
            alt={duplicate ? '' : alt}
            width="400"
            height="300"
            loading="lazy"
            decoding="async"
          />
        </li>
      ))}
    </ul>
  )
}

export default function Gallery() {
  const [paused, setPaused] = useState(false)
  if (IMAGES.length === 0) return null

  return (
    <section
      className="gallery"
      aria-label="Photo gallery"
      style={{ '--gallery-count': IMAGES.length }}
    >
      <div className="gallery__head flex items-center justify-between gap-3">
        <h3 className="about__heading">Community moments</h3>
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border-2 border-ink
            bg-accent-alt font-bold text-ink shadow-brutal-sm sm:min-w-32 sm:px-4
            active:translate-x-0.5 active:translate-y-0.5 active:shadow-none
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:hidden"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d={paused ? 'M3 1v14l12-7z' : 'M3 2h4v12H3zM9 2h4v12H9z'} />
          </svg>
          <span className="max-sm:sr-only">{paused ? 'Resume' : 'Pause'}</span>
          <span className="sr-only">gallery</span>
        </button>
      </div>

      <div className="gallery__viewport">
        <div className="gallery__track" data-paused={paused}>
          <Cards />
          <Cards duplicate />
        </div>
      </div>
    </section>
  )
}
