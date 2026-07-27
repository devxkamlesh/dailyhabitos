/**
 * The build identifier reported by /api/health and /api/ready.
 *
 * This used to read NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA, which Vercel injected at
 * build time. Nothing sets that off Vercel, so after the move to the VPS both
 * endpoints reported "dev" in production and there was no way to tell which
 * commit was actually running - exactly when you need that, during a rollback.
 *
 * On the VPS the value comes from the APP_VERSION build argument in the
 * Dockerfile, which the deploy workflow fills in with the commit SHA. Falls back
 * to "dev" for local runs, where the git checkout answers the question anyway.
 */
export const APP_VERSION = (process.env.APP_VERSION || 'dev').slice(0, 7)
