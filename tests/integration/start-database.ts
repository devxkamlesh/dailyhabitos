import { spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'

/** Starts an empty, up-to-date database in memory as its own program, and waits for the address it prints. */
export function startDatabase(): Promise<{ server: ChildProcess; address: string }> {
  const server = spawn(process.execPath, [path.join(__dirname, '../../db/local.js'), '--memory'])
  return new Promise((resolve, reject) => {
    let output = ''
    const read = (chunk: Buffer) => {
      output += chunk
      const address = /DATABASE_URL=(\S+)\?/.exec(output)
      if (address) resolve({ server, address: address[1] })
    }
    server.stdout.on('data', read)
    server.stderr.on('data', read)
    server.on('exit', () => reject(new Error(`The database did not start: ${output}`)))
  })
}
