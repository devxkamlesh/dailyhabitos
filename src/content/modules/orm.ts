import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'orm',
  title: 'ORM (Prisma and Drizzle)',
  summary: 'Schema, migrations, relations, transactions. Also the module where the N+1 follow-up usually lands.',
  track: 'data',
  badge: 'OR',
  sections: [
    section('Prisma', [
      t(
        'schema',
        'Schema',
        '`schema.prisma` declares the datasource, generator, models, fields, and relations. It is the single source of truth: the client types are generated from it, so a schema change is a compile-time event.',
      ),
      t(
        'migration',
        'Migration',
        '`prisma migrate dev` diffs the schema and writes a timestamped SQL file; `migrate deploy` applies pending files in production. `db push` skips history and belongs only in prototypes.',
        { difficulty: 'intermediate' },
      ),
      t('seed', 'Seed', 'A script that loads baseline or demo data, wired through the `prisma.seed` config so it runs after a reset. Make it idempotent with upserts.'),
      t(
        'relations',
        'Relations',
        'One-to-one, one-to-many, and many-to-many via an implicit or explicit join table. `include` and `select` shape what comes back; nested writes create related rows in one call.',
      ),
      t('crud', 'CRUD', 'findUnique, findFirst, findMany, create, update, upsert, delete, and the createMany/updateMany batch variants. Pagination is take/skip or the faster cursor form.'),
      t(
        'transaction',
        'Transaction',
        'Sequential array form for independent writes, or the interactive callback form when a later step depends on an earlier read. Keep the callback short: it holds a connection open.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Drizzle', [
      t(
        'drizzle-schema',
        'Drizzle schema',
        'Tables defined in TypeScript with `pgTable`, columns, indexes, and relations. Types are inferred straight from the definition, so there is no generation step and no runtime engine.',
      ),
      t(
        'drizzle-kit',
        'drizzle-kit migrations',
        '`drizzle-kit generate` diffs the TS schema into SQL and `migrate` applies it. The SQL is plain and reviewable, which is what you want when a deploy touches production data.',
        { difficulty: 'intermediate' },
      ),
      t(
        'prisma-vs-drizzle',
        'Prisma vs Drizzle',
        'Prisma gives a richer client, a declarative schema language, and better DX for large teams. Drizzle is a thin typed SQL builder with no engine binary, which makes it lighter in Docker and predictable in edge runtimes. Choose Drizzle when you want to see the SQL.',
        { difficulty: 'intermediate' },
      ),
      t(
        'query-builder-vs-orm',
        'Query builder vs ORM',
        'A query builder maps to SQL one-to-one and leaves modelling to you. A full ORM adds identity mapping, lazy loading, and change tracking, which is convenient until it hides an N+1 or a surprise transaction.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
