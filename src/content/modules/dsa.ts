import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'dsa',
  title: 'DSA',
  summary: 'Enough to survive a screening round. State the complexity of every solution before you are asked.',
  track: 'cs',
  badge: 'DS',
  sections: [
    section('Linear structures', [
      t('arrays', 'Arrays', 'Contiguous, O(1) index access, O(n) insert or delete in the middle. Most interview array problems are hash map, two pointer, or sliding window in disguise.'),
      t('strings', 'Strings', 'Immutable in JavaScript, so repeated concatenation is O(n^2); build with an array and join. Common tools: char frequency maps, two pointers, and sorting for anagrams.'),
      t('linked-list', 'Linked List', 'Nodes with next pointers. O(1) insert or delete given the node, O(n) search. Practise reversal, cycle detection with fast and slow pointers, and merging two sorted lists.', { difficulty: 'intermediate' }),
      t('stack', 'Stack', 'LIFO with O(1) push and pop. Behind bracket matching, undo, expression evaluation, monotonic stack problems, and the call stack itself.'),
      t('queue', 'Queue', 'FIFO. Array shift is O(n), so use two stacks, a ring buffer, or a deque. Powers BFS and rate limiters.'),
    ]),
    section('Non-linear', [
      t(
        'tree',
        'Tree',
        'Hierarchical nodes with one root. BST search is O(log n) when balanced, O(n) when it degenerates. Know inorder, preorder, postorder, and level-order traversal, plus depth and diameter.',
        { difficulty: 'intermediate' },
      ),
      t(
        'graph',
        'Graph',
        'Nodes and edges, stored as an adjacency list. BFS finds the shortest path in an unweighted graph, DFS explores and detects cycles, and topological sort orders dependencies. Always track visited nodes.',
        { difficulty: 'intermediate', minutes: 30 },
      ),
      t('hash-map', 'Hash Map', 'Average O(1) insert and lookup by key, unordered. The default answer to "can you do better than O(n^2)?"'),
    ]),
    section('Techniques', [
      t('recursion', 'Recursion', 'A function calling itself toward a base case. Watch stack depth, and remember every recursion has an iterative equivalent. Draw the call tree before coding.'),
      t(
        'dynamic-programming',
        'Dynamic Programming',
        'Optimal substructure plus overlapping subproblems. Write the recurrence first, then memoise top-down or tabulate bottom-up. Climbing stairs, coin change, LCS, and 0/1 knapsack cover most of it.',
        { difficulty: 'advanced', minutes: 35 },
      ),
      t('binary-search', 'Binary Search', 'O(log n) on sorted data. Use `lo + (hi - lo) / 2`, be deliberate about inclusive versus exclusive bounds, and recognise the "search the answer space" variant.', { difficulty: 'intermediate' }),
      t('sliding-window', 'Sliding Window', 'Grow the right edge, shrink the left while the constraint breaks. Turns O(n^2) substring and subarray scans into O(n).', { difficulty: 'intermediate' }),
      t('two-pointer', 'Two Pointer', 'Two indices moving under a rule, usually on sorted input or from both ends. Pair sums, dedupe in place, palindrome checks, and container problems.'),
      t('complexity', 'Time and space complexity', 'Big O describes growth, ignoring constants. Know the ladder: O(1), O(log n), O(n), O(n log n), O(n^2), O(2^n). State both time and space for every answer you give.'),
    ]),
  ],
});
