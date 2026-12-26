/**
 * Makes somebody an admin, for the first owner. After that, owners do it on the page of a user.
 *
 *   npm run admin:add -- somebody@example.com owner      or editor, or support
 *   npm run admin:add -- somebody@example.com none       takes it away again
 *
 * The person needs an account first, and two-step login before the admin area opens for them.
 */
const path = require('node:path')
const { connect } = require('./migrate')

const ROLES = ['owner', 'editor', 'support']

async function main() {
  const [email, role = 'owner'] = process.argv.slice(2)
  if (!email?.includes('@') || ![...ROLES, 'none'].includes(role)) {
    throw new Error('write it like this: npm run admin:add -- somebody@example.com owner')
  }
  require('dotenv').config({ path: path.join(__dirname, '..', '.env.local'), quiet: true })
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is empty. Put your database address in .env.local.')

  const client = connect(process.env.DATABASE_URL)
  await client.connect()
  try {
    await client.query('begin')
    const { rows: [account] } = await client.query('select id from account where lower(email) = lower($1)', [email])
    if (!account) throw new Error(`nobody has an account with ${email}. Sign up in the app first.`)
    if (role === 'none') await client.query('delete from admin where account_id = $1', [account.id])
    else {
      await client.query(
        'insert into admin (account_id, role) values ($1, $2) on conflict (account_id) do update set role = excluded.role', [account.id, role]
      )
    }
    await client.query(`insert into admin_log (action, target, detail) values ('Changed a role on the server', $1, $2)`, [`user:${account.id}`, { role }])
    await client.query('commit')
    const { rows: [login] } = await client.query('select exists (select from two_step_login where account_id = $1 and enabled_at is not null) as on', [account.id])
    console.log(role === 'none' ? `${email} is not an admin any more.` : `${email} is ${role} now. Open /admin in the app.`)
    if (role !== 'none' && !login.on) console.log('Turn on two-step login first: Settings, Security.')
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(`Stopped: ${error.message}`)
  process.exitCode = 1
})
