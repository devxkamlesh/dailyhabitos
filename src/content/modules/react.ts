import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'react',
  title: 'React',
  summary: 'Hooks, re-render behaviour, and memoisation. Be ready to explain why a component rendered twice.',
  track: 'frontend',
  badge: 'RE',
  sections: [
    section('Basics', [
      t(
        'virtual-dom',
        'Virtual DOM',
        'An in-memory tree of elements. React diffs the new tree against the previous one and applies the minimum set of real DOM mutations. The win is a predictable declarative model, not raw speed.',
      ),
      t(
        'jsx',
        'JSX',
        'Syntax sugar compiled to `jsx()` calls. Expressions go in braces, attributes are camelCase, `className` replaces class, and a component must return a single root (use a Fragment).',
      ),
      t(
        'components',
        'Components',
        'Functions that take props and return elements. They must be pure during render: no mutation of props, no side effects, no direct DOM writes. Effects and event handlers are where side effects belong.',
      ),
      t(
        'props',
        'Props',
        'Read-only inputs passed from parent to child, including children and render props. Callback props are how a child talks back up.',
      ),
      t(
        'state',
        'State',
        'Data a component owns across renders. Setting it schedules a re-render, updates are batched, and calls are asynchronous, so use the updater form `setN(n => n + 1)` when the next value depends on the previous one.',
      ),
      t(
        'hooks-rules',
        'Hooks and their rules',
        'Functions starting with `use` that hook into React state and lifecycle. Call them at the top level of a component or another hook, never inside conditions or loops, because React matches them by call order.',
      ),
    ]),
    section('Core hooks', [
      t('use-state', 'useState', 'Returns the current value and a setter. Pass a function for lazy initialisation of expensive defaults; the setter identity is stable across renders.'),
      t(
        'use-effect',
        'useEffect',
        'Runs after commit to synchronise with something outside React: subscriptions, timers, imperative DOM. Return a cleanup function, list every reactive value in the dependency array, and remember Strict Mode runs it twice in development on purpose.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t('use-memo', 'useMemo', 'Caches a computed value between renders while its dependencies are unchanged. Use it for genuinely expensive work or to stabilise an object identity, not reflexively.'),
      t('use-callback', 'useCallback', 'Caches a function identity between renders. Only useful when the function is a dependency of an effect or a prop to a memoised child.'),
      t('use-ref', 'useRef', 'A mutable box whose `.current` survives renders without triggering one. Used for DOM nodes, timer ids, previous values, and any instance-like data.'),
      t('use-context', 'useContext', 'Reads the nearest provider value. Every consumer re-renders when that value changes, so split contexts or memoise the value to avoid waking the whole tree.'),
      t('use-reducer', 'useReducer', 'State via a reducer function, better than several useStates when transitions are related or complex. The dispatch identity is stable, which keeps children from re-rendering.', { difficulty: 'intermediate' }),
    ]),
    section('Advanced', [
      t('react-memo', 'React.memo', 'Skips re-rendering a component when its props are shallowly equal. Useless if you pass a fresh object or inline function every render, which is the usual reason it appears not to work.', { difficulty: 'intermediate' }),
      t('lazy-loading', 'Lazy Loading', '`React.lazy(() => import("./X"))` code-splits a component so its bundle loads on first render. Must be rendered inside a Suspense boundary.'),
      t('suspense', 'Suspense', 'Declarative loading boundary: shows a fallback while a child is suspended by lazy loading or data fetching, and streams in the real content when ready.'),
      t('error-boundary', 'Error Boundary', 'A class component with getDerivedStateFromError and componentDidCatch that renders fallback UI instead of a crashed subtree. Does not catch errors in event handlers or async code.', { difficulty: 'intermediate' }),
      t('controlled-components', 'Controlled Components', 'Form value lives in React state and flows down through `value` with an onChange handler. Predictable, validatable, and required for derived or formatted inputs.'),
      t('uncontrolled-components', 'Uncontrolled Components', 'The DOM keeps the value; you read it with a ref or FormData on submit. Less code, fewer renders, harder to validate live.'),
    ]),
    section('Performance', [
      t(
        're-rendering',
        'Re-rendering',
        'A component re-renders when its state changes, its parent re-renders, or a context it consumes changes. Props changing is not itself a trigger; the parent rendering is. Measure with the Profiler before optimising.',
        { difficulty: 'intermediate' },
      ),
      t(
        'key-prop',
        'Key Prop',
        'Identity for list items so React can match elements across renders. Must be stable and unique among siblings; array index breaks state and animations when the list reorders. Changing a key remounts a component.',
      ),
      t('memoization', 'Memoization', 'memo, useMemo, and useCallback trade memory for skipped work. Fix the root cause first: lift state down, split components, and stabilise identities.', { difficulty: 'intermediate' }),
    ]),
    section('Routing and state', [
      t('react-router', 'React Router', 'Client-side routing with nested routes, loaders and actions, dynamic segments, and hooks like useParams, useNavigate, and useSearchParams.'),
      t('context-api', 'Context API', 'Built-in dependency injection for values that rarely change: theme, locale, current user. Not a substitute for a state manager on hot-updating data.'),
      t('redux', 'Redux', 'Single store, actions, reducers, and selectors. Redux Toolkit is the modern form: createSlice, configureStore, and RTK Query for server data. Good for large apps with complex shared state and time-travel debugging.', { difficulty: 'intermediate' }),
      t('zustand', 'Zustand', 'Minimal hook-based store outside the React tree. Subscribe with a selector so only components reading that slice re-render. Much less boilerplate than Redux.'),
      t('server-state', 'Server state vs client state', 'Cached remote data needs fetching, caching, revalidation, and deduplication, which is what TanStack Query or SWR provide. Client state is UI state. Conflating the two is the classic architecture mistake.', { difficulty: 'intermediate' }),
    ]),
  ],
});
