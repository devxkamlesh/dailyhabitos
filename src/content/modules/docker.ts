import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'docker',
  title: 'Docker',
  summary: 'You self-host, so this is a home question. Layer caching and where state lives are the two follow-ups.',
  track: 'platform',
  badge: 'DK',
  sections: [
    section('Core objects', [
      t('image', 'Image', 'An immutable, layered filesystem plus metadata, built from a Dockerfile and addressed by digest. Layers are cached and shared between images.'),
      t('container', 'Container', 'A running instance of an image with its own namespaces and cgroups. The filesystem is ephemeral: anything not on a volume dies with the container.'),
      t(
        'dockerfile',
        'Dockerfile',
        'The build recipe. Order instructions from least to most likely to change so the dependency install layer stays cached, use multi-stage builds to keep build tooling out of the runtime image, and run as a non-root user.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'compose',
        'Compose',
        'Declares a multi-service stack in one file: images, environment, ports, volumes, networks, depends_on with healthchecks. This is the whole deployment story for a single VPS.',
        { difficulty: 'intermediate' },
      ),
      t(
        'volume',
        'Volume',
        'Docker-managed persistent storage, the correct home for a Postgres data directory. Bind mounts map a host path instead, which is convenient in development and easy to get wrong on permissions.',
      ),
      t(
        'network',
        'Network',
        'A user-defined bridge gives containers DNS by service name, so the app reaches Postgres at `db:5432`. Only publish ports that must be reachable from outside; a database should never be one.',
      ),
    ]),
    section('Running in production', [
      t(
        'image-size',
        'Image size and caching',
        'Alpine or slim bases, multi-stage builds, `.dockerignore`, and `npm ci --omit=dev` in the runtime stage. For Next.js, `output: "standalone"` copies only the traced dependencies.',
        { difficulty: 'intermediate' },
      ),
      t(
        'healthchecks',
        'Healthchecks and restarts',
        'A HEALTHCHECK plus `restart: unless-stopped` lets Compose recover from crashes, and `depends_on: condition: service_healthy` stops the app booting before Postgres accepts connections.',
        { difficulty: 'intermediate' },
      ),
      t(
        'secrets',
        'Secrets and env',
        'Keep secrets out of the image and out of build args, which are visible in history. Inject at runtime through an env file with tight permissions or Docker secrets, and never commit that file.',
        { difficulty: 'intermediate' },
      ),
      t(
        'backups',
        'Backups',
        'A volume is not a backup. Run `pg_dump` on a schedule to a directory outside the container, keep dated copies off the box, and restore one occasionally to prove it works.',
      ),
    ]),
  ],
});
