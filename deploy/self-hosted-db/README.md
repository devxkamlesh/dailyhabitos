# Self-hosted PostgreSQL for Daily Habit OS

The full Daily Habit OS schema, running on the Oracle Cloud VPS (`ssh vps-1`)
instead of Supabase.

| | |
|---|---|
| Host | `161.118.176.26` |
| Port | `5433` (**publicly reachable**) |
| Database | `dailyhabitos` |
| App role | `dhos_app` (not a superuser, TLS required) |
| Superuser | `postgres` (loopback + Docker bridge only) |
| Container | `dailyhabitos-postgres`, PostgreSQL 17.10 |
| Volume | `dailyhabitos_pgdata` |
| Server path | `/home/ubuntu/dailyhabitos-db` |
| Contents | 75 tables, 82 RLS policies, 54 functions in `public` (44 project + 10 from `pgcrypto`) |
  | Studio | <https://studio.dailyhabitos.online> — Cloudflare-only + HTTP Basic, [see below](#supabase-studio--browsing-the-data) |

Credentials live in `/home/ubuntu/dailyhabitos-db/.env` (mode 600) on the server.
They were generated there so they never passed through a chat log or shell
history:

```bash
ssh vps-1 "cat ~/dailyhabitos-db/.env"
```

Connection string:

```
postgres://dhos_app:<APP_DB_PASSWORD>@161.118.176.26:5433/dailyhabitos?sslmode=require
```

`sslmode=require`, not `verify-full`: the certificate is self-signed, so the
connection is encrypted but the server's identity is not verified.

## ⚠ This database is on the public internet

That was a deliberate, temporary decision. What it means concretely:

- Port 5433 is scanned continuously by automated bots looking for exposed
  databases. Weak or reused credentials get found in hours, not weeks.
- The data is real user data for a live product: accounts, subscriptions,
  payment records, journal entries.
- `dhos_app` has `BYPASSRLS` (see below), so a leaked password exposes **every**
  user's rows, not one user's.

What is in place to reduce that:

| Mitigation | Detail |
|---|---|
| Superuser not exposed | `pg_hba.conf` pins `postgres` to `127.0.0.1` and `172.16.0.0/12` |
| TLS mandatory | `hostssl` only, so a plaintext connection is refused rather than downgraded |
| Strong password | 32 random alphanumeric characters, SCRAM-SHA-256 |
| Connection cap | `dhos_app` limited to 40 connections, `max_connections=100` |
| Audit trail | `log_connections` and `log_disconnections` on |
| Backups | nightly `pg_dump`, verified, 14-day retention |

What is **not** in place: source-IP restriction, certificate verification,
fail2ban, and RLS enforcement.

### Closing it again

Two things gate access, and both must be closed:

```bash
# 1. host firewall (the DOCKER-USER rule added to allow it)
ssh vps-1 "cd ~/dailyhabitos-db && ./open-firewall.sh --close"

# 2. Docker port binding: edit docker-compose.yml
#      ports: ['0.0.0.0:5433:5432']   ->   ports: ['127.0.0.1:5433:5432']
ssh vps-1 "cd ~/dailyhabitos-db && sudo docker compose up -d --force-recreate"
```

Then reach it over SSH instead, which needs no open port at all:

```bash
ssh -N -L 5433:127.0.0.1:5433 vps-1
# connect to localhost:5433
```

A middle ground, if you want direct access without full exposure — restrict to
your own address (note home IPs usually change):

```bash
ssh vps-1 "cd ~/dailyhabitos-db && ./open-firewall.sh --from 47.15.88.190"
```

Also worth doing in the Oracle Cloud console: the VCN security list ingress rule
for 5433 can be narrowed to a single source CIDR there, which is a layer above
the host and cannot be bypassed by a Docker restart.

## Why the firewall needed a special rule

Publishing a Docker port to `0.0.0.0` is not sufficient on this host. Inbound
traffic to a container traverses the `filter FORWARD` chain, and `FORWARD` here
has policy `DROP` plus a `REJECT icmp-host-prohibited` rule ahead of ufw's own
chains. `ufw allow` edits `INPUT`, which DNAT'd container traffic never reaches,
so it has no effect. The supported hook is the `DOCKER-USER` chain, which Docker
never rewrites — that is what `open-firewall.sh` uses.

Consequence worth knowing: this is also why Portainer on `0.0.0.0:9000/9443` has
never actually been reachable from the internet. The usual "Docker bypasses ufw"
warning does not apply to this box in the outbound direction.

