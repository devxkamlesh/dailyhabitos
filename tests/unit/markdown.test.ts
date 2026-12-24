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
