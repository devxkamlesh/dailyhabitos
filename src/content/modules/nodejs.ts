import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'nodejs',
  title: 'Node.js',
  summary: 'Single-threaded but not single-purpose. Interviewers probe the event loop and how you use more than one core.',
  track: 'backend',
  badge: 'ND',
  sections: [
    section('Runtime', [
      t(
        'event-loop',
        'Event Loop',
        'libuv phases run in order: timers, pending callbacks, poll, check (setImmediate), close. Microtasks and process.nextTick drain between phases. CPU-bound work blocks everything, so offload it.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'modules',
        'Modules',
        'ESM (`import`, static, async) and CommonJS (`require`, dynamic, sync). `"type": "module"` in package.json or the .mjs/.cjs extensions decide which applies. Node core is also available under the `node:` prefix.',
      ),
      t(
        'process',
        'Process',
        'The running instance: argv, env, cwd, exit codes, and signals. Handle SIGTERM to drain connections for a graceful shutdown, which matters the moment you run in Docker.',
      ),
    ]),
    section('I/O', [
      t(
        'streams',
        'Streams',
        'Readable, Writable, Duplex, and Transform, processing data in chunks so memory stays flat regardless of file size. Compose with `pipeline()` so errors and cleanup are handled.',
        { difficulty: 'intermediate' },
      ),
      t(
        'buffers',
        'Buffers',
        'Fixed-length raw byte containers outside the V8 heap, used for binary data, file contents, and crypto. Allocate with Buffer.alloc; Buffer.allocUnsafe skips zero-filling and can leak old memory.',
      ),
      t(
        'file-system',
        'File System',
        'Prefer the promise API (`node:fs/promises`) over callbacks, and never the sync variants inside a request handler. Stream large files instead of readFile.',
      ),
    ]),
    section('Scaling out', [
      t(
        'child-process',
        'Child Process',
        'spawn (streaming, long-running), exec (buffers output, shell), execFile (no shell), fork (a Node child with an IPC channel). Never interpolate user input into a shell command.',
        { difficulty: 'intermediate' },
      ),
      t(
        'cluster',
        'Cluster',
        'Forks one worker per CPU core sharing a listening socket, so a single box uses all cores. In containers the equivalent is running more replicas; a process manager or orchestrator handles restarts.',
        { difficulty: 'intermediate' },
      ),
      t(
        'worker-threads',
        'Worker Threads',
        'Real threads inside one process for CPU-bound work such as parsing, image processing, or hashing. Share memory via SharedArrayBuffer or pass structured-cloneable messages.',
        { difficulty: 'advanced' },
      ),
    ]),
  ],
});