`iptables` rules do not survive a reboot. After a reboot, re-run
`./open-firewall.sh`, or install `iptables-persistent` if this becomes long-lived.

## Files

Only declarative config lives in the repo. The shell scripts were deleted on
purpose; their steps are written out in this file so there is one description of
each operation rather than a script and a stale paragraph disagreeing.

| File | Purpose |
|---|---|
| `docker-compose.yml` | The database service plus Studio and postgres-meta. Port bindings, TLS flags, logging |
| `pg_hba.conf` | Who may connect, from where, with what. Mounted read-only |
| `nginx-studio.conf` | The reverse-proxy site that publishes Studio, and the three layers protecting it |
| `verify.sql` | Post-migration schema sanity checks |

The server keeps its own operational scripts in `~/dailyhabitos-db`
(`bootstrap.sh`, `enable-public-access.sh`, `open-firewall.sh`, `backup.sh`,
`verify-auth.sh`, `verify-public.sh`). Those stay on the server because they
carry host-specific paths and are what cron runs; they are not part of the app
source tree.

## Rebuilding from scratch

```bash
ssh vps-1
cd ~/dailyhabitos-db
./bootstrap.sh --migrate        # ⚠ drops the public schema and reapplies all 27 migrations
./enable-public-access.sh
./open-firewall.sh
./verify-auth.sh
```

The schema comes from `supabase/migrations-v4/000` through `026`, in that order —
27 files, one lineage, no pre-step. `supabase/self-hosted/` is gone: its
`000_supabase_compat.sql` is now the first half of `000_reset.sql`, which creates
the `anon` / `authenticated` / `service_role` roles, the `auth` schema,
`auth.users` and `auth.uid()` *before* the grants that need them. Its other four
migrations became `019` (the `update_habit_streak_atomic` fix, merged in place)
and `024`–`026`. See `supabase/migrations-v4/README.md` for the full mapping.

> ⚠ `bootstrap.sh` on the server still applies
> `sql/self-hosted/000_supabase_compat.sql` as a separate first step and its
> `sql/` directory is a snapshot, not a symlink. Both were refreshed when the
> lineage was consolidated, but if you re-copy migrations in future, copy all 27
> files and leave the compat pre-step out — 000 does that work now.

### Proving the lineage still runs

Apply the lineage to a throwaway database rather than to `dailyhabitos`, with
`ON_ERROR_STOP=1` so the first failure stops it, then drop it again. `verify.sql`
reports the object counts to compare against the live database:

```bash
ssh vps-1 "mkdir -p /tmp/mv4"
scp supabase/migrations-v4/*.sql deploy/self-hosted-db/verify.sql vps-1:/tmp/mv4/
ssh vps-1 "sed -i 's/\r$//' /tmp/mv4/*.sql"
ssh vps-1 "sudo docker exec dailyhabitos-postgres createdb -U postgres migration_check"
ssh vps-1 "for f in /tmp/mv4/0*.sql; do sudo docker exec -i dailyhabitos-postgres psql -U postgres -d migration_check -v ON_ERROR_STOP=1 -q < \$f || break; done"
ssh vps-1 "sudo docker exec -i dailyhabitos-postgres psql -U postgres -d migration_check < /tmp/mv4/verify.sql"
ssh vps-1 "sudo docker exec dailyhabitos-postgres dropdb -U postgres --if-exists migration_check"
```

Run those from Bash, or one line at a time from PowerShell — PowerShell mangles
`$f` and `||` inside a quoted `ssh` argument.

## Supabase Studio — browsing the data

Studio runs in this stack as two containers: `dailyhabitos-studio` (the web UI) and
`dailyhabitos-pg-meta` (the schema API it reads the database through).

| | |
|---|---|
| Studio | `supabase/studio:2026.07.07-sha-a6a04f2`, bound to `127.0.0.1:3010` |
| Schema API | `supabase/postgres-meta:v0.84.2`, no published port at all |
| Connects as | `postgres` (superuser — reading `pg_catalog`, policies and function bodies needs it) |

### Access, option A — the public URL

<https://studio.dailyhabitos.online>, username `dhos`. The password is only in
`/etc/nginx/.htpasswd-studio` as a bcrypt hash; if it is lost, set a new one:

```bash
ssh vps-1 "sudo htpasswd -B /etc/nginx/.htpasswd-studio dhos"
```

### Access, option B — an SSH tunnel, no public exposure at all

