import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'system-design',
  title: 'System Design (Junior)',
  summary: 'Nobody expects distributed systems from a fresher. They expect a data model, an API, and named trade-offs.',
  track: 'cs',
  badge: 'SD',
  sections: [
    section('Method', [
      t(
        'approach',
        'How to answer a design question',
        'Clarify requirements and scale, state assumptions, sketch the API, design the data model, draw the components, then walk one request end to end. Finish with bottlenecks and what you would do at ten times the load.',
        { difficulty: 'intermediate', minutes: 30 },
      ),
      t(
        'building-blocks',
        'Building blocks',
        'Load balancer, stateless app tier, primary database with read replicas, cache, object storage, queue, CDN. Junior interviews are about choosing the right three, not all seven.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Classic prompts', [
      t(
        'url-shortener',
        'URL Shortener',
        'Hash or base62-encode an id into a 7-character key, store key to URL, redirect with 301 for permanent or 302 if you need click analytics. Talk about collision handling, custom aliases, and caching hot keys.',
        { difficulty: 'intermediate' },
      ),
      t(
        'chat-app',
        'Chat App',
        'WebSocket per client, messages persisted before broadcast, per-room fan-out, cursor pagination for history, and a delivered/read receipt model. Mention presence, reconnect with backfill, and ordering by server timestamp.',
        { difficulty: 'intermediate' },
      ),
      t(
        'authentication-system',
        'Authentication System',
        'users table with an argon2id hash, server sessions in an HttpOnly cookie, email verification, password reset with single-use expiring tokens, rate limiting on login, and optional TOTP. Draw the login and reset flows.',
        { difficulty: 'intermediate' },
      ),
      t('todo-app', 'Todo App', 'The warm-up. Users own lists, lists own items with position and completion state, soft deletes for undo, and optimistic updates on the client with server reconciliation.'),
      t('blog', 'Blog', 'Posts with slug, status, and published_at, tags via a join table, static generation with revalidation, and metadata plus sitemap for SEO. Comments introduce moderation and spam handling.'),
      t(
        'e-commerce',
        'E-commerce',
        'Products and variants, cart, orders as immutable snapshots of price at purchase time, payment via a provider webhook, and inventory reserved in a transaction. Idempotency on order creation is the senior detail.',
        { difficulty: 'advanced' },
      ),
      t(
        'file-upload',
        'File Upload',
        'Presigned direct-to-storage upload so bytes never touch your app server, validate type and size, store the key plus metadata in the database, and process derivatives (thumbnails) in a background job.',
        { difficulty: 'intermediate' },
      ),
      t(
        'notification-system',
        'Notification System',
        'Producers write events, a queue decouples delivery, workers fan out to email, push, and in-app channels, with per-user preferences, deduplication, retries with backoff, and a dead-letter queue.',
        { difficulty: 'advanced' },
      ),
    ]),
  ],
});
