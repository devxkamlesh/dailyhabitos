## Table `user`

Core user table linked to Supabase Auth

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `email` | `varchar` |  Unique |
| `is_banned` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `user_profile`

Display info + social settings (no onboarding cols in V4)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  Unique |
| `username` | `varchar` |  Nullable Unique |
| `display_name` | `varchar` |  |
| `bio` | `text` |  Nullable |
| `avatar_url` | `text` |  Nullable |
| `avatar_config` | `jsonb` |  Nullable |
| `timezone` | `varchar` |  Nullable |
| `social_links` | `jsonb` |  Nullable |
| `privacy_level` | `varchar` |  Nullable |
| `show_on_leaderboard` | `bool` |  Nullable |
| `is_public` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `user_setting`

Preferences incl. consolidated notification prefs (V4)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  Unique |
| `theme` | `varchar` |  Nullable |
| `language` | `varchar` |  Nullable |
| `sound_enabled` | `bool` |  Nullable |
| `haptic_enabled` | `bool` |  Nullable |
| `focus_settings` | `jsonb` |  Nullable |
| `notifications` | `jsonb` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `reward_balance`

User currency balances (XP, coins, gems)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  Unique |
| `xp` | `int4` |  |
| `total_xp` | `int4` |  |
| `coins` | `int4` |  |
| `gems` | `int4` |  |
| `level` | `int4` |  |
| `version` | `int4` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `reward_transaction`

Immutable ledger of all currency changes

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `currency` | `varchar` |  |
| `amount` | `int4` |  |
| `balance_after` | `int4` |  |
| `source_type` | `varchar` |  |
| `source_id` | `uuid` |  Nullable |
| `description` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `achievement_definition`

Achievement/badge definitions (V4 rarity incl mythic)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `varchar` |  Unique |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `icon` | `varchar` |  Nullable |
| `category` | `varchar` |  |
| `rarity` | `varchar` |  Nullable |
| `requirement_type` | `varchar` |  Nullable |
| `requirement_value` | `int4` |  Nullable |
| `criteria` | `jsonb` |  |
| `xp_reward` | `int4` |  Nullable |
| `coin_reward` | `int4` |  Nullable |
| `is_purchasable` | `bool` |  Nullable |
| `coin_price` | `int4` |  Nullable |
| `is_hidden` | `bool` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `sort_order` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `user_achievement`

User earned achievements

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `achievement_key` | `varchar` |  |
| `earned_at` | `timestamptz` |  |
| `is_featured` | `bool` |  Nullable |
| `display_order` | `int4` |  Nullable |

## Table `habit`

User-defined habits (denormalized counters for cheap reads)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `icon` | `varchar` |  Nullable |
| `color` | `varchar` |  Nullable |
| `category` | `varchar` |  |
| `tags` | `_text` |  Nullable |
| `type` | `varchar` |  |
| `target_value` | `int4` |  Nullable |
| `target_unit` | `varchar` |  Nullable |
| `frequency` | `varchar` |  Nullable |
| `days_of_week` | `_int4` |  Nullable |
| `start_time` | `time` |  Nullable |
| `end_time` | `time` |  Nullable |
| `reminder_time` | `time` |  Nullable |
| `reminder_enabled` | `bool` |  Nullable |
| `start_date` | `date` |  Nullable |
| `end_date` | `date` |  Nullable |
| `xp_reward` | `int4` |  Nullable |
| `requires_focus` | `bool` |  Nullable |
| `min_focus_minutes` | `int4` |  Nullable |
| `total_completions` | `int4` |  Nullable |
| `total_xp_earned` | `int4` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `is_deleted` | `bool` |  Nullable |
| `deleted_at` | `timestamptz` |  Nullable |
| `sort_order` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `habit_completion`

