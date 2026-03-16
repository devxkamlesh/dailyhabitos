/**
 * Test script for the test-email endpoint
 * Tests the fix that separates user.email from user_profile.display_name
 */

const BASE_URL = 'http://localhost:3000';

async function testEmailEndpoint() {
  console.log('🧪 Testing Admin Test Email Endpoint\n');
  console.log('=' .repeat(60));
  
  // Note: This test requires a valid admin auth token
  // You need to:
  // 1. Login as an admin user
  // 2. Get the auth token from browser cookies (sb-access-token)
  // 3. Set it as AUTH_TOKEN environment variable
  
  const authToken = process.env.AUTH_TOKEN;
  
  if (!authToken) {
    console.log('❌ ERROR: No AUTH_TOKEN environment variable set');
    console.log('\nTo run this test:');
    console.log('1. Login to the app as an admin user');
    console.log('2. Open DevTools → Application → Cookies');
    console.log('3. Copy the value of "sb-access-token"');
    console.log('4. Run: $env:AUTH_TOKEN="your-token-here"; node test-email-endpoint.js');
    process.exit(1);
  }
  
  console.log('✓ Auth token found');
  console.log('✓ Testing endpoint: POST /api/admin/notifications/test-email\n');
  
  try {
    const response = await fetch(`${BASE_URL}/api/admin/notifications/test-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
      },
      body: JSON.stringify({}),
    });
    
    const data = await response.json();
    
    console.log('Response Status:', response.status);
    console.log('Response Data:', JSON.stringify(data, null, 2));
    console.log('\n' + '='.repeat(60));
    
    // Test assertions
    const tests = [
      {
        name: 'Status code is 200',
        pass: response.status === 200,
      },
      {
        name: 'Response has success field',
        pass: data.hasOwnProperty('success'),
      },
      {
        name: 'Success is true',
        pass: data.success === true,
      },
      {
        name: 'Response includes email address',
        pass: data.hasOwnProperty('email') && typeof data.email === 'string',
      },
      {
        name: 'Email is valid format',
        pass: data.email && data.email.includes('@'),
      },
      {
        name: 'CRITICAL FIX: Endpoint works after separating queries',
        pass: response.status === 200 && data.success === true,
      },
    ];
    
    console.log('\n📊 Test Results:\n');
    let passed = 0;
    let failed = 0;
    
    tests.forEach(test => {
      if (test.pass) {
        console.log(`✅ PASS: ${test.name}`);
        passed++;
      } else {
        console.log(`❌ FAIL: ${test.name}`);
        failed++;
      }
    });
    
    console.log('\n' + '='.repeat(60));
    console.log(`\n📈 Summary: ${passed}/${tests.length} tests passed`);
    
    if (failed === 0) {
      console.log('\n🎉 All tests passed! The fix is working correctly.');
      console.log('\n✉️  Check your email inbox for the test email.');
      console.log(`   Email sent to: ${data.email}`);
    } else {
      console.log('\n⚠️  Some tests failed. Please review the output above.');
      process.exit(1);
    }
    
  } catch (error) {
    console.log('\n❌ ERROR:', error.message);
    console.log('\nMake sure:');
    console.log('1. The API server is running (npm run dev)');
    console.log('2. Your auth token is valid and not expired');
    console.log('3. You have admin privileges');
    process.exit(1);
  }
}

// Run the test
testEmailEndpoint();
