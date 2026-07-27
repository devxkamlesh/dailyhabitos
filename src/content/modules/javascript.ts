import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'javascript',
  title: 'JavaScript',
  summary: 'The module that decides the interview. Closures, the event loop, and array methods come up almost every time.',
  track: 'frontend',
  badge: 'JS',
  sections: [
    section('Basics', [
      t(
        'var-let-const',
        'var vs let vs const',
        'var is function-scoped and hoisted as undefined; let and const are block-scoped and sit in the temporal dead zone until initialised. const blocks reassignment, not mutation, so a const object can still have its properties changed.',
      ),
      t(
        'hoisting',
        'Hoisting',
        'Declarations are registered before execution. Function declarations are fully hoisted, var is hoisted and initialised to undefined, let/const are hoisted but uninitialised so accessing them throws a ReferenceError.',
      ),
      t(
        'scope',
        'Scope',
        'Global, function, block, and module scope. Inner scopes read outer ones through the scope chain, never the other way round. Resolution is lexical: decided by where the code is written.',
      ),
      t(
        'data-types',
        'Data Types',
        'Seven primitives (string, number, boolean, null, undefined, symbol, bigint) plus object. `typeof null` returns "object", a historical bug kept for compatibility.',
      ),
      t(
        'primitive-vs-reference',
        'Primitive vs Reference',
        'Primitives are copied by value; objects, arrays, and functions are copied by reference, so two variables can point at the same heap object. This is the root of most accidental-mutation bugs.',
      ),
      t(
        'type-coercion',
        'Type Coercion',
        'Implicit conversion during loose comparison and arithmetic. `==` coerces, `===` does not. `[] + {}` gives "[object Object]" and `[] == false` is true, which is exactly why `===` is the default.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Functions', [
      t(
        'functions',
        'Functions',
        'First-class values: assignable, passable, returnable. Declarations are hoisted, expressions are not. Parameters are copied in; arguments beyond the signature land in `arguments` (or a rest parameter).',
      ),
      t(
        'arrow-functions',
        'Arrow Functions',
        'Shorter syntax with no own `this`, `arguments`, `super`, or `prototype`. `this` comes from the enclosing lexical scope, so they cannot be used as constructors or as object methods that need dynamic `this`.',
      ),
      t(
        'callback',
        'Callback',
        'A function passed to another function to be invoked later. Sequential callbacks nest into callback hell, which is what promises and async/await flatten.',
      ),
      t(
        'higher-order-functions',
        'Higher Order Functions',
        'Functions that take or return functions. map, filter, reduce, setTimeout, and every custom decorator are examples; they are what makes composition and currying possible.',
      ),
      t(
        'closure',
        'Closure',
        'A function bundled with the lexical environment it was created in, so it keeps reading those variables after the outer function returns. Powers private state, memoisation, once(), and every module pattern.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'lexical-scope',
        'Lexical Scope',
        'Scope determined by the physical position of code at author time, not by the call site. Closures are the observable consequence of it.',
      ),
      t(
        'this-keyword',
        'this keyword',
        'Decided by call site: plain call gives undefined in strict mode, method call gives the receiver, `new` gives the fresh instance, call/apply/bind give the explicit value, and arrow functions inherit lexically.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Objects', [
      t(
        'object-methods',
        'Object methods',
        'Object.keys, values, entries, assign, freeze, create, getOwnPropertyNames, fromEntries, and hasOwn. `structuredClone` is the built-in deep copy now.',
      ),
      t(
        'destructuring',
        'Destructuring',
        'Pulls values out by shape, with renaming, defaults, and nesting: `const { a: x = 1, b: { c } } = obj`. Works on arrays by position and in function parameters.',
      ),
      t(
        'spread',
        'Spread',
        'Expands an iterable or object into a new one: `[...arr]`, `{...obj}`. It is a shallow copy, so nested objects stay shared.',
      ),
      t(
        'rest',
        'Rest',
        'Collects the remainder into an array or object: `function f(a, ...rest)` and `const { a, ...others } = obj`. Same three dots as spread, opposite direction.',
      ),
      t(
        'optional-chaining',
        'Optional Chaining',
        '`?.` short-circuits to undefined when the left side is null or undefined, including for calls (`fn?.()`) and indexes (`a?.[0]`). Pairs with `??` for defaults that do not swallow 0 or "".',
      ),
      t(
        'prototype-inheritance',
        'Prototypes and inheritance',
        'Every object has an internal prototype link; property lookup walks that chain until it hits null. `class` is syntax over the same mechanism, and `Object.create` sets the link directly.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Arrays', [
      t('map', 'map()', 'Returns a new array of the same length with each element transformed. Does not mutate; always use the return value.'),
      t('filter', 'filter()', 'Returns a new array of elements where the predicate is truthy. Length can shrink to zero.'),
      t(
        'reduce',
        'reduce()',
        'Folds an array into a single value with an accumulator: `arr.reduce((acc, cur) => acc + cur, 0)`. Always pass an initial value; without one an empty array throws.',
        { difficulty: 'intermediate' },
      ),
      t('foreach', 'forEach()', 'Runs a function per element and returns undefined. Cannot be broken out of early and ignores async callbacks, so use for...of when either matters.'),
      t('find', 'find()', 'Returns the first matching element, or undefined. `findIndex` returns the index, `findLast` and `findLastIndex` walk backwards.'),
      t('some', 'some()', 'True if at least one element passes the predicate. Short-circuits on the first hit.'),
      t('every', 'every()', 'True if every element passes. Short-circuits on the first failure and returns true for an empty array.'),
    ]),
    section('Async JavaScript', [
      t(
        'promise',
        'Promise',
        'An object representing a future value in one of three states: pending, fulfilled, rejected. Combinators: all (fails fast), allSettled (never rejects), race (first to settle), any (first to fulfil).',
        { minutes: 25 },
      ),
      t(
        'async-await',
        'async await',
        'Syntax over promises. An async function always returns a promise, `await` pauses that function until settlement, and errors surface through try/catch. Sequential awaits in a loop serialise work that Promise.all could parallelise.',
      ),
      t(
        'fetch',
        'fetch',
        'Promise-based HTTP. It only rejects on network failure, so you must check `res.ok` yourself. Supports AbortController for cancellation, streaming bodies, and credentials/CORS modes.',
      ),
      t(
        'event-loop',
        'Event Loop',
        'Single call stack. When the stack empties, the loop drains the entire microtask queue, then takes one macrotask, then repeats, with rendering in between. This is why a long synchronous task freezes the UI.',
        { difficulty: 'intermediate', minutes: 30 },
      ),
      t(
        'microtask-queue',
        'Microtask Queue',
        'Promise callbacks, queueMicrotask, and MutationObserver. Drained completely after the current task and before any macrotask, so a promise chain always beats a setTimeout(0).',
        { difficulty: 'intermediate' },
      ),
      t(
        'macrotask-queue',
        'Macrotask Queue',
        'setTimeout, setInterval, I/O, and UI events. One macrotask runs per loop turn, and its microtasks flush before the next one starts.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('DOM', [
      t('query-selector', 'Query Selector', '`querySelector` returns the first match, `querySelectorAll` returns a static NodeList. getElementsBy* return live collections that update as the DOM changes.'),
      t('create-element', 'createElement', 'Creates a detached node; it renders only once appended with append, appendChild, or insertBefore. Prefer textContent over innerHTML to avoid injecting markup.'),
      t('remove-child', 'removeChild', '`parent.removeChild(node)` returns the removed node; `node.remove()` is the modern one-liner. Detached nodes stay in memory while a reference exists.'),
      t('event-bubbling', 'Event Bubbling', 'After hitting the target, the event travels up through ancestors. `stopPropagation` halts it; `preventDefault` only cancels the default action.'),
      t('event-capturing', 'Event Capturing', 'The first phase, travelling from window down to the target. Opt in with `addEventListener(type, fn, { capture: true })`.'),
      t(
        'event-delegation',
        'Event Delegation',
        'One listener on a stable ancestor handles events from many children via `event.target.closest(...)`. Cheaper than N listeners and works for nodes added later.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('ES6+', [
      t('modules', 'Modules', 'ESM `import`/`export`, static and hoisted, with live bindings and top-level await. CommonJS `require` is dynamic and synchronous; the two interop awkwardly, which is most Node config pain.'),
      t('classes', 'Classes', 'Prototype sugar with constructor, extends, super, static members, getters/setters, and `#private` fields. Method bodies are always strict mode and are not hoisted.'),
      t('template-literals', 'Template Literals', 'Backtick strings with `${}` interpolation and multiline support. Tagged templates let a function receive the raw parts, which is how styled-components and SQL builders work.'),
      t('generators-iterators', 'Generators and iterators', '`function*` with `yield` produces a lazy, pausable sequence; anything with `Symbol.iterator` works in for...of and spread. Useful for pagination and infinite sequences.', { difficulty: 'advanced' }),
    ]),
  ],
});
