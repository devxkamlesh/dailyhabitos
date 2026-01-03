-- =============================================
-- 017: Seed Data - Shop Items
-- =============================================

-- Power-Ups
INSERT INTO shop_items (name, description, category, type, price_coins, rarity, config, sort_order) VALUES
('Streak Freeze', 'Protect your streak for 1 missed day', 'power_ups', 'consumable', 50, 'common', '{"duration_days": 1}', 1),
('XP Boost (2x)', 'Double your XP earnings for 24 hours', 'power_ups', 'boost', 100, 'common', '{"multiplier": 2, "duration_hours": 24, "boost_type": "xp_boost"}', 2),
('Coin Boost (2x)', 'Double your coin earnings for 24 hours', 'power_ups', 'boost', 100, 'common', '{"multiplier": 2, "duration_hours": 24, "boost_type": "coin_boost"}', 3),
('Perfect Day Shield', 'Skip one habit without breaking your perfect day streak', 'power_ups', 'consumable', 75, 'rare', '{"shields": 1}', 4),
('Streak Recovery', 'Restore your lost streak up to 7 days', 'power_ups', 'consumable', 200, 'epic', '{"max_recovery_days": 7}', 5);

-- Avatars (DiceBear Styles)
INSERT INTO shop_items (name, description, category, type, price_coins, rarity, config, sort_order) VALUES
('Adventurer Pack', '10 unique adventurer character avatars', 'avatars', 'avatar_pack', 600, 'common', '{"count": 10, "style": "adventurer", "seeds": ["hero", "warrior", "mage", "archer", "knight", "rogue", "paladin", "ranger", "bard", "monk"]}', 10),
('Fun Emoji Pack', '15 expressive emoji avatars', 'avatars', 'avatar_pack', 450, 'common', '{"count": 15, "style": "fun-emoji", "seeds": ["happy", "cool", "love", "fire", "star", "party", "wink", "laugh", "think", "wow", "peace", "strong", "smart", "chill", "excited"]}', 11),
('Pixel Art Pack', '10 retro pixel-style avatars', 'avatars', 'avatar_pack', 600, 'common', '{"count": 10, "style": "pixel-art", "seeds": ["player1", "player2", "gamer", "retro", "arcade", "8bit", "classic", "vintage", "pixel", "sprite"]}', 12),
('Robot Pack', '10 cool robot avatars', 'avatars', 'avatar_pack', 750, 'rare', '{"count": 10, "style": "bottts", "seeds": ["bot1", "android", "cyborg", "mech", "droid", "robo", "ai", "machine", "tech", "future"]}', 13),
('Fantasy Pack', '10 magical fantasy avatars', 'avatars', 'avatar_pack', 750, 'rare', '{"count": 10, "style": "lorelei", "seeds": ["wizard", "fairy", "elf", "dragon", "unicorn", "phoenix", "mermaid", "spirit", "mystic", "enchanted"]}', 14),
('Big Smile Pack', '10 cheerful smiling avatars', 'avatars', 'avatar_pack', 500, 'common', '{"count": 10, "style": "big-smile", "seeds": ["joy", "happy", "cheerful", "bright", "sunny", "positive", "grin", "beam", "radiant", "gleeful"]}', 15),
('Abstract Pack', '10 geometric abstract avatars', 'avatars', 'avatar_pack', 400, 'common', '{"count": 10, "style": "shapes", "seeds": ["circle", "square", "triangle", "hexagon", "diamond", "star", "polygon", "prism", "cube", "sphere"]}', 16),
('Notion Style Pack', '10 minimal illustration avatars', 'avatars', 'avatar_pack', 800, 'rare', '{"count": 10, "style": "notionists", "seeds": ["creative", "thinker", "builder", "dreamer", "maker", "planner", "doer", "leader", "artist", "writer"]}', 17),
('Modern Pack', '10 modern style avatars', 'avatars', 'avatar_pack', 700, 'rare', '{"count": 10, "style": "micah", "seeds": ["alex", "sam", "jordan", "taylor", "casey", "morgan", "riley", "quinn", "avery", "blake"]}', 18),
('Thumbs Pack', '10 thumbs up style avatars', 'avatars', 'avatar_pack', 350, 'common', '{"count": 10, "style": "thumbs", "seeds": ["great", "awesome", "nice", "good", "super", "cool", "best", "top", "win", "yes"]}', 19);

