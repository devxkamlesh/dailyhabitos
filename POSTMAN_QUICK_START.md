# Postman Desktop App - Quick Start

## 🚀 Quick Setup (5 minutes)

### Step 1: Get Your Auth Token
Open browser console (F12) on https://dailyhabitos.online and run:
```javascript
const authData = localStorage.getItem('sb-zkkvrlelruhxvzluduhk-auth-token');
const data = JSON.parse(authData);
console.log(data.access_token);
```
Copy the token that appears.

### Step 2: Open Postman Desktop
1. Download from https://www.postman.com/downloads/ (if not installed)
2. Open Postman Desktop app

### Step 3: Create Environment
1. Click "Environments" (left sidebar)
2. Click "+" button
3. Name: `Local Dev`
4. Add variables:
   - `base_url` → `http://localhost:3000`
   - `auth_token` → Paste your token from Step 1
5. Click "Save"
6. Select "Local Dev" from dropdown (top right)

### Step 4: Create Collection
1. Click "New" → "HTTP Request"
2. Configure:
   - Method: `GET`
   - URL: `{{base_url}}/api/auth/me`
   - Authorization tab → Type: `Bearer Token` → Token: `{{auth_token}}`
3. Click "Send"
4. You should see your user data! ✅

## 📋 Test All Endpoints

### Health Check (No Auth)
```
GET {{base_url}}/api/health
```

### Get Current User
```
GET {{base_url}}/api/auth/me
Authorization: Bearer {{auth_token}}
```

### Get Profile
```
GET {{base_url}}/api/profile
Authorization: Bearer {{auth_token}}
```

### Get Habits
```
GET {{base_url}}/api/habits
Authorization: Bearer {{auth_token}}
```

### Create Habit
```
POST {{base_url}}/api/habits
Authorization: Bearer {{auth_token}}
Content-Type: application/json

Body:
{
  "name": "Test Habit",
  "description": "Testing API",
  "frequency": "daily",
  "category": "health",
  "target_days": [1, 2, 3, 4, 5, 6, 7]
}
```

### Get Rewards
```
GET {{base_url}}/api/rewards/balance
Authorization: Bearer {{auth_token}}
```

## 🔧 Before Testing

Start your local server:
```bash
cd dailyhabitos
npm run dev
```

Server should be running on http://localhost:3000

## ⚠️ Troubleshooting

**401 Unauthorized?**
- Token expired (lasts 1 hour)
- Get fresh token from browser (Step 1)
- Update `auth_token` in environment

**Connection refused?**
- Make sure `npm run dev` is running
- Check server is on port 3000

**For Production Testing:**
- Change `base_url` to `https://dailyhabitos.online`
- Get fresh token from production site

## 📚 Full Documentation
See `docs/POSTMAN_TESTING_GUIDE.md` for complete details.
