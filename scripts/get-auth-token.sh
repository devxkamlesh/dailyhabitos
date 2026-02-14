#!/bin/bash
# Quick script to get auth token via Supabase Auth API
# Usage: ./scripts/get-auth-token.sh your-email@example.com your-password

EMAIL="${1:-kamleshgchoudhary007@gmail.com}"
PASSWORD="${2}"

if [ -z "$PASSWORD" ]; then
  echo "❌ Error: Password required"
  echo "Usage: ./scripts/get-auth-token.sh your-email@example.com your-password"
  exit 1
fi

echo "🔐 Getting auth token for $EMAIL..."
echo ""

RESPONSE=$(curl -s -X POST 'https://zkkvrlelruhxvzluduhk.supabase.co/auth/v1/token?grant_type=password' \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpra3ZybGVscnVoeHZ6bHVkdWhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5OTUyNzIsImV4cCI6MjA4MTU3MTI3Mn0.tyK_51VTQNY8yRbQaVSH8_7xn8Jybe5boujBbLRcEpg" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

# Check if we got an access_token
if echo "$RESPONSE" | grep -q "access_token"; then
  TOKEN=$(echo "$RESPONSE" | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)
  EXPIRES=$(echo "$RESPONSE" | grep -o '"expires_at":[0-9]*' | cut -d':' -f2)
  
  echo "✅ Successfully authenticated!"
  echo ""
  echo "📋 Copy this token to your Postman environment:"
  echo "────────────────────────────────────────────────────────────────────────────────"
  echo "$TOKEN"
  echo "────────────────────────────────────────────────────────────────────────────────"
  echo ""
  echo "📝 Token expires at: $(date -d @$EXPIRES 2>/dev/null || date -r $EXPIRES 2>/dev/null)"
  echo ""
  echo "🔧 To use in Postman:"
  echo "1. Open Postman"
  echo "2. Select 'Daily Habit OS - Production' environment"
  echo "3. Set auth_token variable to the token above"
  echo "4. Run your collection!"
else
  echo "❌ Authentication failed!"
  echo ""
  echo "Response:"
  echo "$RESPONSE"
fi
