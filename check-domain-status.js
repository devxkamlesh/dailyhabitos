// Check domain verification status in Resend
require('dotenv').config({ path: '.env.local' })

async function checkDomainStatus() {
  const apiKey = process.env.RESEND_API_KEY
  
  console.log('Checking domain status in Resend...\n')
  
  try {
    const response = await fetch('https://api.resend.com/domains', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    })
    
    const data = await response.json()
    
    if (data.data) {
      console.log('Domains in your Resend account:\n')
      data.data.forEach(domain => {
        console.log(`Domain: ${domain.name}`)
        console.log(`Status: ${domain.status}`)
        console.log(`Region: ${domain.region}`)
        console.log(`Created: ${domain.created_at}`)
        console.log(`Records:`)
        if (domain.records) {
          domain.records.forEach(record => {
            console.log(`  - ${record.record}: ${record.status}`)
          })
        }
        console.log('')
      })
    } else {
      console.log('Response:', data)
    }
  } catch (error) {
    console.error('Error:', error.message)
  }
}

checkDomainStatus()
