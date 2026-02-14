# MCP Servers Setup Guide for Daily Habit OS

**Model Context Protocol (MCP)** allows Kiro to access external tools and data sources directly from your IDE.

---

## 📋 Table of Contents

1. [What is MCP?](#what-is-mcp)
2. [Recommended MCP Servers](#recommended-mcp-servers)
3. [Setup Instructions](#setup-instructions)
4. [Configuration Examples](#configuration-examples)
5. [Testing MCP Servers](#testing-mcp-servers)
6. [Troubleshooting](#troubleshooting)

---

## What is MCP?

MCP (Model Context Protocol) enables Kiro to:
- Query your database directly
- Access GitHub repositories
- Search the web for documentation
- Perform file operations
- And more!

---

## Recommended MCP Servers

### Priority 1: Essential

#### 1. PostgreSQL/Supabase Server
**Use Case:** Direct database access for debugging and queries

**Benefits:**
- ✅ Query V3 schema tables
- ✅ Check user subscriptions
- ✅ Verify plan limits
- ✅ Debug data issues
- ✅ Run migrations

**Required:** Supabase connection string

---

#### 2. GitHub Server
**Use Case:** Repository management and deployment tracking

**Benefits:**
- ✅ Create/manage issues
- ✅ Check deployment status
- ✅ View commit history
- ✅ Manage pull requests

**Required:** GitHub Personal Access Token

---

### Priority 2: Helpful

#### 3. Brave Search Server
**Use Case:** Search documentation and error solutions

**Benefits:**
- ✅ Find Next.js documentation
- ✅ Search for error solutions
- ✅ Look up package documentation

**Required:** Brave Search API key (free tier available)

---

#### 4. Filesystem Server
**Use Case:** Enhanced file operations

**Benefits:**
- ✅ Better file management
- ✅ Batch operations
- ✅ File search

**Required:** Path to project directory

---

## Setup Instructions

### Step 1: Create MCP Configuration File

Create the file: `.kiro/settings/mcp.json` in your workspace

```bash
# In your project root
mkdir -p .kiro/settings
```

### Step 2: Get Required Credentials

#### For PostgreSQL/Supabase:

1. Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/settings/database
2. Copy the **Connection String** (URI format)
3. It looks like: `postgresql://postgres:[password]@[host]:5432/postgres`

#### For GitHub:

1. Go to: https://github.com/settings/tokens
2. Click **"Generate new token (classic)"**
3. Select scopes:
   - ✅ `repo` (Full control of private repositories)
   - ✅ `read:org` (Read org data)
4. Generate and copy the token

#### For Brave Search (Optional):

1. Go to: https://brave.com/search/api/
2. Sign up for free tier
3. Get your API key

### Step 3: Configure MCP Servers

Choose one of the configurations below based on what you need:

---

## Configuration Examples

### Option 1: PostgreSQL Only (Recommended to Start)

Create `.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres"
      },
      "disabled": false,
      "autoApprove": ["query", "list_tables", "describe_table"]
    }
  }
}
```

**Replace:**
- `YOUR_PASSWORD` - Your Supabase database password
- `YOUR_PROJECT` - Your Supabase project ID

---

### Option 2: PostgreSQL + GitHub

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres"
      },
      "disabled": false,
      "autoApprove": ["query", "list_tables", "describe_table"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_YOUR_TOKEN_HERE"
      },
      "disabled": false,
      "autoApprove": ["search_repositories", "get_file_contents"]
    }
  }
}
```

---

### Option 3: Full Setup (All Servers)

```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "POSTGRES_CONNECTION_STRING": "postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres"
      },
      "disabled": false,
      "autoApprove": ["query", "list_tables", "describe_table"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_YOUR_TOKEN_HERE"
      },
      "disabled": false,
      "autoApprove": ["search_repositories", "get_file_contents"]
    },
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-brave-search"],
      "env": {
        "BRAVE_API_KEY": "BSA_YOUR_KEY_HERE"
      },
      "disabled": false,
      "autoApprove": ["brave_web_search"]
    },
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "C:/Users/kamle/Desktop/tracker/dailyhabitos"
      ],
      "disabled": false,
      "autoApprove": ["read_file", "list_directory"]
    }
  }
}
```

---

## Testing MCP Servers

### After Configuration:

1. **Restart Kiro** (or reload window)
2. **Check MCP Status:**
   - Open Command Palette (Ctrl+Shift+P)
   - Search for "MCP"
   - Look for "MCP Server" view in sidebar

3. **Test PostgreSQL:**
   Ask Kiro: "List all tables in the database"

4. **Test GitHub:**
   Ask Kiro: "Show me recent commits in this repository"

5. **Test Brave Search:**
   Ask Kiro: "Search for Next.js 16 documentation"

---

## Example Queries You Can Ask

### With PostgreSQL MCP:

```
"Show me all users with active subscriptions"
"Count how many habits are in the database"
"List all subscription plans with their pricing"
"Show me the V3 schema for the habit table"
"Query users who signed up today"
```

### With GitHub MCP:

```
"Show me open issues in this repository"
"What was the last commit message?"
"List all branches"
"Show me the deployment status"
```

### With Brave Search MCP:

```
"Search for Supabase RLS policy examples"
"Find Next.js 16 migration guide"
"Look up Razorpay integration documentation"
```

---

## Troubleshooting

### Issue: "MCP server failed to start"

**Solution:**
1. Check if `npx` is available: `npx --version`
2. Check if Node.js is installed: `node --version`
3. Verify your credentials are correct
4. Check the MCP Server view for error messages

---

### Issue: "Connection string invalid"

**Solution:**
1. Go to Supabase Dashboard → Settings → Database
2. Copy the **Connection String** (not the pooler URL)
3. Make sure password is URL-encoded (no special characters)
4. Format: `postgresql://postgres:PASSWORD@HOST:5432/postgres`

