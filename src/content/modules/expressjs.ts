import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'expressjs',
  title: 'Express.js',
  summary: 'Middleware order, error handling, and where auth belongs. Simple surface, easy to get wrong.',
  track: 'backend',
  badge: 'EX',
  sections: [
    section('Core', [
      t(
        'middleware',
        'Middleware',
        'Functions with `(req, res, next)` that run in registration order and either respond or call next. Application, router, and route level, plus built-ins like express.json and third-party ones like helmet and cors.',
      ),
      t(
        'routing',
        'Routing',
        'app.get/post/put/patch/delete with path params, wildcards, and express.Router for modular mounting. Static routes should be declared before parameterised ones that could shadow them.',
      ),
      t(
        'rest-api',
        'REST API',
        'Resource-oriented endpoints: `GET /users`, `POST /users`, `GET /users/:id`. Nouns in paths, verbs as HTTP methods, correct status codes, and a consistent envelope for errors.',
      ),
      t(
        'mvc',
        'MVC',
        'Routes stay thin: they validate and delegate. Controllers orchestrate, services hold business rules, repositories talk to the database. This is what makes handlers testable without HTTP.',
      ),
    ]),
    section('Auth and safety', [
      t(
        'authentication',
        'Authentication',
        'Middleware reads the credential, verifies it, and attaches the user to the request. Authorisation is a separate check on role or ownership, and it must run on every protected route, not just the UI.',
        { difficulty: 'intermediate' },
      ),
      t(
        'jwt',
        'JWT',
        'Signed header.payload.signature. Stateless and self-contained, which also means it cannot be revoked before expiry without a server-side deny list. Verify the signature and algorithm, and keep the lifetime short.',
        { difficulty: 'intermediate' },
      ),
      t(
        'cookies',
        'Cookies',
        'For browser sessions use HttpOnly, Secure, SameSite=Lax or Strict, a scoped Path, and a sensible Max-Age. cookie-parser reads them; signed cookies detect tampering.',
      ),
      t(
        'validation',
        'Validation',
        'Parse body, params, query, and headers at the boundary with Zod or a similar schema library, and use the parsed output downstream. Never trust a client-supplied id, role, or price.',
      ),
    ]),
    section('Operations', [
      t(
        'error-handling',
        'Error Handling',
        'A four-argument middleware `(err, req, res, next)` registered last catches everything passed to next. Express 5 forwards rejected async handlers automatically; in Express 4 you wrap them. Log the detail, return a generic message.',
        { difficulty: 'intermediate' },
      ),
    ]),
  ],
});
