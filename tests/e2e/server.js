/**
 * Runs the built app for the browser tests, on port 3100, without touching anything real: an empty database in
 * memory, a mail server that keeps the emails instead of sending them, and a stand-in for Google.
 *
 * http://127.0.0.1:3101 tells the tests the address of the database and which emails were "sent".
 */
const { spawn } = require('node:child_process')
const { randomBytes } = require('node:crypto')
const http = require('node:http')
const path = require('node:path')

const root = path.join(__dirname, '../..')
const children = []
const quit = (code) => {
  for (const child of children) child.kill()
  process.exit(code)
}
process.on('SIGINT', () => quit(0))
process.on('SIGTERM', () => quit(0))

const database = spawn(process.execPath, ['db/local.js', '--memory'], { cwd: root })
children.push(database)
database.on('exit', () => quit(1))

let started = false
database.stdout.on('data', (chunk) => {
  const address = /DATABASE_URL=(\S+)/.exec(String(chunk))?.[1]
  if (!address || started) return
  started = true

  const emails = []
  http.createServer((request, response) => {
    let body = ''
    request.on('data', (part) => (body += part))
    request.on('end', () => {
      if (request.method === 'POST') emails.push(JSON.parse(body))
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify(request.method === 'POST' ? { id: 'test' } : { database: address, emails }))
    })
  }).listen(3101, '127.0.0.1')

  const app = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '3100'], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: `--require ${path.join(__dirname, 'fake-google.js').replaceAll('\\', '/')}`,
      DATABASE_URL: address,
      SESSION_SECRET: randomBytes(32).toString('hex'),
      TWO_FACTOR_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
      CRON_SECRET: 'only-for-browser-tests',
      // The tests send reminders when they want to.
      RUN_JOBS: 'off',
      VAPID_PRIVATE_KEY: randomBytes(32).toString('base64url'),
      RESEND_API_KEY: 'only-for-browser-tests',
      RESEND_BASE_URL: 'http://127.0.0.1:3101',
      RESEND_FROM_EMAIL: 'Habitos <test@example.com>',
      GOOGLE_CLIENT_SECRET: 'only-for-browser-tests',
    },
  })
  children.push(app)
  app.on('exit', () => quit(1))
})
