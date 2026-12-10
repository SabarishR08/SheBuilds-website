import { useEffect } from 'react'
import { SITE_NAME, SITE_URL } from '../siteConfig.js'

// Same defaults as the tags already in index.html, so a page that doesn't override them
// restores exactly what was there before.
export const DEFAULT_DESCRIPTION =
  'SheBuilds Tamil Nadu is a community for women in tech: meetups, workshops, hackathons and stories from our chapters.'
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`

// Like usePageTitle, but also keeps the meta description, canonical link and Open Graph /
// Twitter tags in sync with the page, then puts back whatever was there before once it
// unmounts. Without this every route (every blog post included) shares the homepage's
// description, canonical URL and preview image, which tells search engines every page is a
// duplicate of "/" and gives no page its own description.
// Note: this runs in the browser, so it only reaches crawlers that execute JavaScript (Google
// does). Share-card previews on platforms that fetch the static HTML without running JS, such
// as WhatsApp or iMessage, won't see it — that would need server rendering or edge middleware.
export default function usePageMeta({ title, description = DEFAULT_DESCRIPTION, image = DEFAULT_IMAGE, path = '' }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME
    const url = `${SITE_URL}${path}`

    const tags = [
      ['link[rel="canonical"]', 'href', url],
      ['meta[name="description"]', 'content', description],
      ['meta[property="og:title"]', 'content', fullTitle],
      ['meta[property="og:description"]', 'content', description],
      ['meta[property="og:url"]', 'content', url],
      ['meta[property="og:image"]', 'content', image],
      ['meta[name="twitter:title"]', 'content', fullTitle],
      ['meta[name="twitter:description"]', 'content', description],
      ['meta[name="twitter:image"]', 'content', image],
    ]

    const previousTitle = document.title
    document.title = fullTitle

    const previous = tags.map(([selector, attr, value]) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const old = el.getAttribute(attr)
      el.setAttribute(attr, value)
      return old
    })

    return () => {
      document.title = previousTitle
      tags.forEach(([selector, attr], i) => {
        if (previous[i] === null) return
        document.querySelector(selector)?.setAttribute(attr, previous[i])
      })
    }
  }, [title, description, image, path])
}
