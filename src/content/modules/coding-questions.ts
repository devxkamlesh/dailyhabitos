import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'coding-questions',
  title: 'Common Coding Questions',
  summary: 'Machine-round staples. Target writing each one correctly in under ten minutes, complexity stated.',
  track: 'practice',
  badge: 'CQ',
  sections: [
    section('Warm-ups', [
      t('reverse-string', 'Reverse String', 'Two pointers swapping inward, or `[...s].reverse().join("")`. O(n) time. Mention that surrogate pairs and combining characters break naive reversal.'),
      t('palindrome', 'Palindrome', 'Normalise case and strip non-alphanumerics, then compare from both ends with two pointers. O(n) time, O(1) extra space.'),
      t('fibonacci', 'Fibonacci', 'Iterative with two rolling variables is O(n) time and O(1) space. Naive recursion is O(2^n); memoisation makes it linear. Good excuse to explain DP.'),
      t('factorial', 'Factorial', 'Loop or recursion, O(n). Note the overflow point past 2^53 and that BigInt is the fix.'),
    ]),
    section('Arrays and maps', [
      t('two-sum', 'Two Sum', 'One pass with a hash map of value to index, checking for `target - current`. O(n) time, O(n) space. Brute force is O(n^2).'),
      t('merge-arrays', 'Merge Arrays', 'For sorted inputs, walk both with two pointers into a result array in O(n + m). Unsorted just concatenates.'),
      t('remove-duplicates', 'Remove Duplicates', 'Set for unsorted input, or two pointers in place for sorted input in O(n) with O(1) space.'),
      t('anagram', 'Anagram', 'Compare character frequency maps in O(n), or sort both strings for O(n log n). Handle unequal lengths first.'),
      t('flatten-array', 'Flatten Array', '`arr.flat(Infinity)`, or recursion, or an iterative stack version to avoid deep call stacks. O(n) in total elements.'),
    ]),
    section('Function patterns', [
      t(
        'debounce',
        'Debounce',
        'Delay invocation until the input stops for `wait` ms, clearing the pending timer on each call. Used for search-as-you-type. Be ready to add a leading-edge option and a cancel method.',
        { difficulty: 'intermediate' },
      ),
      t(
        'throttle',
        'Throttle',
        'Allow at most one call per interval, either by tracking the last timestamp or by holding a timer. Used for scroll and resize. Know how it differs from debounce out loud.',
        { difficulty: 'intermediate' },
      ),
      t(
        'deep-clone',
        'Deep Clone',
        '`structuredClone` handles cycles, Map, Set, and Date. A hand-rolled version needs a WeakMap for cycles and special cases for those types. JSON round-tripping loses undefined, functions, and Dates.',
        { difficulty: 'intermediate' },
      ),
      t(
        'promise-all',
        'Promise.all',
        'Implement it: resolve to an ordered results array once every input settles, reject immediately on the first rejection, and handle the empty-array case. Count completions rather than relying on push order.',
        { difficulty: 'intermediate' },
      ),
      t(
        'polyfills',
        'Polyfills',
        'Write map, filter, reduce, bind, call, and apply on the prototype. Tests your grasp of `this`, the callback signature, sparse arrays, and the thisArg parameter.',
        { difficulty: 'intermediate' },
      ),
      t(
        'lru-cache',
        'LRU Cache',
        'Map plus doubly linked list for O(1) get and put, or exploit JavaScript Map insertion order: delete and re-set on access, evict `map.keys().next().value` when over capacity.',
        { difficulty: 'advanced', minutes: 30 },
      ),
      t(
        'event-emitter',
        'Event Emitter',
        'on, off, once, emit over a map of event name to listener array. Copy the array before emitting so a handler that unsubscribes does not corrupt the iteration.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