Immutable completion records

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `habit_id` | `uuid` |  |
| `completion_date` | `date` |  |
| `value` | `int4` |  Nullable |
| `notes` | `text` |  Nullable |
| `source` | `varchar` |  Nullable |
| `focus_session_id` | `uuid` |  Nullable |
| `time_spent` | `int4` |  Nullable |
| `xp_earned` | `int4` |  Nullable |
| `coins_earned` | `int4` |  Nullable |
| `streak_bonus` | `int4` |  Nullable |
| `completed_at` | `timestamptz` |  |

## Table `habit_streak`

Cached streak data

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `habit_id` | `uuid` |  Unique |
| `current_streak` | `int4` |  Nullable |
| `longest_streak` | `int4` |  Nullable |
| `last_completion_date` | `date` |  Nullable |
| `streak_start_date` | `date` |  Nullable |
| `updated_at` | `timestamptz` |  |

## Table `streak_history`

Streak events (V4 unique constraint)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `habit_id` | `uuid` |  Nullable |
| `streak_value` | `int4` |  |
| `streak_type` | `varchar` |  |
| `event_date` | `date` |  |
| `recorded_at` | `timestamptz` |  |

## Table `focus_session`

Pomodoro-style focus sessions

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `type` | `varchar` |  |
| `duration_minutes` | `int4` |  |
| `started_at` | `timestamptz` |  |
| `ended_at` | `timestamptz` |  Nullable |
| `status` | `varchar` |  |
| `created_at` | `timestamptz` |  |

## Table `journal_entry`

Daily journal entries with mood tracking

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `entry_date` | `date` |  |
| `title` | `varchar` |  Nullable |
| `content` | `text` |  |
| `mood` | `varchar` |  Nullable |
| `mood_score` | `int4` |  Nullable |
| `tags` | `_text` |  Nullable |
| `is_private` | `bool` |  Nullable |
| `word_count` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `shop_item`

Virtual shop items

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `varchar` |  Unique |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `category` | `varchar` |  |
| `price` | `int4` |  |
| `currency` | `varchar` |  |
| `icon` | `varchar` |  Nullable |
| `image_url` | `text` |  Nullable |
| `rarity` | `varchar` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `is_limited` | `bool` |  Nullable |
| `stock_limit` | `int4` |  Nullable |
| `available_from` | `timestamptz` |  Nullable |
| `available_until` | `timestamptz` |  Nullable |
| `required_level` | `int4` |  Nullable |
| `required_plan` | `varchar` |  Nullable |
| `sort_order` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `user_inventory`

Single source of truth for item ownership (V4)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `item_id` | `uuid` |  |
| `quantity` | `int4` |  Nullable |
| `is_equipped` | `bool` |  Nullable |
| `purchased_at` | `timestamptz` |  |

## Table `shop_transaction`

Immutable purchase ledger

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `item_id` | `uuid` |  |
| `quantity` | `int4` |  |
| `price_paid` | `int4` |  |
| `currency` | `varchar` |  |
| `idempotency_key` | `varchar` |  Nullable |
| `reward_transaction_id` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `icon_pack_content`

Icons contained in each icon-pack item

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `pack_key` | `varchar` |  |
| `icon_name` | `varchar` |  |
| `icon_order` | `int4` |  |
| `created_at` | `timestamptz` |  Nullable |

## Table `friendship`

User friendship relationships (leaderboard = mv_leaderboard in 020)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `friend_id` | `uuid` |  |
| `status` | `varchar` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `subscription_plan`

Available subscription plans

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `varchar` |  Unique |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `price_monthly` | `int4` |  |
| `price_yearly` | `int4` |  |
| `currency` | `varchar` |  Nullable |
| `features` | `jsonb` |  |
| `limits` | `jsonb` |  |
| `is_active` | `bool` |  Nullable |
| `is_featured` | `bool` |  Nullable |
| `sort_order` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `user_subscription`

