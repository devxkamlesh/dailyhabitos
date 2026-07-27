import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'html',
  title: 'HTML',
  summary: 'Cheap marks. Semantics, storage, and accessibility questions show up in almost every frontend screen.',
  track: 'frontend',
  badge: 'HT',
  sections: [
    section('Fundamentals', [
      t(
        'what-is-html',
        'What is HTML?',
        'The markup language that structures content for the browser. It describes meaning and hierarchy; CSS handles presentation and JavaScript handles behaviour.',
      ),
      t(
        'html-vs-html5',
        'HTML vs HTML5',
        'HTML5 added semantic elements (header, nav, article, section), native audio and video, canvas and SVG, form input types, Web Storage, and a forgiving parsing spec. It also dropped the SGML doctype for the plain `<!DOCTYPE html>`.',
      ),
      t(
        'semantic-tags',
        'Semantic tags',
        'Elements that carry meaning: header, nav, main, article, section, aside, footer, figure, time. They improve accessibility (landmarks for screen readers) and give crawlers structure that a wall of divs does not.',
      ),
      t(
        'meta-tags',
        'Meta tags',
        'Document metadata in head: charset, viewport, description, robots, canonical link, plus Open Graph and Twitter cards for social previews. Viewport is the one that breaks mobile layout when missing.',
      ),
      t('iframe', 'iframe', 'Embeds another document. Sandbox it with the `sandbox` attribute, restrict features with `allow`, and remember X-Frame-Options / frame-ancestors control whether your own site can be framed (clickjacking).'),
    ]),
    section('Forms and input', [
      t(
        'forms',
        'Forms',
        'The form element plus action, method, and named controls. Labels tie to inputs via `for`/`id`, `name` decides the submitted key, and native validation runs before submit unless you set `noValidate`.',
      ),
      t(
        'input-types',
        'Input types',
        'text, email, password, number, tel, url, date, time, range, color, file, checkbox, radio, hidden, search. Correct types give free validation and the right mobile keyboard.',
      ),
      t(
        'accessibility',
        'Accessibility',
        'Semantic elements first, ARIA only to fill gaps. Every control needs an accessible name, focus must be visible and ordered, images need alt text, and contrast must meet WCAG AA (4.5:1 for body text).',
        { difficulty: 'intermediate', minutes: 25 },
      ),
    ]),
    section('Browser storage', [
      t(
        'local-storage',
        'Local Storage',
        'Synchronous key-value strings, about 5 to 10 MB, same-origin, persists until cleared. Never store tokens or secrets in it; any XSS can read it.',
      ),
      t(
        'session-storage',
        'Session Storage',
        'Same API as localStorage but scoped to a single tab and cleared when that tab closes. Useful for wizard or draft state.',
      ),
      t(
        'cookies',
        'Cookies',
        'Small key-value pairs sent with every matching request. Flags matter: HttpOnly blocks JS access, Secure forces HTTPS, SameSite mitigates CSRF, and Max-Age or Expires controls lifetime. This is where session tokens belong.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Media and SEO', [
      t(
        'audio-video',
        'Audio and video',
        'Native players with controls, preload, poster, and multiple `<source>` elements for format fallback. Add captions with `<track kind="captions">`; autoplay only works muted.',
      ),
      t(
        'seo-basics',
        'SEO basics',
        'One h1 per page, descriptive title and meta description, semantic headings in order, alt text, canonical URLs, clean internal linking, sitemap and robots.txt, plus JSON-LD structured data for rich results.',
        { minutes: 20 },
      ),
    ]),
  ],
});
