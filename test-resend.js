// Test Resend API configuration
require('dotenv').config({ path: '.env.local' })

async function testResend() {
  const apiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.RESEND_FROM_EMAIL
  
  console.log('=== Resend Configuration ===')
  console.log('API Key:', apiKey ? `${apiKey.substring(0, 8)}...` : 'NOT SET')
  console.log('From Email:', fromEmail || 'NOT SET')
  console.log('')
  
  if (!apiKey) {
    console.error('❌ RESEND_API_KEY is not set in .env.local')
    return
  }
  
  if (!apiKey.startsWith('re_')) {
    console.error('❌ RESEND_API_KEY format is invalid (should start with "re_")')
    return
  }
  
  console.log('✅ Configuration looks good')
  console.log('')
  console.log('Testing API connection...')
  
  try {
    const { Resend } = await import('resend')
    const resend = new Resend(apiKey)
    
    // Try to send a test email
    const result = await resend.emails.send({
      from: fromEmail || 'Daily Habit OS <onboarding@resend.dev>',
      to: 'test@example.com', // This will fail but we can see the error
      subject: 'Test',
      html: '<p>Test</p>'
    })
    
    console.log('✅ API connection successful!')
    console.log('Response:', result)
  } catch (error) {
    if (error.message.includes('Invalid email')) {
      console.log('✅ API key is valid (email validation error is expected)')
    } else if (error.message.includes('API key')) {
      console.error('❌ Invalid API key:', error.message)
    } else {
      console.error('❌ Error:', error.message)
    }
  }
}

testResend()