User active subscriptions

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `plan_key` | `varchar` |  |
| `status` | `varchar` |  |
| `scheduled_plan_key` | `varchar` |  Nullable |
| `billing_cycle` | `varchar` |  |
| `price_paid` | `int4` |  |
| `started_at` | `timestamptz` |  |
| `expires_at` | `timestamptz` |  |
| `cancelled_at` | `timestamptz` |  Nullable |
| `payment_provider` | `varchar` |  Nullable |
| `provider_subscription_id` | `varchar` |  Nullable |
| `auto_renew` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `subscription_history`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `subscription_id` | `uuid` |  Nullable |
| `action` | `varchar` |  |
| `from_plan` | `varchar` |  Nullable |
| `to_plan` | `varchar` |  Nullable |
| `metadata` | `jsonb` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `payment_order`

Razorpay orders (V4 includes coupon_code)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `provider_order_id` | `varchar` |  Unique |
| `amount` | `int4` |  |
| `currency` | `varchar` |  Nullable |
| `status` | `varchar` |  |
| `plan_key` | `varchar` |  |
| `billing_cycle` | `varchar` |  |
| `coupon_code` | `varchar` |  Nullable |
| `payment_provider` | `varchar` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `payment_transaction`

Immutable payment records

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `order_id` | `uuid` |  |
| `provider_payment_id` | `varchar` |  |
| `provider_signature` | `varchar` |  Nullable |
| `amount` | `int4` |  |
| `currency` | `varchar` |  Nullable |
| `status` | `varchar` |  |
| `metadata` | `jsonb` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `notification`

In-app notifications (prefs now in user_setting.notifications)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `type` | `varchar` |  |
| `title` | `varchar` |  |
| `message` | `text` |  |
| `icon` | `varchar` |  Nullable |
| `action_url` | `varchar` |  Nullable |
| `action_data` | `jsonb` |  Nullable |
| `is_read` | `bool` |  Nullable |
| `read_at` | `timestamptz` |  Nullable |
| `scheduled_for` | `timestamptz` |  Nullable |
| `sent_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `push_subscription`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `endpoint` | `text` |  |
| `p256dh` | `text` |  |
| `auth` | `text` |  |
| `browser` | `text` |  Nullable |
| `os` | `text` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `last_used_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `notification_template`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `text` |  Unique |
| `name` | `text` |  |
| `title` | `text` |  |
| `body` | `text` |  |
| `icon` | `text` |  Nullable |
| `action_url` | `text` |  Nullable |
| `channel` | `text` |  Nullable |
| `variables` | `_text` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `notification_queue`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `template_key` | `text` |  Nullable |
| `title` | `text` |  |
| `body` | `text` |  |
| `icon` | `text` |  Nullable |
| `action_url` | `text` |  Nullable |
| `data` | `jsonb` |  Nullable |
| `channel` | `text` |  Nullable |
| `priority` | `text` |  Nullable |
| `status` | `text` |  Nullable |
| `scheduled_at` | `timestamptz` |  Nullable |
| `sent_at` | `timestamptz` |  Nullable |
| `error_message` | `text` |  Nullable |
| `retry_count` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `notification_log`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `queue_id` | `uuid` |  Nullable |
| `user_id` | `uuid` |  |
| `channel` | `text` |  |
| `title` | `text` |  |
| `body` | `text` |  Nullable |
| `status` | `text` |  |
| `error_message` | `text` |  Nullable |
| `clicked_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `email_template`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `text` |  Unique |
| `name` | `text` |  |
| `subject` | `text` |  |
| `body_html` | `text` |  |
| `body_text` | `text` |  Nullable |
| `variables` | `_text` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `admin_role`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `varchar` |  Unique |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `permissions` | `jsonb` |  |
| `created_at` | `timestamptz` |  |

## Table `user_admin_role`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `role_key` | `varchar` |  |
| `granted_by` | `uuid` |  Nullable |
| `granted_at` | `timestamptz` |  |
| `expires_at` | `timestamptz` |  Nullable |

## Table `feature_flag`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `varchar` |  Unique |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `is_enabled` | `bool` |  Nullable |
| `rollout_percentage` | `int4` |  Nullable |
| `target_plans` | `_text` |  Nullable |
| `target_users` | `_uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `app_config`