Still works, and is the better option for routine use because it needs no open
port and no password beyond your SSH key:

```powershell
ssh -L 3010:localhost:3010 vps-1
```

Then open <http://localhost:3010>. Close the terminal and the access closes with
it.

### What protects the public URL

Studio **has no login of its own** and connects as the `postgres` superuser, so
whoever reaches the page can read every row, drop every table and read
`pg_authid`. Three layers stand in front of it, and all three matter:

| Layer | Where | What it stops |
|---|---|---|
| Cloudflare-only allowlist | `include /etc/nginx/cf-allow.conf` — Cloudflare ranges, then `deny all` | Anyone hitting the VPS IP directly, so the proxy cannot be skipped |
| HTTP Basic | `/etc/nginx/.htpasswd-studio`, bcrypt | Anyone arriving through Cloudflare without credentials |
| Loopback binding | `127.0.0.1:3010:3000` in `docker-compose.yml` | Reaching the container without passing through nginx at all |

That is the same arrangement the official Supabase self-host stack uses, where
Kong performs Basic auth in front of Studio via `DASHBOARD_USERNAME` /
`DASHBOARD_PASSWORD`, so it is the sanctioned pattern rather than a workaround.

Never change the binding to `0.0.0.0:3010`, and never add a `DOCKER-USER` rule
for 3010. Either one bypasses both other layers and puts an unauthenticated
superuser console on the open internet.

### Installing or re-installing the public site

```bash
ssh vps-1 "sudo apt-get install -y apache2-utils"          # provides htpasswd
scp deploy/self-hosted-db/nginx-studio.conf vps-1:/tmp/
ssh vps-1 "sudo install -m644 /tmp/nginx-studio.conf /etc/nginx/sites-available/studio"
ssh vps-1 "sudo ln -sfn /etc/nginx/sites-available/studio /etc/nginx/sites-enabled/studio"
ssh vps-1 "sudo htpasswd -cB /etc/nginx/.htpasswd-studio dhos"   # prompts, so nothing lands in history
ssh vps-1 "sudo chown root:www-data /etc/nginx/.htpasswd-studio && sudo chmod 640 /etc/nginx/.htpasswd-studio"
ssh vps-1 "sudo nginx -t && sudo systemctl reload nginx"
```

Then, in the Cloudflare dashboard for the **dailyhabitos.online** zone, add an
`A` record `studio` → `161.118.176.26` with the **proxy enabled** (orange cloud).
Without the proxy, the allowlist returns 403 for every visitor including you.

The zone's SSL/TLS mode must be **Full**, not Flexible and not Full (Strict):

- Flexible makes Cloudflare fetch over plain HTTP, which this site answers with a
  301 to HTTPS, so the browser loops.
- Full (Strict) verifies the origin certificate name, which does not match until
  a certificate is issued for this host.

Changing that mode is safe for the live app even though it is a zone-wide
setting, because the apex and `www` records point at Vercel with the proxy
**off**, and SSL mode only applies to proxied records.

Optional, once the DNS record exists, to get a matching certificate and allow
Full (Strict):

```bash
ssh vps-1 "sudo certbot --nginx -d studio.dailyhabitos.online"
```

The port-80 block already exempts `/.well-known/acme-challenge/` from both the
redirect and Basic auth, so the challenge succeeds without editing anything.

To unpublish and go back to tunnel-only:

```bash
ssh vps-1 "sudo rm /etc/nginx/sites-enabled/studio && sudo systemctl reload nginx"
```

The unauthenticated schema API is even more direct, so `meta` has no `ports:`
entry at all; Studio reaches it over the compose network.

### The `supabase_admin` role, and why Studio needed one

Every Studio panel first failed with:

```
FATAL: no pg_hba.conf entry for host "172.21.0.3",
       user "supabase_admin", database "dailyhabitos", no encryption
```

Studio does not take a role name from configuration. For each request it hands
postgres-meta a connection string with `supabase_admin` hardcoded, which
overrides meta's own `PG_META_DB_USER`. Setting `POSTGRES_USER` on the Studio
container was tried first and is ignored — the failures continued unchanged.
Upstream never hits this because it pairs Studio with the `supabase/postgres`
image, where `supabase_admin` is a built-in superuser; this stack runs plain
`postgres:17-alpine`, which has no such role.

