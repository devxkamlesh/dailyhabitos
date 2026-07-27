import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'api',
  title: 'API Design',
  summary: 'Status codes and pagination are recall. Idempotency and versioning are where you sound senior.',
  track: 'backend',
  badge: 'AP',
  sections: [
    section('Styles', [
      t(
        'rest-api',
        'REST API',
        'Resources identified by URL, manipulated with HTTP methods, stateless requests, and responses that say what they are. Predictable and cacheable; the cost is over-fetching and round trips.',
      ),
      t(
        'graphql',
        'GraphQL',
        'One endpoint, a typed schema, and client-specified queries, which kills over-fetching and N round trips. You take on query cost analysis, depth limiting, caching complexity, and the resolver N+1 problem.',
        { difficulty: 'intermediate' },
      ),
      t(
        'http-methods',
        'HTTP Methods',
        'GET reads (safe, cacheable), POST creates or acts, PUT replaces, PATCH partially updates, DELETE removes. GET, PUT, and DELETE are idempotent; POST is not, which is why retries need an idempotency key.',
      ),
      t(
        'status-codes',
        'Status Codes',
        '200 OK, 201 Created with Location, 204 No Content, 301/302 redirects, 304 Not Modified, 400 bad input, 401 unauthenticated, 403 unauthorised, 404 missing, 409 conflict, 422 unprocessable, 429 rate limited, 500 server fault.',
      ),
      t('crud', 'CRUD', 'Create, Read, Update, Delete mapped onto POST, GET, PUT/PATCH, DELETE. Prefer soft deletes when history or auditability matters.'),
    ]),
    section('Collections', [
      t(
        'pagination',
        'Pagination',
        'Offset/limit is simple but drifts and degrades on deep pages. Cursor (keyset) pagination is stable under inserts and stays fast because it seeks an indexed column instead of counting rows.',
        { difficulty: 'intermediate' },
      ),
      t('filtering', 'Filtering', 'Whitelist the fields and operators you accept, validate types, cap page size, and back every filterable and sortable column with an index. Never interpolate a query param into SQL.'),
    ]),
    section('Hardening', [
      t(
        'rate-limiting',
        'Rate Limiting',
        'Token bucket or sliding window keyed by user, then IP. Return 429 with Retry-After and the RateLimit headers. Apply the tightest limits to auth, search, and anything that sends email.',
        { difficulty: 'intermediate' },
      ),
      t(
        'idempotency',
        'Idempotency',
        'A client-supplied key stored with the first result so a retried POST returns the original response instead of charging twice. Mandatory for payments and any at-least-once webhook consumer.',
        { difficulty: 'advanced' },
      ),
      t(
        'versioning',
        'Versioning',
        'Path (`/v1/`), header, or media type. Add fields freely, never repurpose or remove one in place, and deprecate with a timeline and a sunset header.',
        { difficulty: 'intermediate' },
      ),
      t(
        'webhooks',
        'Webhooks',
        'Verify the signature over the raw body before parsing, reject stale timestamps, respond 2xx fast and process async, and treat delivery as at-least-once so handlers must be idempotent.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