V4 unified config store (merges system_config + system_setting)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `key` | `varchar` |  Unique |
| `value` | `jsonb` |  |
| `description` | `text` |  Nullable |
| `category` | `text` |  |
| `is_public` | `bool` |  |
| `version` | `int4` |  Nullable |
| `updated_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `custom_tag`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `varchar` |  Unique |
| `description` | `text` |  Nullable |
| `icon` | `varchar` |  |
| `color` | `varchar` |  |
| `bg_color` | `varchar` |  |
| `sort_order` | `int4` |  |
| `is_active` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `user_custom_tag`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `tag_id` | `uuid` |  |
| `assigned_by` | `uuid` |  Nullable |
| `assigned_at` | `timestamptz` |  |
| `expires_at` | `timestamptz` |  Nullable |
| `note` | `text` |  Nullable |

## Table `admin_saved_segment`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `filters` | `jsonb` |  |
| `icon` | `varchar` |  Nullable |
| `color` | `varchar` |  Nullable |
| `created_by` | `uuid` |  |
| `is_shared` | `bool` |  |
| `sort_order` | `int4` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `audit_log`

Immutable audit trail

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `actor_id` | `uuid` |  Nullable |
| `actor_type` | `varchar` |  |
| `action` | `varchar` |  |
| `target_type` | `varchar` |  |
| `target_id` | `uuid` |  Nullable |
| `metadata` | `jsonb` |  Nullable |
| `ip_address` | `inet` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `deletion_request`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `status` | `varchar` |  |
| `reason` | `text` |  Nullable |
| `scheduled_at` | `timestamptz` |  |
| `processed_at` | `timestamptz` |  Nullable |
| `error_message` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `api_logs`

API request logs (trim via cleanup_old_api_logs)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `method` | `varchar` |  |
| `path` | `text` |  |
| `status_code` | `int4` |  |
| `response_time` | `int4` |  |
| `user_id` | `uuid` |  Nullable |
| `ip_address` | `varchar` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `error_message` | `text` |  Nullable |
| `request_body` | `jsonb` |  Nullable |
| `response_body` | `jsonb` |  Nullable |
| `headers` | `jsonb` |  Nullable |
| `query_params` | `jsonb` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `security_audit_log`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `event_type` | `varchar` |  |
| `action` | `varchar` |  |
| `user_id` | `uuid` |  Nullable |
| `success` | `bool` |  Nullable |
| `metadata` | `jsonb` |  Nullable |
| `ip_address` | `varchar` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `announcement`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `title` | `text` |  |
| `content` | `text` |  |
| `type` | `varchar` |  |
| `target_audience` | `varchar` |  |
| `is_active` | `bool` |  |
| `priority` | `int4` |  |
| `starts_at` | `timestamptz` |  Nullable |
| `ends_at` | `timestamptz` |  Nullable |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `announcement_dismissal`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `announcement_id` | `uuid` |  |
| `dismissed_at` | `timestamptz` |  |

## Table `coupon`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `code` | `varchar` |  Unique |
| `description` | `text` |  Nullable |
| `discount_type` | `varchar` |  |
| `discount_value` | `int4` |  |
| `max_uses` | `int4` |  Nullable |
| `uses_count` | `int4` |  Nullable |
| `max_uses_per_user` | `int4` |  Nullable |
| `min_order_amount` | `int4` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `starts_at` | `timestamptz` |  Nullable |
| `expires_at` | `timestamptz` |  Nullable |
| `applicable_plans` | `_text` |  Nullable |
| `applicable_cycles` | `_text` |  Nullable |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `coupon_usage`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `coupon_id` | `uuid` |  |
| `user_id` | `uuid` |  |
| `order_id` | `uuid` |  Nullable |
| `discount_applied` | `int4` |  |
| `used_at` | `timestamptz` |  |

## Table `campaign`

Marketing campaigns (V4: created_by -> user)

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `description` | `text` |  Nullable |
| `type` | `text` |  |
| `status` | `text` |  |
| `target_audience` | `text` |  |
| `target_count` | `int4` |  Nullable |
| `sent_count` | `int4` |  Nullable |
| `open_rate` | `numeric` |  Nullable |
| `click_rate` | `numeric` |  Nullable |
| `scheduled_at` | `timestamptz` |  Nullable |
| `started_at` | `timestamptz` |  Nullable |
| `completed_at` | `timestamptz` |  Nullable |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `newsletter_subscriber`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `email` | `varchar` |  Unique |
| `name` | `varchar` |  Nullable |
| `status` | `varchar` |  Nullable |
| `source` | `varchar` |  Nullable |
| `user_id` | `uuid` |  Nullable |
| `preferences` | `jsonb` |  Nullable |
| `subscribed_at` | `timestamptz` |  Nullable |
| `unsubscribed_at` | `timestamptz` |  Nullable |
| `last_email_sent_at` | `timestamptz` |  Nullable |
| `emails_received` | `int4` |  Nullable |
| `emails_opened` | `int4` |  Nullable |
| `emails_clicked` | `int4` |  Nullable |
| `is_verified` | `bool` |  Nullable |
| `verification_token` | `varchar` |  Nullable |
| `verified_at` | `timestamptz` |  Nullable |
| `ip_address` | `varchar` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `newsletter_campaign`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `varchar` |  |
| `subject` | `varchar` |  |
| `preview_text` | `varchar` |  Nullable |
| `content_html` | `text` |  |
| `content_text` | `text` |  Nullable |
| `target_audience` | `varchar` |  Nullable |
| `target_filter` | `jsonb` |  Nullable |
| `status` | `varchar` |  Nullable |
| `scheduled_at` | `timestamptz` |  Nullable |
| `sent_at` | `timestamptz` |  Nullable |
| `total_recipients` | `int4` |  Nullable |
| `emails_sent` | `int4` |  Nullable |
| `emails_delivered` | `int4` |  Nullable |
| `emails_opened` | `int4` |  Nullable |
| `emails_clicked` | `int4` |  Nullable |
| `emails_bounced` | `int4` |  Nullable |
| `emails_unsubscribed` | `int4` |  Nullable |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `newsletter_send_log`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `campaign_id` | `uuid` |  |
| `subscriber_id` | `uuid` |  |
| `email` | `varchar` |  |
| `status` | `varchar` |  Nullable |
| `sent_at` | `timestamptz` |  Nullable |
| `delivered_at` | `timestamptz` |  Nullable |
| `opened_at` | `timestamptz` |  Nullable |
| `clicked_at` | `timestamptz` |  Nullable |
| `error_message` | `text` |  Nullable |
| `retry_count` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `tracking_code`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `code_type` | `text` |  |
| `tracking_id` | `text` |  Nullable |
| `script_code` | `text` |  Nullable |
| `placement` | `text` |  |
| `is_active` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `created_by` | `uuid` |  Nullable |

## Table `feature_request`

User feature requests / roadmap

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `title` | `varchar` |  |
| `description` | `text` |  Nullable |
| `category` | `varchar` |  |
| `status` | `varchar` |  |
| `votes` | `int4` |  |
| `quarter` | `varchar` |  Nullable |
| `submitted_by` | `uuid` |  Nullable |
| `submitted_email` | `varchar` |  Nullable |
| `is_public` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `feature_vote`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `feature_id` | `uuid` |  |
| `user_id` | `uuid` |  Nullable |
| `voter_ip` | `varchar` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `contact_submission`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `varchar` |  |
| `email` | `varchar` |  |
| `reason` | `varchar` |  |
| `message` | `text` |  |
| `status` | `varchar` |  |
| `admin_notes` | `text` |  Nullable |
| `resolved_by` | `uuid` |  Nullable |
| `resolved_at` | `timestamptz` |  Nullable |
| `ip_address` | `varchar` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `cron_job`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  |
| `description` | `text` |  Nullable |
| `schedule` | `text` |  |
| `endpoint` | `text` |  Nullable |
| `status` | `text` |  |
| `last_run` | `timestamptz` |  Nullable |
| `next_run` | `timestamptz` |  Nullable |
| `last_status` | `text` |  Nullable |
| `last_duration` | `int4` |  Nullable |
| `last_error` | `text` |  Nullable |
| `error_count` | `int4` |  Nullable |
| `retry_count` | `int4` |  Nullable |
| `timeout_seconds` | `int4` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `cron_job_log`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `job_id` | `uuid` |  Nullable |
| `status` | `text` |  |
| `duration` | `int4` |  Nullable |
| `error_message` | `text` |  Nullable |
| `output` | `text` |  Nullable |
| `triggered_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `status_service`