So the role is created by `migrations-v4/027_studio_admin_role.sql`, and
`pg_hba.conf` admits it from `127.0.0.1/32` and `172.16.0.0/12` only — the Docker
bridge, exactly like `postgres`, and never from `0.0.0.0/0`. It adds no new
internet-reachable surface: reaching it requires already executing code on the
host, where `postgres` was available anyway.

Its password must equal `POSTGRES_PASSWORD`, because that is what Studio sends,
so the migration creates the role **without** one and it stays unable to log in
until set out of band:

```bash
ssh vps-1
cd ~/dailyhabitos-db
set -a; . ./.env; set +a
sudo docker exec -i dailyhabitos-postgres psql -U postgres -d dailyhabitos \
  -v ON_ERROR_STOP=1 -v pw="$POSTGRES_PASSWORD" -f - < set-studio-admin-password.sql
```

`pg_hba.conf` changes need only a config reload, not a restart, so live
connections survive:

```bash
ssh vps-1 "sudo docker exec dailyhabitos-postgres psql -U postgres -d dailyhabitos -tAc 'SELECT pg_reload_conf()'"
ssh vps-1 "sudo docker compose -f ~/dailyhabitos-db/docker-compose.yml restart studio meta"
```

Verified afterwards: `supabase_admin` connects from the bridge as a superuser,
`pg_hba` rejections in the log dropped to zero, and meta's `/schemas` and
`/tables` both return 200 with the full `public` schema.

### Managing it

```bash
ssh vps-1 "cd ~/dailyhabitos-db && sudo docker compose up -d meta studio"   # start
ssh vps-1 "cd ~/dailyhabitos-db && sudo docker compose stop  meta studio"   # stop
ssh vps-1 "sudo docker port dailyhabitos-studio"                            # must say 127.0.0.1:3010
```

Naming the two services keeps `db` out of it. Both images are pinned to concrete
tags rather than `latest`: with `restart: unless-stopped`, `latest` means a pull
or a host reboot could silently move Studio to a new major version. Roughly
190 MB + 55 MB resident, which is noise against the ~21 GB free.

## RLS is currently decorative

All 82 policies install, and none of them enforce anything yet:

1. `dhos_app` has `BYPASSRLS`. Without it, every policy would evaluate
   `user_id = auth.uid()`, `auth.uid()` would return `NULL` because nothing sets
   `app.current_user_id`, and every table would appear empty — which looks like
   data loss rather than a policy working.
2. `postgres` is a superuser and ignores RLS entirely.

This is not a regression from leaving Supabase: the app already used the
service-role key everywhere, which also bypasses RLS. Authorisation has always
been application-level here. To actually enforce it, the app must connect as a
role without `BYPASSRLS` and set the user per transaction:

```sql
BEGIN;
SET LOCAL app.current_user_id = '<uuid>';
-- queries here see RLS applied
COMMIT;
```

## The app now uses this database

Supabase is gone from the application: `@supabase/ssr` and `@supabase/supabase-js`
are uninstalled and `src/lib/supabase/` is deleted.

| Concern | Replacement |
|---|---|
| Query layer | `src/lib/db/postgrest.ts`, a PostgREST-shaped query builder over `pg`, so the ~1000 existing `.from().select()` chains kept working |
| Client factory | `src/lib/db/server.ts` — `createClient()`, `createServiceClient()`, `getServiceClient()` |
| Auth | `src/lib/auth/*` — opaque sessions in `auth.session`, scrypt password hashing, Google OAuth with PKCE |
| Connection | `DATABASE_URL` in `.env.local` |

Two things still reference Supabase and are tracked separately: `SUPABASE_SERVICE_ROLE_KEY`
is the input to the 2FA secret-encryption key in `src/lib/services/two-factor-service.ts`,
so removing that variable locks every admin out until `TWO_FACTOR_ENCRYPTION_KEY`
is set and the stored secrets are re-encrypted; and a set of embedded-join
selects the adapter deliberately rejects rather than guess at.

## This VPS is shared — what else runs here

Daily Habit OS is one of several projects on this host, so anything touching
nginx, iptables or the Docker daemon affects the others. As of the last audit:

| Project | Containers | Exposure |
|---|---|---|
| ghumofiroindia | `ghumo-frontend`, `ghumo-backend`, `ghumo-postgres`, `ghumo-redis`, `ghumo-prometheus`, `ghumo-grafana`, `ghumo-node-exporter`, `ghumo-blackbox` | Loopback only, published through nginx |
| asus-rewards-monitor | `asus-rewards-monitor` | `127.0.0.1:8090`, via nginx `monitor.*` |
| Portainer | `portainer` | Binds `0.0.0.0:9000/9443` but the cloud firewall blocks both |
| Daily Habit OS | `dailyhabitos-postgres`, `dailyhabitos-studio`, `dailyhabitos-pg-meta` | Postgres `0.0.0.0:5433` open; Studio loopback + nginx |