-- Frames (Lottie Animated)
INSERT INTO shop_items (name, description, category, type, price_coins, rarity, config, sort_order) VALUES
('Bronze Frame', 'A simple bronze border for your avatar', 'frames', 'frame', 300, 'common', '{"style": "bronze", "animated": true, "type": "lottie"}', 20),
('Silver Frame', 'An elegant silver border that shimmers', 'frames', 'frame', 600, 'common', '{"style": "silver", "animated": true, "type": "lottie"}', 21),
('Gold Frame', 'A premium gold border with glow effect', 'frames', 'frame', 1200, 'rare', '{"style": "gold", "animated": true, "type": "lottie"}', 22),
('Diamond Frame', 'A sparkling diamond border for legends', 'frames', 'frame', 2400, 'epic', '{"style": "diamond", "animated": true, "type": "lottie"}', 23),
('Fire Frame', 'A blazing animated flame frame', 'frames', 'frame', 1500, 'epic', '{"style": "fire", "animated": true, "type": "lottie"}', 24),
('Stars Frame', 'Twinkling stars surround your avatar', 'frames', 'frame', 1500, 'epic', '{"style": "stars", "animated": true, "type": "lottie"}', 25),
('Neon Frame', 'A vibrant neon pulsing frame', 'frames', 'frame', 1800, 'legendary', '{"style": "neon", "animated": true, "type": "lottie"}', 26),
('Rainbow Frame', 'A colorful rotating rainbow frame', 'frames', 'frame', 2000, 'legendary', '{"style": "rainbow", "animated": true, "type": "lottie"}', 27);

-- Icon Packs (Lucide React)
INSERT INTO shop_items (name, description, category, type, price_coins, rarity, config, sort_order) VALUES
('Icon Pack: Fitness', '20 fitness and workout icons', 'icons', 'icon_pack', 250, 'common', '{"count": 20, "packId": "fitness", "type": "lucide"}', 30),
('Icon Pack: Nature', '20 nature and outdoor icons', 'icons', 'icon_pack', 250, 'common', '{"count": 20, "packId": "nature", "type": "lucide"}', 31),
('Icon Pack: Tech', '20 technology icons', 'icons', 'icon_pack', 250, 'common', '{"count": 20, "packId": "tech", "type": "lucide"}', 32),
('Icon Pack: Food', '20 food and nutrition icons', 'icons', 'icon_pack', 250, 'common', '{"count": 20, "packId": "food", "type": "lucide"}', 33),
('Icon Pack: Minimal', '20 clean minimal icons', 'icons', 'icon_pack', 300, 'rare', '{"count": 20, "packId": "minimal", "type": "lucide"}', 34),
('Icon Pack: Productivity', '20 productivity icons', 'icons', 'icon_pack', 300, 'rare', '{"count": 20, "packId": "productivity", "type": "lucide"}', 35);

-- Sounds
INSERT INTO shop_items (name, description, category, type, price_coins, rarity, config, sort_order) VALUES
('Sound: Chime', 'A gentle chime for habit completions', 'sounds', 'sound', 150, 'common', '{"sound_id": "chime", "type": "completion"}', 40),
('Sound: Achievement', 'A victory fanfare for achievements', 'sounds', 'sound', 150, 'common', '{"sound_id": "achievement", "type": "achievement"}', 41),
('Sound: Level Up', 'An epic sound for leveling up', 'sounds', 'sound', 200, 'rare', '{"sound_id": "levelup", "type": "levelup"}', 42),
('Sound Pack: Nature', '5 calming nature sounds', 'sounds', 'sound_pack', 400, 'rare', '{"count": 5}', 43),
('Sound Pack: Retro', '5 retro game-style sounds', 'sounds', 'sound_pack', 450, 'rare', '{"count": 5}', 44);

-- Seasonal (Examples)
INSERT INTO shop_items (name, description, category, type, price_coins, rarity, is_limited, available_from, available_until, config, sort_order) VALUES
('Winter Avatar Pack', '5 cozy winter-themed avatars', 'seasonal', 'avatar_pack', 800, 'rare', true, '2024-12-01', '2025-02-28', '{"count": 5, "season": "winter"}', 50),
('Spring Avatar Pack', '5 fresh spring-themed avatars', 'seasonal', 'avatar_pack', 800, 'rare', true, '2025-03-01', '2025-05-31', '{"count": 5, "season": "spring"}', 51),
('Summer Avatar Pack', '5 sunny summer-themed avatars', 'seasonal', 'avatar_pack', 800, 'rare', true, '2025-06-01', '2025-08-31', '{"count": 5, "season": "summer"}', 52),
('Autumn Avatar Pack', '5 cozy autumn-themed avatars', 'seasonal', 'avatar_pack', 800, 'rare', true, '2025-09-01', '2025-11-30', '{"count": 5, "season": "autumn"}', 53),
('New Year Frame', 'Exclusive 2025 celebration frame!', 'seasonal', 'frame', 1500, 'legendary', true, '2025-01-01', '2025-01-07', '{"style": "newyear2025", "animated": true}', 54),
('Valentine Frame', 'A lovely heart-themed frame', 'seasonal', 'frame', 1200, 'epic', true, '2025-02-01', '2025-02-14', '{"style": "valentine", "animated": true}', 55);
