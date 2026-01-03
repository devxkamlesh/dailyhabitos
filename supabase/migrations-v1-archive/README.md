# Database Migrations - Daily Habit OS

## Migration Structure

Migrations are organized by feature/page for better maintainability:

| File | Feature | Description |
|------|---------|-------------|
| `001_extensions.sql` | Core | PostgreSQL extensions (uuid, pgcrypto) |
| `002_profiles.sql` | Profiles | User profiles, admins, user_settings |
| `003_rewards.sql` | Gamification | XP, coins, levels, streaks |
| `004_habits.sql` | Habits | Habits, habit_logs, streak_freezes, reminders |
| `005_journal.sql` | Journal | Daily journal entries with mood tracking |
| `006_focus.sql` | Focus | Focus sessions and notifications |
| `007_social.sql` | Social | Friends, friend requests, blocked users, feedback |
| `008_achievements.sql` | Achievements | Achievements, badges, milestones, level rewards |
| `009_shop.sql` | Shop | Shop items, inventory, transactions, boosts |
| `010_leaderboard.sql` | Leaderboard | Leaderboard history, rank milestones |
| `011_profile_activity.sql` | Profile | Activity heatmap, profile shares |
| `012_settings_sessions.sql` | Settings | User sessions, export logs, deletion requests |
| `013_payments.sql` | Payments | Packages, orders, ad impressions |
| `014_system.sql` | System | System settings, contact, projects, tasks |
| `015_functions.sql` | Functions | Utility functions and triggers |
| `016_seed_achievements.sql` | Seed Data | Achievements, badges, level rewards |
| `017_seed_shop.sql` | Seed Data | Shop items |

## Running Migrations

```bash
# Apply all migrations
supabase db push

# Reset and reapply
supabase db reset
```

## Adding New Features

1. Create a new file with the next number: `018_feature_name.sql`
2. Include tables, indexes, RLS policies, and functions
3. Add seed data in a separate file if needed: `019_seed_feature_name.sql`

## Naming Convention

- `XXX_feature_name.sql` - Schema and structure
- `XXX_seed_feature_name.sql` - Seed/initial data
- Numbers are sequential (001-999)
- Use lowercase with underscores
