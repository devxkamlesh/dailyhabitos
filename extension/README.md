# Habitos Chrome Extension

A simple new tab page to track your daily habits directly from Chrome.

## Setup

1. Open `app.js` and update these values with your Supabase credentials:
   ```js
   const SUPABASE_URL = 'https://your-project.supabase.co'
   const SUPABASE_ANON_KEY = 'your-anon-key'
   const APP_URL = 'http://localhost:3000'  // or your production URL
   ```

2. Add icons to the `icons/` folder:
   - Open `icons/icons.html` in browser
   - Click "Download PNG" for each size (16, 48, 128)
   - Save them as `icon16.png`, `icon48.png`, `icon128.png`

## Installation

1. Open Chrome → `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select this `extension` folder

## Usage

1. Open a new tab
2. Enter your Habitos email and password
3. Your habits appear - click to complete them
4. Session is saved, no need to login again

## Features

- Login with same Habitos account
- View today's habits
- Complete habits directly from new tab
- Progress bar
- Dark mode support
- Simple Google-like design
