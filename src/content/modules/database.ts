import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'database',
  title: 'Database',
  summary: 'One relational question and one document question, then a follow-up on indexes. Know why you picked each.',
  track: 'data',
  badge: 'DB',
  sections: [
    section('MongoDB', [
      t('collection', 'Collection', 'A group of documents, loosely equivalent to a table but without an enforced shape. Schema validation rules can be attached if you want one.'),
      t('document', 'Document', 'A BSON record with an `_id`, up to 16 MB, supporting nested objects and arrays. The unit of atomicity for a single-document write.'),
      t(
        'aggregation',
        'Aggregation',
        'A pipeline of stages: $match, $group, $project, $sort, $lookup, $unwind, $facet. Put $match and $sort first so indexes apply before the data set grows.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'indexing',
        'Indexing',
        'Single-field, compound, text, and TTL indexes. Compound indexes follow the prefix rule, so order matters. Verify with `explain()` that a query is not doing a collection scan.',
        { difficulty: 'intermediate' },
      ),
      t('schema', 'Schema', 'Mongo is schema-flexible, not schema-free. Mongoose (or a validator) defines the contract in application code; without one, drift is inevitable.'),
      t(
        'embedding',
        'Embedding',
        'Nest related data inside the parent document. Best when it is read together, bounded in size, and owned by that parent. One read, no join.',
      ),
      t(
        'referencing',
        'Referencing',
        'Store an ObjectId and resolve it with $lookup or a second query. Best for many-to-many, unbounded growth, or data shared across parents.',
      ),
    ]),
    section('PostgreSQL', [
      t('primary-key', 'Primary Key', 'A unique, non-null row identifier backed by an index. Prefer a generated identity column or UUIDv7; UUIDv4 randomness hurts index locality on large tables.'),
      t('foreign-key', 'Foreign Key', 'A constraint that a column matches a key in another table, enforcing referential integrity with ON DELETE CASCADE, RESTRICT, or SET NULL. Index the referencing column yourself.'),
      t(
        'join',
        'Join',
        'INNER keeps matches, LEFT keeps all rows on the left, RIGHT the mirror, FULL both sides, CROSS the product. Most reporting bugs are a LEFT JOIN filtered in WHERE instead of in the ON clause.',
        { difficulty: 'intermediate' },
      ),
      t('group-by', 'Group By', 'Collapses rows into groups for aggregates. Every selected non-aggregate column must be grouped; filter groups with HAVING, rows with WHERE.'),
      t(
        'transaction',
        'Transaction',
        'BEGIN, COMMIT, ROLLBACK with ACID guarantees. Isolation levels trade anomalies for concurrency: read committed is the default, repeatable read and serializable are stricter. Keep transactions short.',
        { difficulty: 'intermediate' },
      ),
      t(
        'index',
        'Index',
        'B-tree by default, plus GIN for JSONB and full text, BRIN for huge ordered data, and partial or expression indexes for narrow queries. Every index slows writes, so read EXPLAIN ANALYZE before adding one.',
        { difficulty: 'intermediate' },
      ),
      t('view', 'View', 'A named stored query, evaluated on read. A materialised view stores the result and must be refreshed, trading freshness for speed on expensive aggregates.'),
      t('stored-procedure', 'Stored Procedure', 'Server-side routine in PL/pgSQL. Procedures can manage transactions, functions return values. Fast and close to the data, but harder to test and version than application code.'),
      t(
        'n-plus-one',
        'N+1 queries',
        'One query for a list then one per row. Fix with a join, an IN batch, or a dataloader. This is the most common real-world performance question and it applies to every ORM.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Choosing', [
      t(
        'sql-vs-nosql',
        'SQL vs NoSQL',
        'Relational when data is relational and correctness matters: constraints, joins, transactions. Document when the shape varies, reads are by aggregate, and horizontal scale beats joins. Most products are relational and pick Mongo by habit.',
        { difficulty: 'intermediate' },
      ),
      t(
        'normalization',
        'Normalization vs denormalization',
        'Normalise to remove duplication and update anomalies, denormalise deliberately to avoid expensive joins on hot read paths. Denormalisation is a caching decision and needs a plan to keep copies in step.',
        { difficulty: 'intermediate' },
      ),
      t(
        'connection-pooling',
        'Connection pooling',
        'Postgres connections are processes and expensive, so pool them. Serverless and per-request runtimes exhaust pools quickly, which is why PgBouncer or a proxy exists. On a single VPS, one long-lived pool in the app is enough.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
