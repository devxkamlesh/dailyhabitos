import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'css',
  title: 'CSS',
  summary: 'Layout and specificity are the two areas interviewers actually test. Everything else is recall.',
  track: 'frontend',
  badge: 'CS',
  sections: [
    section('Box and flow', [
      t(
        'box-model',
        'Box Model',
        'content, padding, border, margin. `box-sizing: border-box` makes width include padding and border, which is why most resets set it globally. Margins collapse vertically between block siblings.',
      ),
      t(
        'display',
        'display',
        'block, inline, inline-block, flex, grid, none, contents. inline ignores width/height and vertical margins; inline-block accepts both but keeps whitespace sensitivity.',
      ),
      t(
        'position',
        'position',
        'static, relative, absolute, fixed, sticky. absolute positions against the nearest positioned ancestor; fixed against the viewport (unless a transform creates a containing block); sticky is relative until it hits its threshold inside its scroll container.',
        { difficulty: 'intermediate' },
      ),
      t(
        'z-index',
        'z-index',
        'Only applies to positioned or flex/grid items and only within a stacking context. transform, opacity below 1, filter, and will-change all create new stacking contexts, which is why a high z-index sometimes still loses.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Layout systems', [
      t(
        'flexbox',
        'Flexbox',
        'One-dimensional layout. flex-direction sets the main axis, justify-content distributes along it, align-items across it. `flex: 1` is shorthand for grow 1, shrink 1, basis 0%.',
        { minutes: 25 },
      ),
      t(
        'grid',
        'Grid',
        'Two-dimensional layout. grid-template-columns with fr units, repeat(), minmax(), auto-fit and auto-fill for responsive tracks, plus named areas. Use grid for page structure, flex for component internals.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'media-queries',
        'Media Queries',
        'Conditional rules on viewport and capability: width, orientation, prefers-color-scheme, prefers-reduced-motion, hover. Modern range syntax `@media (width >= 48rem)` is now widely supported.',
      ),
      t(
        'responsive-design',
        'Responsive Design',
        'Mobile-first min-width breakpoints, fluid type with clamp(), intrinsic sizing with minmax and auto-fit, and container queries when the component, not the viewport, should decide.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Cascade', [
      t(
        'specificity',
        'Specificity',
        'Counted as inline, id, class/attribute/pseudo-class, element. Higher wins; ties go to source order. `!important` jumps the cascade, and layers (@layer) plus :where() (zero specificity) are the modern ways to keep it under control.',
        { difficulty: 'intermediate' },
      ),
      t(
        'css-variables',
        'CSS Variables',
        'Custom properties (`--brand`) resolved at runtime, inherited, scoped to a selector, and readable from JavaScript. This is how theming and Tailwind v4 tokens work.',
      ),
    ]),
    section('Motion', [
      t(
        'transition',
        'transition',
        'Interpolates a property between two states over a duration. Needs a discrete start and end value; `display: none` cannot transition (use `@starting-style` and `transition-behavior: allow-discrete` in modern browsers).',
      ),
      t(
        'animation',
        'animation',
        '@keyframes plus animation-name, duration, timing-function, delay, iteration-count, direction, fill-mode. Respect `prefers-reduced-motion` for accessibility.',
      ),
      t(
        'transform',
        'transform',
        'translate, rotate, scale, skew, and their individual modern properties. Composited on the GPU, so transform and opacity are the two cheap things to animate.',
      ),
    ]),
  ],
});
