/** Next.js calls this once when the server starts. */
export async function register() {
  // A host that stops the server between visits needs /api/cron/* instead. See docs/05-deployment.md.
  if (process.env.NEXT_RUNTIME === 'nodejs' && !process.env.VERCEL && process.env.RUN_JOBS !== 'off') {
    const { startJobs } = await import('./lib/jobs')
    startJobs()
  }
}
