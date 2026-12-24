/**
 * A private Postgres for this computer, for working without Neon. Data is kept in .localdb.
 *
 *   npm run db:local
 *
 * Then set DATABASE_URL in .env.local to the address it prints. With --memory it starts empty, on any free
 * port, and forgets everything when it stops: the tests use that.
 */
const path = require('node:path')
const { PGlite } = require('@electric-sql/pglite')
const { PGLiteSocketServer } = require('@electric-sql/pglite-socket')
const { Client } = require('pg')
const { migrate } = require('./migrate.js')

/** Starts a database and builds the tables. Without `dataDir` it lives in memory. */
async function startLocalDatabase({ dataDir, port = 0 }) {
  const db = await PGlite.create(dataDir)
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 20 })
  await server.start()
  const url = `postgres://postgres:postgres@${server.getServerConn()}/postgres?sslmode=disable`
  const client = new Client({ connectionString: url.replace('?sslmode=disable', ''), ssl: false })
  await client.connect()
  const applied = await migrate(client)
  await client.end()
  return { url, applied, stop: async () => { await server.stop(); await db.close() } }
}

const memory = process.argv.includes('--memory')
startLocalDatabase(memory ? {} : { dataDir: path.join(__dirname, '..', '.localdb'), port: 5544 })
  .then(({ url, applied, stop }) => {
    for (const name of applied) console.log(`applied  ${name}`)
    console.log(`Running. DATABASE_URL=${url}\nPress Ctrl+C to stop.`)
    const quit = () => stop().finally(() => process.exit(0))
    process.on('SIGINT', quit)
    process.on('SIGTERM', quit)
  })
  .catch((error) => {
    console.error(`Stopped: ${error.message}`)
    process.exitCode = 1
  })