---

### Issue: "GitHub token doesn't work"

**Solution:**
1. Make sure token has `repo` scope
2. Token should start with `ghp_` or `github_pat_`
3. Check token hasn't expired
4. Regenerate if needed

---

### Issue: "npx command not found"

**Solution:**
```powershell
# Reinstall npm globally
npm install -g npm@latest

# Or use full path
"command": "C:\\Program Files\\nodejs\\npx.cmd"
```

---

## Security Best Practices

### ⚠️ IMPORTANT:

1. **Never commit `.kiro/settings/mcp.json` to Git**
   ```bash
   # Add to .gitignore
   echo ".kiro/settings/mcp.json" >> .gitignore
   ```

2. **Use environment variables for sensitive data:**
   ```json
   {
     "env": {
       "POSTGRES_CONNECTION_STRING": "${SUPABASE_CONNECTION_STRING}"
     }
   }
   ```

3. **Limit autoApprove to safe operations**
   - ✅ Safe: `read_file`, `list_tables`, `query` (SELECT only)
   - ⚠️ Careful: `write_file`, `execute` (INSERT/UPDATE/DELETE)

4. **Use read-only database user for MCP**
   - Create a separate Supabase user with SELECT-only permissions

---

## Recommended Setup Order

### For Beginners:
1. Start with **PostgreSQL only**
2. Test with simple queries
3. Add GitHub when comfortable
4. Add others as needed

### For Advanced Users:
1. Set up all servers at once
2. Configure autoApprove carefully
3. Use environment variables
4. Create read-only DB user

---

## Benefits of Using MCP

### Before MCP:
- ❌ Switch to Supabase dashboard to check data
- ❌ Open GitHub in browser for issues
- ❌ Google for documentation
- ❌ Manual file operations

### After MCP:
- ✅ Query database directly in Kiro
- ✅ Manage GitHub from IDE
- ✅ Search docs without leaving
- ✅ Automated file operations

**Result:** 10x faster development workflow!

---

## Next Steps

1. **Choose a configuration** (start with Option 1)
2. **Get your credentials** (Supabase connection string)
3. **Create the config file** (`.kiro/settings/mcp.json`)
4. **Restart Kiro**
5. **Test with a simple query**

---

## Support

If you need help:
- Check Kiro MCP documentation
- Ask Kiro: "Help me debug MCP server connection"
- Check MCP Server view in sidebar for errors

---

**Ready to supercharge your development workflow? Start with PostgreSQL MCP server!** 🚀
