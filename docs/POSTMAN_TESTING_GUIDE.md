# Postman Desktop App Testing Guide

## Setup Instructions

### 1. Install Postman Desktop App
Download from: https://www.postman.com/downloads/

### 2. Import the Collection

**Option A: Import from URL (Recommended)**
1. Open Postman Desktop
2. Click "Import" button
3. Select "Link" tab
4. Paste the collection URL from your Postman workspace
5. Click "Continue" and "Import"

**Option B: Create Collection Manually**
1. Click "New" → "Collection"
2. Name it "Daily Habit OS API"
3. Add requests as shown below

### 3. Create Environment

1. Click "Environments" in left sidebar
2. Click "+" to create new environment
3. Name it "Local Development"
4. Add variables:
   - `base_url` = `http://localhost:3000`
   - `auth_token` = `YOUR_TOKEN_HERE` (get from browser localStorage)

### 4. Get Your Auth Token

**From Browser Console:**
```javascript
// Open browser console (F12) on https://dailyhabitos.online
const authData = localStorage.getItem('sb-zkkvrlelruhxvzluduhk-auth-token');
if (authData) {
  const data = JSON.parse(authData);
  console.log('Access Token:', data.access_token);
  console.log('Expires at:', new Date(data.expires_at * 1000));
}
```

**Or use the helper script:**
```powershell
# PowerShell
.\scripts\get-auth-token.ps1
```

### 5. Configure Collection Authorization

1. Open your collection settings
2. Go to "Authorization" tab
3. Select "Bearer Token" type
4. Value: `{{auth_token}}`
5. This will apply to all requests in the collection

## API Endpoints to Test

### 1. Health Check (Public)
- **Method:** GET
- **URL:** `{{base_url}}/api/health`
- **Auth:** None
- **Expected:** 200 OK

### 2. Get Current User
- **Method:** GET
- **URL:** `{{base_url}}/api/auth/me`
- **Auth:** Bearer Token
- **Expected:** 200 OK with user data

### 3. Get Profile
- **Method:** GET
- **URL:** `{{base_url}}/api/profile`
- **Auth:** Bearer Token
- **Expected:** 200 OK with profile data

### 4. Get All Habits
- **Method:** GET
- **URL:** `{{base_url}}/api/habits`
- **Auth:** Bearer Token
- **Expected:** 200 OK with habits array

### 5. Create Habit
- **Method:** POST
- **URL:** `{{base_url}}/api/habits`
- **Auth:** Bearer Token
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
```json
{
  "name": "Morning Exercise",
  "description": "30 minutes of exercise every morning",
  "frequency": "daily",
  "category": "health",
  "target_days": [1, 2, 3, 4, 5, 6, 7]
}
```
- **Expected:** 201 Created

### 6. Get Rewards Balance
- **Method:** GET
- **URL:** `{{base_url}}/api/rewards/balance`
- **Auth:** Bearer Token
- **Expected:** 200 OK with coins/gems data

## Testing Workflow

1. **Start Local Server:**
   ```bash
   npm run dev
   ```

2. **Select Environment:**
   - Click environment dropdown (top right)
   - Select "Local Development"

3. **Run Requests:**
   - Click on each request
   - Click "Send" button
   - Verify response status and data

4. **Run Collection:**
   - Click "..." on collection
   - Select "Run collection"
   - Click "Run Daily Habit OS API"
   - View test results

## Troubleshooting

### 401 Unauthorized Error
- Token expired (tokens last 1 hour)
- Get fresh token from browser
- Update `auth_token` in environment

### Connection Refused
- Ensure dev server is running on port 3000
- Check `base_url` in environment

### CORS Errors
- Not applicable for localhost testing
- If testing production, use https://dailyhabitos.online

## Notes

- Tokens expire after 1 hour - refresh as needed
- Bearer token authentication is supported in both local and production
- The auth middleware automatically detects Bearer tokens in Authorization header
- For production testing, change `base_url` to `https://dailyhabitos.online`
