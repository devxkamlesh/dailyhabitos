# API Playground - Complete User Guide
**How to Use the API Testing Interface**

---

## 🎯 Quick Start

### Accessing the API Playground

1. **Login** to your admin account
2. Navigate to **Admin Panel** → **Super Admin** → **API Playground**
3. URL: `https://dailyhabitos.online/admin/super-admin/developer-tools/api-playground`

---

## 📖 Interface Overview

The API Playground has 3 main sections:

```
┌─────────────┬──────────────────────┬──────────────────────┐
│             │                      │                      │
│ Collections │  Request Builder     │  Response Viewer     │
│  Sidebar    │                      │                      │
│             │  - Method & URL      │  - Status & Time     │
│ - Folders   │  - Params/Headers    │  - Body/Headers      │
│ - Requests  │  - Body/Auth         │  - Raw Data          │
│ - History   │  - Send Button       │                      │
│             │                      │                      │
└─────────────┴──────────────────────┴──────────────────────┘
```

---

## 🚀 Basic Usage Examples

### Example 1: Simple GET Request

**Goal:** Fetch list of users

**Steps:**
1. Select **GET** from method dropdown
2. Enter URL: `https://dailyhabitos.online/api/users`
3. Click **Send** button
4. View response in the right panel

**Result:**
```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "John Doe", "email": "john@example.com" },
    { "id": 2, "name": "Jane Smith", "email": "jane@example.com" }
  ]
}
```

---

### Example 2: GET Request with Query Parameters

**Goal:** Search users by name

**Steps:**
1. Select **GET** method
2. Enter URL: `https://dailyhabitos.online/api/users`
3. Click **Params** tab
4. Add parameters:
   - Key: `search` → Value: `john`
   - Key: `limit` → Value: `10`
5. Click **Send**

**Generated URL:**
```
https://dailyhabitos.online/api/users?search=john&limit=10
```

**Result:**
```json
{
  "success": true,
  "data": [
    { "id": 1, "name": "John Doe", "email": "john@example.com" }
  ],
  "total": 1
}
```

---

### Example 3: POST Request with JSON Body

**Goal:** Create a new user

**Steps:**
1. Select **POST** method
2. Enter URL: `https://dailyhabitos.online/api/users`
3. Click **Body** tab
4. Select **JSON** type
5. Enter JSON data:
```json
{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "role": "user"
}
```
6. Click **Send**

**Result:**
```json
{
  "success": true,
  "data": {
    "id": 3,
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "role": "user",
    "created_at": "2026-01-23T20:30:00Z"
  },
  "message": "User created successfully"
}
```

---

### Example 4: Authenticated Request (Bearer Token)

**Goal:** Get current user profile (requires authentication)

**Steps:**
1. Select **GET** method
2. Enter URL: `https://dailyhabitos.online/api/profile`
3. Click **Auth** tab
4. Select **Bearer** from dropdown
5. Enter your token:
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```
6. Click **Send**

**What happens:**
- Automatically adds header: `Authorization: Bearer YOUR_TOKEN`

**Result:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "admin"
  }
}
```

---

### Example 5: PUT Request to Update Data

**Goal:** Update user information

**Steps:**
1. Select **PUT** method
2. Enter URL: `https://dailyhabitos.online/api/users/1`
3. Click **Auth** tab → Add Bearer token
4. Click **Body** tab → Select **JSON**
5. Enter update data:
```json
{
  "name": "John Updated",
  "email": "john.updated@example.com"
}
```
6. Click **Send**

**Result:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Updated",
    "email": "john.updated@example.com",
    "updated_at": "2026-01-23T20:35:00Z"
  },
  "message": "User updated successfully"
}
```

---

### Example 6: DELETE Request

**Goal:** Delete a user

**Steps:**
1. Select **DELETE** method
2. Enter URL: `https://dailyhabitos.online/api/users/3`
3. Click **Auth** tab → Add Bearer token
4. Click **Send**

**Result:**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

## 🔧 Advanced Features

### Using Custom Headers

**Use Case:** Send custom headers for API versioning or tracking

**Steps:**
1. Click **Headers** tab
2. Add headers:
   - Key: `X-API-Version` → Value: `v2`
   - Key: `X-Request-ID` → Value: `abc-123`
   - Key: `Content-Type` → Value: `application/json`
3. Click **Send**

**What happens:**
```http
GET /api/users HTTP/1.1
Host: dailyhabitos.online
X-API-Version: v2
X-Request-ID: abc-123
Content-Type: application/json
```

---

### Using Environments

**Use Case:** Switch between Development, Staging, and Production

