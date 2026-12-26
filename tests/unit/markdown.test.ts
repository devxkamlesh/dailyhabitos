import { describe, expect, it } from '@jest/globals'
import { renderMarkdown } from '@/lib/markdown'

describe('blog markdown', () => {
  it('gives headings an id and lists them', () => {
    const { html, headings } = renderMarkdown('## Start small\n\nText\n\n## Start small')
    expect(headings.map((h) => h.id)).toEqual(['start-small', 'start-small-2'])
    expect(html).toContain('<h2 id="start-small">Start small</h2>')
  })

  it('keeps numbered and bulleted lists apart', () => {
    expect(renderMarkdown('- a\n- b\n\n1. c\n2. **d**').html).toBe(
      '<ul><li>a</li><li>b</li></ul>\n<ol><li>c</li><li><strong>d</strong></li></ol>'
    )
  })

  it('leaves code alone', () => {
    expect(renderMarkdown('```js\n## not a heading <b>\n```').html).toBe('<pre><code>## not a heading &lt;b>\n</code></pre>')
  })

  it('renders links inside a paragraph', () => {
    expect(renderMarkdown('See [help](/help).').html).toBe('<p>See <a href="/help">help</a>.</p>')
  })
})

describe('blog markdown from somebody with bad plans', () => {
  it('keeps plain tags and makes everything else text', () => {
    expect(renderMarkdown('H<sub>2</sub>O<br>and <u>more</u>').html).toBe('<p>H<sub>2</sub>O<br>and <u>more</u></p>')
    for (const bad of [
      '<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<b onclick="alert(1)">x</b>', '<a href="javascript:alert(1)">x</a>',
      '<svg/onload=alert(1)>', '## <script>alert(1)</script>', '- <iframe src="https://example.com">', '> <style>*{}</style>', '<p onmouseover=alert(1)>',
    ]) expect(renderMarkdown(bad).html).not.toMatch(/<(script|img|svg|iframe|style|a|b |p )/)
  })

  it('links only to places, not to scripts', () => {
    for (const bad of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', '//example.com', 'vbscript:x']) {
      expect(renderMarkdown(`[x](${bad})`).html).toMatch(/^<p><a href="#">x<\/a>\)?<\/p>$/)
    }
    expect(renderMarkdown('[x](https://example.com/"onclick="alert(1))').html).not.toContain('"onclick')
    expect(renderMarkdown('![a" onerror="x](https://example.com/a.png)').html).not.toContain('" onerror')
    expect(renderMarkdown('[a_b*c](https://example.com/a*b*c)').html).toBe('<p><a href="https://example.com/a*b*c">a_b*c</a></p>')
  })
})
