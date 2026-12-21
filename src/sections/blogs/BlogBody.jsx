import { Fragment, useEffect, useRef, useState } from 'react'
import { isSafeUrl } from './blogSchema.js'

// Link rules for anything a contributor wrote: safe protocols only, new tab, no SEO credit
export function ExternalLink({ href, children, className }) {
  if (!isSafeUrl(href)) return children
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className={className}>
      {children}
      <span className="blogs__sr-only"> (opens in a new tab)</span>
    </a>
  )
}

// `code`, **bold**, *italic* and [text](url) -> React nodes. Never builds HTML strings, so raw HTML stays plain text.
// Inline code comes first so formatting characters inside backticks stay literal.
const INLINE_RE = /`([^`\n]+)`|\*\*(.+?)\*\*|\*(?!\s)([^*]+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g

function renderInline(text, keyPrefix = 'i') {
  const nodes = []
  let last = 0
  let n = 0
  for (const m of text.matchAll(INLINE_RE)) {
    if (m.index > last) nodes.push(text.slice(last, m.index))
    const key = `${keyPrefix}-${n++}`
    if (m[1] !== undefined) {
      nodes.push(
        <code key={key} className="blog-body__code">
          {m[1]}
        </code>,
      )
    } else if (m[2] !== undefined) {
      nodes.push(<strong key={key}>{renderInline(m[2], key)}</strong>)
    } else if (m[3] !== undefined) {
      nodes.push(<em key={key}>{renderInline(m[3], key)}</em>)
    } else {
      nodes.push(
        <Fragment key={key}>
          <ExternalLink href={m[5]} className="blog-body__link">
            {m[4]}
          </ExternalLink>
        </Fragment>,
      )
    }
    last = m.index + m[0].length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  async function handleCopy() {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API unavailable (blocked permissions or non-HTTPS context)
    }
  }

  return (
    <div className="blog-body__codeblock">
      <div className="blog-body__codebar">
        <span className="blog-body__codelang">{lang || 'code'}</span>
        <button
          type="button"
          className="blog-body__copy"
          onClick={handleCopy}
          aria-label={copied ? 'Code copied' : `Copy ${lang ? `${lang} ` : ''}code`}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
        <span className="blogs__sr-only" aria-live="polite">
          {copied ? 'Code copied to clipboard' : ''}
        </span>
      </div>
      <pre className="blog-body__pre" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  )
}

export default function BlogBody({ blocks, images = {} }) {
  return (
    <div className="blog-body">
      {blocks.map((block, i) => {
        if (block.type === 'h2') return <h2 key={i}>{renderInline(block.text, `b${i}`)}</h2>
        if (block.type === 'h3') return <h3 key={i}>{renderInline(block.text, `b${i}`)}</h3>
        if (block.type === 'code') return <CodeBlock key={i} lang={block.lang} code={block.code} />
        if (block.type === 'img') {
          const entry = images[block.src]
          const src = typeof entry === 'string' ? entry : entry?.url
          if (!src) return null
          return (
            <figure key={i} className="blog-body__figure">
              <img
                src={src}
                alt={block.alt}
                width={entry?.width}
                height={entry?.height}
                loading="lazy"
                decoding="async"
                className="blog-body__image"
              />
            </figure>
          )
        }
        if (block.type === 'ul') {
          return (
            <ul key={i}>
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item, `b${i}-${j}`)}</li>
              ))}
            </ul>
          )
        }
        return <p key={i}>{renderInline(block.text, `b${i}`)}</p>
      })}
    </div>
  )
}