**Setup:**
1. Click environment dropdown (top of request builder)
2. Select **Development**
3. Use variables in URL: `{{baseUrl}}/api/users`

**Environment Variables:**
- **Development:** `baseUrl = http://localhost:3000`
- **Staging:** `baseUrl = https://staging.dailyhabitos.online`
- **Production:** `baseUrl = https://dailyhabitos.online`

**Result:**
- Development: `http://localhost:3000/api/users`
- Production: `https://dailyhabitos.online/api/users`

---

### Saving Requests to Collections

**Use Case:** Save frequently used requests

**Steps:**
1. Configure your request (method, URL, params, etc.)
2. Click **Save** button (💾 icon)
3. Enter request name: "Get All Users"
4. Select collection: "User API"
5. Click **Save**

**Access Saved Request:**
1. Go to Collections sidebar
2. Expand "User API" folder
3. Click "Get All Users"
4. Request loads automatically

---

### Generating Code Snippets

**Use Case:** Export request as code for your application

**Steps:**
1. Configure your request
2. Click **Code** button (</> icon)
3. Select language from dropdown:
   - cURL
   - JavaScript
   - Python
   - PHP
   - Go
   - Ruby
4. Click **Copy Code**
5. Paste into your application

**Example Output (JavaScript):**
```javascript
fetch('https://dailyhabitos.online/api/users', {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN',
  },
})
.then(res => res.json())
.then(data => console.log(data))
```

**Example Output (Python):**
```python
import requests

response = requests.get('https://dailyhabitos.online/api/users',
  headers={
    'Content-Type': 'application/json',
    'Authorization': f'Bearer YOUR_TOKEN',
  },
)
print(response.json())
```

---

## 📊 Understanding Responses

### Response Status Codes

**Color Coding:**
- 🟢 **Green (200-299):** Success
  - 200 OK - Request successful
  - 201 Created - Resource created
  - 204 No Content - Success, no data returned

- 🟡 **Amber (300-399):** Redirection
  - 301 Moved Permanently
  - 302 Found
  - 304 Not Modified

- 🔴 **Red (400-499):** Client Error
  - 400 Bad Request - Invalid data
  - 401 Unauthorized - Missing/invalid auth
  - 403 Forbidden - No permission
  - 404 Not Found - Resource doesn't exist
  - 422 Unprocessable Entity - Validation failed

- 🔴 **Red (500-599):** Server Error
  - 500 Internal Server Error
  - 502 Bad Gateway
  - 503 Service Unavailable

### Response Metrics

**Time:** How long the request took
- < 100ms: Excellent ⚡
- 100-500ms: Good ✅
- 500ms-1s: Acceptable ⚠️
- > 1s: Slow 🐌

**Size:** Response payload size
- < 10 KB: Small
- 10-100 KB: Medium
- > 100 KB: Large

---

## 🎓 Real-World Use Cases

### Use Case 1: Testing User Registration

**Scenario:** Test the signup API

```
Method: POST
URL: https://dailyhabitos.online/api/auth/signup
Body (JSON):
{
  "email": "newuser@example.com",
  "password": "SecurePass123!",
  "display_name": "New User"
}
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "newuser@example.com",
      "display_name": "New User"
    },
    "session": {
      "access_token": "eyJhbGc...",
      "refresh_token": "eyJhbGc..."
    }
  }
}
```

---

### Use Case 2: Testing Login

**Scenario:** Test user authentication

```
Method: POST
URL: https://dailyhabitos.online/api/auth/login
Body (JSON):
{
  "email": "user@example.com",
  "password": "MyPassword123!"
}
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "access_token": "eyJhbGc...",
    "refresh_token": "eyJhbGc...",
    "user": {
      "id": "uuid",
      "email": "user@example.com"
    }
  }
}
```

**Next Step:** Copy the `access_token` and use it in Auth tab for authenticated requests

---

### Use Case 3: Testing Habit Creation

**Scenario:** Create a new habit

```
Method: POST
URL: https://dailyhabitos.online/api/habits
Auth: Bearer YOUR_ACCESS_TOKEN
Body (JSON):
{
  "name": "Morning Exercise",
  "description": "30 minutes of cardio",
  "frequency": "daily",
  "target": 1,
  "icon": "dumbbell",
  "color": "#10b981"
}
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Morning Exercise",
    "description": "30 minutes of cardio",
    "frequency": "daily",
    "target": 1,
    "icon": "dumbbell",
    "color": "#10b981",
    "created_at": "2026-01-23T20:40:00Z"
  }
}
```

---

### Use Case 4: Testing Habit Completion

**Scenario:** Mark habit as completed