Public status page services

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `varchar` |  Unique |
| `description` | `text` |  Nullable |
| `icon` | `varchar` |  Nullable |
| `display_order` | `int4` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `status_check`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `service_id` | `uuid` |  |
| `status` | `varchar` |  |
| `response_time_ms` | `int4` |  Nullable |
| `checked_at` | `timestamptz` |  |

## Table `status_incident`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `title` | `varchar` |  |
| `status` | `varchar` |  |
| `severity` | `varchar` |  |
| `created_by` | `uuid` |  Nullable |
| `resolved_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `status_incident_update`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `incident_id` | `uuid` |  |
| `message` | `text` |  |
| `status` | `varchar` |  |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `status_incident_service`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `incident_id` | `uuid` | Primary |
| `service_id` | `uuid` | Primary |

## Table `status_maintenance`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `title` | `varchar` |  |
| `description` | `text` |  Nullable |
| `scheduled_start` | `timestamptz` |  |
| `scheduled_end` | `timestamptz` |  |
| `actual_start` | `timestamptz` |  Nullable |
| `actual_end` | `timestamptz` |  Nullable |
| `status` | `varchar` |  |
| `created_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `api_key`

External API keys for integrations / browser extension

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `name` | `varchar` |  |
| `key_hash` | `varchar` |  Unique |
| `key_prefix` | `varchar` |  |
| `scopes` | `_text` |  Nullable |
| `rate_limit_per_minute` | `int4` |  Nullable |
| `last_used_at` | `timestamptz` |  Nullable |
| `expires_at` | `timestamptz` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `api_key_usage_log`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `api_key_id` | `uuid` |  |
| `endpoint` | `varchar` |  |
| `method` | `varchar` |  |
| `status_code` | `int4` |  Nullable |
| `ip_address` | `varchar` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `task`

