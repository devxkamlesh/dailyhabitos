// Direct test email send (bypasses auth)
require('dotenv').config({ path: '.env.local' })

async function sendTestEmail() {
  const apiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Daily Habit OS <noreply@dailyhabitos.online>'
  
  // Replace with your actual email
  const toEmail = process.argv[2] || 'kamleshgchoudhary007@gmail.com'
  
  console.log('Sending test email...')
  console.log('From:', fromEmail)
  console.log('To:', toEmail)
  console.log('')
  
  try {
    const { Resend } = await import('resend')
    const resend = new Resend(apiKey)
    
    const result = await resend.emails.send({
      from: fromEmail,
      to: toEmail,
      subject: '✅ Email Test - Daily Habit OS',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px; margin: 0;">
          <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="width: 64px; height: 64px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
                <span style="font-size: 32px;">✉️</span>
              </div>
              <h1 style="margin: 0; font-size: 24px; color: #1d1d1f;">Email Test Successful!</h1>
            </div>
            
            <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.5; text-align: center;">
              Your email system is working correctly! This email was sent from your verified domain.
            </p>
            
            <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; margin: 24px 0;">
              <p style="margin: 0 0 8px; font-size: 14px; color: #1d1d1f; font-weight: 500;">Configuration</p>
              <p style="margin: 0; font-size: 13px; color: #6e6e73;">
                Provider: Resend<br>
                Domain: dailyhabitos.online (Verified ✅)<br>
                Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
              </p>
            </div>

            <a href="https://dailyhabitos.online" 
               style="display: block; text-align: center; background: #6366f1; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
              Visit Daily Habit OS
            </a>
            
            <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
            <p style="margin: 0; font-size: 12px; color: #86868b; text-align: center;">
              Daily Habit OS • <a href="https://dailyhabitos.online" style="color: #6366f1;">dailyhabitos.online</a>
            </p>
          </div>
        </body>
        </html>
      `
    })
    
    if (result.error) {
      console.error('❌ Failed to send email:', result.error)
    } else {
      console.log('✅ Email sent successfully!')
      console.log('Email ID:', result.data.id)
      console.log('')
      console.log('Check your inbox at:', toEmail)
      console.log('(Also check spam folder)')
    }
  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

console.log('=== Daily Habit OS - Email Test ===')
console.log('')

if (process.argv[2]) {
  sendTestEmail()
} else {
  console.log('Usage: node send-test-email.js your-email@gmail.com')
  console.log('')
  console.log('Example:')
  console.log('  node send-test-email.js john@example.com')
}
