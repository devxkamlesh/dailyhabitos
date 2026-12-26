export interface Heading { id: string; label: string }

/** The part of an address made from a title. */
export const slugOf = (text: string) =>
  text.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** HTML that may be written in a post, and only like this: without attributes. */
const TAGS = 'br|b|strong|i|em|u|s|sub|sup|kbd|small|mark|p|ul|ol|li|table|thead|tbody|tr|th|td|figure|figcaption|details|summary'
const escape = (text: string) => text.replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** Everything is made harmless first, and then the plain tags are put back. */
const safe = (text: string) => escape(text).replace(new RegExp(`&lt;(/?(?:${TAGS}))\\s*/?&gt;`, 'gi'), '<$1>')

/** Websites, email, and places on this website. Anything else, such as "javascript:", becomes a link to nowhere. */
const address = (url: string) => (/^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(url) ? url : '#')

function inline(text: string): string {
  // Set aside, so that a star or an underscore in an address or in code stays what it is.
  const kept: string[] = []
  const keep = (html: string) => `\u0001${kept.push(html) - 1}\u0001`
  return safe(text)
    .replace(/`([^`]+)`/g, (_, code: string) => keep(`<code>${code}</code>`))
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt: string, url: string) => keep(`<img src="${address(url)}" alt="${alt}" loading="lazy">`))
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => `${keep(`<a href="${address(url)}">`)}${label}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\u0001(\d+)\u0001/g, (_, n: string) => kept[Number(n)])
}

/**
 * The small part of Markdown that blog posts use. Nothing in a post can run as a script, so an editor cannot do
 * anything in the name of whoever reads it. Second-level headings get an id, and are returned so the page can list them.
 */
export function renderMarkdown(markdown: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = []
  const used = new Map<string, number>()
  const out: string[] = []
  // Code is taken out first, so nothing inside it is read as Markdown.
  const code: string[] = []
  const source = markdown.replace(/[\u0000\u0001]/g, '').replace(/\r\n/g, '\n').replace(/```\w*\n([\s\S]*?)```/g, (_, body: string) => {
    code.push(`<pre><code>${body.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></pre>`)
    return `\n\n\u0000${code.length - 1}\n\n`
  })

  let paragraph: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  const flush = () => {
    if (paragraph.length) out.push(`<p>${paragraph.map(inline).join('<br>')}</p>`)
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`)
    paragraph = []
    list = null
  }

  for (const line of source.split('\n')) {
    const heading = line.match(/^(#{1,3}) (.+)$/)
    const item = line.match(/^(?:([-*])|\d+\.) (.+)$/)
    if (heading) {
      flush()
      // The page already has its h1, so "#" and "##" both become h2.
      if (heading[1].length === 3) {
        out.push(`<h3>${inline(heading[2])}</h3>`)
        continue
      }
      const base = slugOf(heading[2]) || 'section'
      const seen = used.get(base) ?? 0
      used.set(base, seen + 1)
      const id = seen ? `${base}-${seen + 1}` : base
      headings.push({ id, label: heading[2].replace(/[*`]/g, '') })
      out.push(`<h2 id="${id}">${inline(heading[2])}</h2>`)
    } else if (item) {
      const tag = item[1] ? 'ul' : 'ol'
      if (paragraph.length || (list && list.tag !== tag)) flush()
      list ??= { tag, items: [] }
      list.items.push(item[2])
    } else if (line.startsWith('\u0000')) {
      flush()
      out.push(code[Number(line.slice(1))])
    } else if (/^---+$/.test(line)) {
      flush()
      out.push('<hr>')
    } else if (line.startsWith('> ')) {
      flush()
      out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`)
    } else if (new RegExp(`^\\s*</?(p|ul|ol|li|table|thead|tbody|tr|th|td|figure|figcaption|details|summary)>`, 'i').test(line)) {
      // A block of HTML is not put inside a paragraph.
      flush()
      out.push(inline(line))
    } else if (!line.trim()) {
      flush()
    } else {
      if (list) flush()
      paragraph.push(line)
    }
  }
  flush()
  return { html: out.join('\n'), headings }
}