One-time / recurring to-dos with XP rewards

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `title` | `varchar` |  |
| `description` | `text` |  Nullable |
| `priority` | `varchar` |  Nullable |
| `due_date` | `date` |  Nullable |
| `due_time` | `time` |  Nullable |
| `tags` | `_text` |  Nullable |
| `parent_id` | `uuid` |  Nullable |
| `is_recurring` | `bool` |  Nullable |
| `recurrence_rule` | `varchar` |  Nullable |
| `is_completed` | `bool` |  Nullable |
| `completed_at` | `timestamptz` |  Nullable |
| `xp_reward` | `int4` |  Nullable |
| `xp_earned` | `int4` |  Nullable |
| `sort_order` | `int4` |  Nullable |
| `is_deleted` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `blog_category`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `slug` | `varchar` |  Unique |
| `name` | `varchar` |  |
| `description` | `text` |  Nullable |
| `icon` | `varchar` |  Nullable |
| `color` | `varchar` |  Nullable |
| `sort_order` | `int4` |  Nullable |
| `post_count` | `int4` |  Nullable |
| `is_active` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `blog_post`

Blog posts with SEO + scheduling

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `slug` | `varchar` |  Unique |
| `title` | `varchar` |  |
| `excerpt` | `text` |  Nullable |
| `content` | `text` |  |
| `content_html` | `text` |  Nullable |
| `featured_image` | `text` |  Nullable |
| `featured_image_alt` | `varchar` |  Nullable |
| `og_image` | `text` |  Nullable |
| `og_title` | `varchar` |  Nullable |
| `og_description` | `varchar` |  Nullable |
| `twitter_image` | `text` |  Nullable |
| `twitter_title` | `varchar` |  Nullable |
| `twitter_description` | `varchar` |  Nullable |
| `meta_title` | `varchar` |  Nullable |
| `meta_description` | `varchar` |  Nullable |
| `meta_keywords` | `_text` |  Nullable |
| `canonical_url` | `text` |  Nullable |
| `focus_keyword` | `varchar` |  Nullable |
| `noindex` | `bool` |  Nullable |
| `nofollow` | `bool` |  Nullable |
| `category_id` | `uuid` |  Nullable |
| `tags` | `_text` |  Nullable |
| `author_id` | `uuid` |  Nullable |
| `author_name` | `varchar` |  Nullable |
| `author_avatar` | `text` |  Nullable |
| `status` | `varchar` |  Nullable |
| `published_at` | `timestamptz` |  Nullable |
| `scheduled_at` | `timestamptz` |  Nullable |
| `view_count` | `int4` |  Nullable |
| `read_time` | `int4` |  Nullable |
| `like_count` | `int4` |  Nullable |
| `comment_count` | `int4` |  Nullable |
| `share_count` | `int4` |  Nullable |
| `is_featured` | `bool` |  Nullable |
| `allow_comments` | `bool` |  Nullable |
| `show_toc` | `bool` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `blog_post_revision`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `post_id` | `uuid` |  |
| `title` | `varchar` |  |
| `content` | `text` |  |
| `revision_number` | `int4` |  |
| `editor_id` | `uuid` |  Nullable |
| `change_summary` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `blog_comment`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `post_id` | `uuid` |  |
| `parent_id` | `uuid` |  Nullable |
| `user_id` | `uuid` |  Nullable |
| `guest_name` | `varchar` |  Nullable |
| `guest_email` | `varchar` |  Nullable |
| `content` | `text` |  |
| `status` | `varchar` |  Nullable |
| `is_pinned` | `bool` |  Nullable |
| `like_count` | `int4` |  Nullable |
| `ip_address` | `inet` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  Nullable |

## Table `blog_post_view`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `post_id` | `uuid` |  |
| `user_id` | `uuid` |  Nullable |
| `session_id` | `varchar` |  Nullable |
| `ip_address` | `inet` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `referrer` | `text` |  Nullable |
| `country` | `varchar` |  Nullable |
| `viewed_at` | `timestamptz` |  Nullable |

## Table `blog_post_like`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `post_id` | `uuid` |  |
| `user_id` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  Nullable |

## Table `user_two_factor`

TOTP 2FA secrets + backup codes

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  Unique |
| `totp_secret` | `text` |  |
| `backup_codes` | `_text` |  Nullable |
| `is_enabled` | `bool` |  Nullable |
| `is_verified` | `bool` |  Nullable |
| `enabled_at` | `timestamptz` |  Nullable |
| `last_used_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `user_two_factor_log`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `event_type` | `varchar` |  |
| `ip_address` | `inet` |  Nullable |
| `user_agent` | `text` |  Nullable |
| `success` | `bool` |  Nullable |
| `metadata` | `jsonb` |  Nullable |
| `created_at` | `timestamptz` |  |