```
Method: POST
URL: https://dailyhabitos.online/api/habits/HABIT_ID/complete
Auth: Bearer YOUR_ACCESS_TOKEN
Body (JSON):
{
  "completed_at": "2026-01-23T08:00:00Z",
  "notes": "Felt great today!"
}
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "completion_id": "uuid",
    "habit_id": "uuid",
    "completed_at": "2026-01-23T08:00:00Z",
    "xp_earned": 10,
    "coins_earned": 5,
    "streak_updated": true,
    "current_streak": 7
  }
}
```

---

### Use Case 5: Testing Pagination

**Scenario:** Get paginated list of habits

```
Method: GET
URL: https://dailyhabitos.online/api/habits
Auth: Bearer YOUR_ACCESS_TOKEN
Params:
- page: 1
- limit: 10
- sort: created_at
- order: desc
```

**Expected Response:**
```json
{
  "success": true,
  "data": [
    { "id": "1", "name": "Morning Exercise", ... },
    { "id": "2", "name": "Read Book", ... }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

---

## 🔍 Troubleshooting

### Problem: 401 Unauthorized

**Cause:** Missing or invalid authentication token

**Solution:**
1. Go to **Auth** tab
2. Select **Bearer**
3. Enter valid access token
4. Try request again

---

### Problem: 400 Bad Request

**Cause:** Invalid request data

**Solution:**
1. Check **Body** tab
2. Verify JSON syntax (use JSON validator)
3. Check required fields
4. Verify data types (string, number, boolean)

**Example Fix:**
```json
// ❌ Wrong
{
  "age": "25"  // Should be number, not string
}

// ✅ Correct
{
  "age": 25
}
```

---

### Problem: 404 Not Found

**Cause:** Incorrect URL or resource doesn't exist

**Solution:**
1. Check URL spelling
2. Verify resource ID exists
3. Check API documentation for correct endpoint

---

### Problem: 500 Internal Server Error

**Cause:** Server-side error

**Solution:**
1. Check server logs
2. Verify database connection
3. Contact backend team
4. Try again later

---

## 💡 Pro Tips

### Tip 1: Use Collections for Organization
- Create folders for different API sections (Users, Habits, Auth)
- Save common requests
- Share collections with team

### Tip 2: Use Environments for Different Stages
- Development: Test locally
- Staging: Test before production
- Production: Test live API

### Tip 3: Use Variables for Reusability
- `{{baseUrl}}` instead of full URL
- `{{userId}}` for dynamic IDs
- `{{token}}` for auth tokens

### Tip 4: Check Response Time
- Optimize slow endpoints (> 1s)
- Monitor performance
- Identify bottlenecks

### Tip 5: Save Successful Requests
- Build a library of working requests
- Use as templates
- Speed up testing

### Tip 6: Use Code Generator
- Export to your programming language
- Copy-paste into application
- Saves time writing code

### Tip 7: Test Error Cases
- Test with invalid data
- Test without authentication
- Test with wrong IDs
- Verify error messages

---

## 📚 Common API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh token

### Users
- `GET /api/users` - List users
- `GET /api/users/:id` - Get user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Habits
- `GET /api/habits` - List habits
- `POST /api/habits` - Create habit
- `GET /api/habits/:id` - Get habit
- `PUT /api/habits/:id` - Update habit
- `DELETE /api/habits/:id` - Delete habit
- `POST /api/habits/:id/complete` - Complete habit

### Profile
- `GET /api/profile` - Get current user profile
- `PUT /api/profile` - Update profile
- `GET /api/profile/stats` - Get user statistics

---

## 🎯 Quick Reference

### Keyboard Shortcuts (Coming Soon)
- `Ctrl/Cmd + Enter` - Send request
- `Ctrl/Cmd + S` - Save request
- `Ctrl/Cmd + K` - Open code generator
- `Ctrl/Cmd + /` - Toggle sidebar

### HTTP Methods Quick Guide
- **GET** - Retrieve data (no body)
- **POST** - Create new resource (with body)
- **PUT** - Update entire resource (with body)
- **PATCH** - Update partial resource (with body)
- **DELETE** - Remove resource (no body)

### Content Types
- `application/json` - JSON data
- `application/x-www-form-urlencoded` - Form data
- `multipart/form-data` - File upload
- `text/plain` - Plain text
- `application/xml` - XML data

---

## 🆘 Need Help?

- **Documentation:** Check API documentation
- **Support:** Contact dev team
- **Issues:** Report bugs on GitHub
- **Questions:** Ask in team chat

---

**Last Updated:** January 23, 2026  
**Version:** 1.0  
**Status:** Production Ready
