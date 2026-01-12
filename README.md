# Daily Habit OS

A gamified habit tracking platform that helps users build consistent routines through XP, streaks, achievements, and social features.

Built with Next.js 15, Supabase, TypeScript, and Tailwind CSS.

---

## Features

### Core Features
- **Habit Tracking** - Create, manage, and complete daily habits
- **Streak System** - Track consecutive days with streak freezes
- **Focus Timer** - Pomodoro-style focus sessions
- **Journal** - Daily reflections with mood tracking
- **Calendar** - Visual habit completion calendar

### Gamification
- **XP & Levels** - Earn experience points for completions
- **Coins & Gems** - Virtual currency for shop purchases
- **Achievements** - Unlock badges for milestones
- **Leaderboard** - Compete with friends globally

### Social
- **Friends** - Add friends and compare progress
- **Social Leaderboard** - Weekly competitions
- **Profile Sharing** - Share achievements publicly

### Premium
- **Subscription Plans** - Free, Pro, Premium tiers
- **Shop** - Themes, badges, avatar frames
- **Advanced Analytics** - Detailed insights and patterns

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL (Supabase) |
| Auth | Supabase Auth |
| Payments | Razorpay |
| Email | Resend |
| Push | Web Push (VAPID) |

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/daily-habit-os.git
cd daily-habit-os
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.local.example .env.local
```

4. Update `.env.local` with your credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

5. Run database migrations in Supabase SQL Editor

6. Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
daily-habit-os/
├── docs/                       # Documentation (Obsidian-compatible)
│   ├── 01-architecture/        # System design docs
│   ├── 02-infrastructure/      # Deployment guides
│   ├── 03-apis/                # API documentation
│   ├── 04-page-audits/         # Page specifications
│   ├── 05-security/            # Security docs
│   ├── 06-launch/              # Launch checklists
│   ├── admin/                  # Admin panel docs
│   └── data-model/             # Database schema docs
│
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (marketing)/        # Public pages (/, /pricing, /about)
│   │   ├── (auth)/             # Auth pages (/login, /signup)
│   │   ├── (app)/              # Protected app pages
│   │   ├── (admin)/            # Admin panel
│   │   └── api/                # API routes
│   │
│   ├── components/
│   │   ├── ui/                 # Base UI components
│   │   ├── layout/             # Layout components
│   │   ├── features/           # Feature-specific components
│   │   ├── shared/             # Shared components
│   │   └── providers/          # Context providers
│   │
│   ├── lib/
│   │   ├── services/           # Business logic services
│   │   ├── middleware/         # API middleware (auth, rate-limit)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── utils/              # Utility functions
│   │   ├── config/             # Configuration
│   │   └── supabase/           # Supabase clients
│   │
│   └── types/                  # TypeScript types
│
├── supabase/
│   └── migrations-v2/          # Database migrations
│
└── public/                     # Static assets
```

---

## Architecture

### Rendering Strategy

| Route Group | Rendering | Reason |
|-------------|-----------|--------|
| `(marketing)` | SSR | SEO, fast initial load |
| `(auth)` | SSR | Fast initial load |
| `(app)` | CSR | Interactive, auth required |
| `(admin)` | CSR | Interactive, admin only |

### Security Layers

1. **Frontend** - UI only, no business logic
2. **API Routes** - Authentication, validation, rate limiting
3. **Services** - Business logic, authorization
4. **Database** - RLS policies as backup

### Key Patterns

- **Service Layer** - All business logic in `/lib/services/`
- **Centralized Auth** - `/lib/middleware/auth.ts`
- **Rate Limiting** - Token bucket algorithm with DB backing
- **Admin Auth** - Role-based access via `user_admin_role` table

---

## Scripts

```bash
# Development
npm run dev           # Start dev server
npm run build         # Production build
npm run start         # Start production server

# Quality
npm run lint          # Run ESLint
npm run type-check    # TypeScript check

# Testing
npm run test          # Run tests
npm run test:e2e      # Playwright E2E tests
```

---

## Environment Variables

See `.env.local.example` for all required variables:

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `RAZORPAY_KEY_ID` | Razorpay API key |
| `RAZORPAY_KEY_SECRET` | Razorpay secret |
| `CRON_SECRET` | Cron job authentication |
| `RESEND_API_KEY` | Email service API key |
| `VAPID_*` | Push notification keys |

---

## Documentation

Full documentation available in `/docs` folder (Obsidian-compatible):

- **[Architecture](docs/01-architecture/)** - System design, data ownership
- **[Infrastructure](docs/02-infrastructure/)** - Deployment, monitoring
- **[APIs](docs/03-apis/)** - Complete API documentation
- **[Security](docs/05-security/)** - Security checklist, RLS policies
- **[Launch](docs/06-launch/)** - Launch checklist, rollback procedures

---

## Admin Panel

Access at `/admin` (requires admin role):

- **Dashboard** - System metrics and health
- **Users** - User management, bans
- **Subscriptions** - Plan management
- **Shop** - Item management
- **Notifications** - Push/email management
- **Feature Flags** - Toggle features
- **Cron Jobs** - Scheduled task management
- **Docs** - Internal documentation viewer

---

## Deployment

### Vercel (Recommended)
1. Connect GitHub repository
2. Add environment variables
3. Deploy

### Self-Hosted (GCP/Oracle)
See [GCP Deployment Guide](docs/02-infrastructure/gcp-india-deployment.md)

---

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

---

## License

Private - All rights reserved

---

## Support

For issues and questions, contact: support@dailyhabitos.online
