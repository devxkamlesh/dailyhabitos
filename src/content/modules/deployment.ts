import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'deployment',
  title: 'Deployment and Cloud',
  summary: 'Know one path end to end. Yours is a VPS behind a reverse proxy, so be able to draw the whole request.',
  track: 'platform',
  badge: 'DP',
  sections: [
    section('Running your own box', [
      t(
        'vps-setup',
        'VPS setup',
        'Non-root sudo user, SSH keys only with password auth disabled, a firewall allowing 22/80/443, unattended security upgrades, and fail2ban. Do this before the app, not after the first scan.',
        { difficulty: 'intermediate' },
      ),
      t(
        'nginx',
        'Nginx',
        'Reverse proxy in front of the app: TLS termination, gzip or brotli, static caching, upstream health, and rate limiting. Forward X-Forwarded-For and Host so the app sees the real client.',
        { difficulty: 'intermediate' },
      ),
      t(
        'caddy',
        'Caddy',
        'Alternative reverse proxy that obtains and renews Let\'s Encrypt certificates automatically. A two-line Caddyfile replaces most of an Nginx TLS block, which is why it wins on a small self-hosted stack.',
      ),
      t(
        'pm2',
        'PM2',
        'Process manager for Node: restarts on crash, cluster mode across cores, log rotation, and startup on boot. Largely redundant once Docker with a restart policy owns supervision.',
      ),
      t(
        'zero-downtime',
        'Zero-downtime deploys',
        'Start the new container, wait for its healthcheck, switch the proxy upstream, then drain and stop the old one. Migrations must be backwards compatible for the window where both versions run.',
        { difficulty: 'advanced' },
      ),
      t(
        'observability',
        'Monitoring and logs',
        'Structured JSON logs to stdout collected by the runtime, uptime checks from outside the box, Prometheus plus Grafana for metrics, and error tracking such as Sentry. Alert on symptoms users feel, not on CPU.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Managed platforms', [
      t('vercel', 'Vercel', 'Zero-config Next.js hosting with previews, edge network, and image optimisation. Fastest path to a URL; the trade-off is function limits, cold starts, and cost tied to their primitives.'),
      t('railway-render', 'Railway and Render', 'Container platforms that build from a repo and manage TLS, scaling, and a Postgres add-on. A middle ground between a VPS and serverless.'),
    ]),
    section('AWS vocabulary', [
      t('ec2', 'EC2', 'Rented virtual machines with security groups, EBS volumes, and AMIs. Conceptually the same as your VPS, with more knobs and an invoice per knob.'),
      t('s3', 'S3', 'Object storage for uploads, backups, and static assets. Private by default with presigned URLs for temporary access; the classic breach is a bucket made public to "fix" a permissions error.'),
      t('route53', 'Route 53', 'DNS: A/AAAA to an IP, CNAME to a hostname, plus health checks and latency or failover routing. TTL controls how long a change takes to propagate.'),
      t('cloudfront', 'CloudFront', 'CDN caching at edge locations, with cache keys, invalidations, and TLS at the edge. Cloudflare fills the same role in front of a VPS.'),
      t('iam', 'IAM', 'Identity and policy: users, roles, and least-privilege permissions. Applications should assume a role rather than carry long-lived access keys.', { difficulty: 'intermediate' }),
    ]),
  ],
});