Reachability measured from outside, which is what actually matters rather than
what Docker claims it published:

| Port | Result |
|---|---|
| 22 SSH | reachable |
| 5433 Postgres | reachable — deliberate, and the reason the password strength above matters |
| 80 / 443 | not reachable by IP; only Cloudflare may connect |
| 3010 Studio | blocked, as intended |
| 9000 / 9443 Portainer | blocked despite the `0.0.0.0` binding |
| 8090, 4000, 3001, 9090 | blocked |

Re-run that check from a laptop at any time — it needs no access to the server:

```powershell
foreach ($p in 22,443,5433,9000,3010,8090) {
  $c = New-Object System.Net.Sockets.TcpClient
  $open = try { $c.ConnectAsync('161.118.176.26', $p).Wait(4000) -and $c.Connected } catch { $false }
  $c.Close()
  "{0,6}  {1}" -f $p, $(if ($open) { 'REACHABLE' } else { 'blocked' })
}
```

And the server-side equivalent, all read-only:

```bash
ssh vps-1 "sudo docker ps --format '{{.Names}}|{{.Status}}|{{.Ports}}' | sort"
ssh vps-1 "sudo nginx -t && sudo ls /etc/nginx/sites-enabled/"
ssh vps-1 "sudo ss -tlnp | grep -E '0.0.0.0|\[::\]'"
```

### Which ports to open, and what each one buys

The short answer: **none beyond what is already open.** Everything useful is
already reachable, and every additional open port is a permanent liability that
has to be defended forever.

Already open, and each is earning its place:

| Port | Enables | Keep open? |
|---|---|---|
| 22 | SSH, `scp`, and the `ssh -L` tunnels. The administrative path to everything | Yes — required |
| 443 | Every web service on the box, through nginx. Studio today, the app later. Cloudflare-only | Yes — required |
| 80 | Redirect to 443, and Let's Encrypt HTTP-01 renewals. Serves nothing else | Yes — certificates renew through it |
| 5433 | Postgres for local development: `npm run dev` on the laptop talks to the real database | Yes for now, by your call |

Adding a new public port is only ever necessary for a protocol that is **not
HTTP**. Anything that speaks HTTP should get a subdomain on 443 instead, because
it then inherits TLS, the Cloudflare allowlist, DDoS filtering, and access logs
for free. That is why Studio is on 443 and not on 3010.

So for new features, use loopback ports plus an nginx site. Ports already taken
on `127.0.0.1`, to avoid collisions:

| Loopback port | Owner |
|---|---|
| 3000 | `ghumo-frontend` |
| 3001 | `ghumo-grafana` |
| 3010 | `dailyhabitos-studio` |
| 4000 | `ghumo-backend` |
| 8090 | `asus-rewards-monitor` |
| 9090 | `ghumo-prometheus` |

`3020` and up are free. When the app itself moves onto this box, publish it to
`127.0.0.1:3020`, give it its own nginx site for `dailyhabitos.online` and
`www.dailyhabitos.online`, and no new port opens at all.

What to keep closed, and why it matters:

| Port | Why not |
|---|---|
| 3010 | Studio has no login. Opening it hands the database to anyone who scans the IP |
| 8080 | `pg-meta`, an unauthenticated schema API. Worse than Studio, since it needs no browser |
| 9000 / 9443 | Portainer controls the Docker daemon, which is root over every project on the box |
| 5432 | The container's own Postgres port. 5433 already covers this, with TLS enforced |
| 3001 / 9090 | Grafana and Prometheus expose another project's internals |

Closing 5433 later, when you want the database private again, is two steps and
covered under [closing it again](#closing-it-again) above. Nothing in the app
needs it once the app runs on this same host, because it would then reach
Postgres over the Docker network instead.

Two shared-infrastructure caveats worth carrying forward:

- The `DOCKER-USER` rule that opens 5433 **does not survive a reboot**. After a
  reboot Postgres becomes unreachable from the app until it is re-added.
- `sudo systemctl reload nginx` reloads the config for *every* site on the box.
  Always `sudo nginx -t` first; a syntax error in the Studio site would take
  `ghumofiroindia.com` down with it.
