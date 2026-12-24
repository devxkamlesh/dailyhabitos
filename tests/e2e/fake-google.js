/** Answers for Google in the browser tests. The "code" that comes back from the login page is the person. */
const real = globalThis.fetch
globalThis.fetch = async (input, init) => {
  if (String(input?.url ?? input) !== 'https://oauth2.googleapis.com/token') return real(input, init)
  const form = new URLSearchParams(String(init.body))
  const person = JSON.parse(Buffer.from(form.get('code'), 'base64url'))
  const claims = { iss: 'https://accounts.google.com', aud: form.get('client_id'), exp: Date.now() / 1000 + 600, ...person }
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return Response.json({ id_token: `${part({ alg: 'none' })}.${part(claims)}.x` })
}
