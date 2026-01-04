// Simple test script to verify behavior analytics API
// Run with: node test-behavior-analytics.js

const testUserId = '3f0b5f92-8e4c-47d8-820c-d9feabbf2992' // Updated user ID

async function testBehaviorAnalytics() {
  try {
    console.log('Testing Behavior Analytics API...')
    
    // Test GET endpoint
    console.log('\n1. Testing GET /api/admin/users/[userId]/behavior-analytics')
    const getResponse = await fetch(`http://localhost:3000/api/admin/users/${testUserId}/behavior-analytics`)
    console.log('Status:', getResponse.status)
    
    if (getResponse.ok) {
      const data = await getResponse.json()
      console.log('Response:', JSON.stringify(data, null, 2))
    } else {
      console.log('Error:', await getResponse.text())
    }
    
    // Test POST endpoint (recalculate)
    console.log('\n2. Testing POST /api/admin/users/[userId]/behavior-analytics')
    const postResponse = await fetch(`http://localhost:3000/api/admin/users/${testUserId}/behavior-analytics`, {
      method: 'POST'
    })
    console.log('Status:', postResponse.status)
    
    if (postResponse.ok) {
      const data = await postResponse.json()
      console.log('Response:', JSON.stringify(data, null, 2))
    } else {
      console.log('Error:', await postResponse.text())
    }
    
  } catch (error) {
    console.error('Test failed:', error.message)
  }
}

// Run the test
testBehaviorAnalytics()