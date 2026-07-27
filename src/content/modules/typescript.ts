import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'typescript',
  title: 'TypeScript',
  summary: 'Expect one question on interface vs type and one on generics. Utility types are the easy differentiator.',
  track: 'frontend',
  badge: 'TS',
  sections: [
    section('Foundations', [
      t(
        'why-typescript',
        'Why TypeScript?',
        'Static types catch errors at build time, document intent, and drive editor autocomplete and safe refactors. It compiles to plain JavaScript and erases at runtime, so it costs nothing in the bundle.',
      ),
      t(
        'interface',
        'Interface',
        'Describes object and class shapes. Declaration merging lets you reopen and extend one, which is how libraries augment global types. Extends other interfaces cheaply.',
      ),
      t(
        'type',
        'Type',
        'A type alias for anything: objects, unions, tuples, primitives, functions, mapped and conditional types. Cannot be merged. Rule of thumb: interface for object contracts, type for everything else.',
      ),
      t(
        'enum',
        'Enum',
        'Named constant sets. Numeric enums are bidirectional and emit runtime code; `const enum` inlines; string unions (`type Status = "on" | "off"`) are usually the better choice because they erase completely.',
      ),
    ]),
    section('Type composition', [
      t(
        'generic',
        'Generic',
        'Type parameters that keep relationships between inputs and outputs: `function first<T>(a: T[]): T | undefined`. Constrain with `extends`, default with `= `, and let inference do the work at call sites.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'union',
        'Union',
        '`A | B` means one of. You can only access members common to every member until you narrow, typically with a discriminant field, typeof, in, or a type predicate.',
      ),
      t(
        'intersection',
        'Intersection',
        '`A & B` means both at once, merging members. Conflicting primitive members collapse to never, which is a common surprise.',
      ),
      t(
        'type-assertion',
        'Type Assertion',
        '`value as Type` overrides inference without any runtime check. It is a claim, not a validation, so parse untrusted input with Zod instead of asserting it.',
      ),
      t(
        'utility-types',
        'Utility Types',
        'Partial, Required, Readonly, Pick, Omit, Record, Exclude, Extract, NonNullable, ReturnType, Parameters, Awaited. Built from mapped and conditional types, so knowing those two lets you write your own.',
        { difficulty: 'intermediate' },
      ),
      t(
        'narrowing-guards',
        'Narrowing and type guards',
        'The compiler narrows via typeof, instanceof, in, truthiness, and discriminated unions. Custom guards use `x is Foo`, and `never` in a default branch gives you exhaustiveness checking for free.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
