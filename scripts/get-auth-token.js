/**
 * Quick script to get an auth token for Postman testing
 * Run: node scripts/get-auth-token.js
 */

const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = 'https://zkkvrlelruhxvzluduhk.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpra3ZybGVscnVoeHZ6bHVkdWhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5OTUyNzIsImV4cCI6MjA4MTU3MTI3Mn0.tyK_51VTQNY8yRbQaVSH8_7xn8Jybe5boujBbLRcEpg'

const supabase = createClient(supabaseUrl, supabaseKey)

async function getAuthToken() {
  console.log('🔐 Getting auth token for testing...\n')
  
  // Replace with your test user credentials
  const email = 'kamleshgchoudhary007@gmail.com'
  const password = 'YOUR_PASSWORD_HERE' // You need to provide this
  
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  
  if (error) {
    console.error('❌ Error:', error.message)
    console.log('\n💡 Make sure to update the password in this script!')
    return
  }
  
  console.log('✅ Successfully authenticated!')
  console.log('\n📋 Copy this token to your Postman environment:\n')
  console.log('─'.repeat(80))
  console.log(data.session.access_token)
  console.log('─'.repeat(80))
  console.log('\n📝 Token expires at:', new Date(data.session.expires_at * 1000).toLocaleString())
  console.log('\n🔧 To use in Postman:')
  console.log('1. Open Postman')
  console.log('2. Select "Daily Habit OS - Production" environment')
  console.log('3. Set auth_token variable to the token above')
  console.log('4. Run your collection!')
}

getAuthToken()
