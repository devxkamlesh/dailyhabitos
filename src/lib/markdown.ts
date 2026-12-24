export interface Heading { id: string; label: string }

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const inline = (text: string) =>
  text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')

/**
 * The small part of Markdown that blog posts use. Posts are written by admins only, so HTML in them is kept.
 * Second-level headings get an id, and are returned so the page can list them.
 */
export function renderMarkdown(markdown: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = []
  const used = new Map<string, number>()
  const out: string[] = []
  // Code is taken out first, so nothing inside it is read as Markdown.
  const code: string[] = []
  const source = markdown.replace(/\r\n/g, '\n').replace(/```\w*\n([\s\S]*?)```/g, (_, body: string) => {
    code.push(`<pre><code>${body.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></pre>`)
    return `\n\n\u0000${code.length - 1}\n\n`
  })

  let paragraph: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  const flush = () => {
    if (paragraph.length) out.push(`<p>${inline(paragraph.join('<br>'))}</p>`)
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
      const base = slugify(heading[2]) || 'section'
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
    } else if (/^\s*<(?!(a|strong|em|code|br|span)\b)/i.test(line)) {
      flush()
      out.push(line)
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
