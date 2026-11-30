import assert from 'node:assert';

const BASE_URL = 'http://localhost:5000/api';

async function testApi() {
  console.log('🧪 Starting BuildPulse MERN API & Auth Integration Tests...\n');

  // 1. Health Endpoint
  console.log('1️⃣ Testing Public Health Endpoint...');
  const healthRes = await fetch(`${BASE_URL}/health`);
  assert.strictEqual(healthRes.status, 200);
  const healthData = await healthRes.json();
  assert.strictEqual(healthData.status, 'ok');
  console.log('   ✅ Health endpoint OK');

  // 2. Admin Login
  console.log('\n2️⃣ Testing Admin Authentication...');
  const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@buildpulse.io', password: 'adminpassword123' })
  });
  assert.strictEqual(adminLoginRes.status, 200);
  const adminData = await adminLoginRes.json();
  assert.strictEqual(adminData.success, true);
  assert.ok(adminData.token);
  assert.strictEqual(adminData.user.role, 'admin');
  const adminToken = adminData.token;
  console.log('   ✅ Admin login successful, JWT generated');

  // 3. Viewer Login
  console.log('\n3️⃣ Testing Viewer Authentication...');
  const viewerLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'viewer@buildpulse.io', password: 'viewerpassword123' })
  });
  assert.strictEqual(viewerLoginRes.status, 200);
  const viewerData = await viewerLoginRes.json();
  assert.strictEqual(viewerData.user.role, 'viewer');
  const viewerToken = viewerData.token;
  console.log('   ✅ Viewer login successful, JWT generated');

  // 4. Protected Route: Get Services with Admin Token
  console.log('\n4️⃣ Testing Services List with Auth...');
  const servicesRes = await fetch(`${BASE_URL}/services`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.strictEqual(servicesRes.status, 200);
  const servicesData = await servicesRes.json();
  assert.strictEqual(servicesData.success, true);
  console.log(`   ✅ Successfully retrieved ${servicesData.count} monitored services`);

  // 5. Protected Route: Unauthenticated Access Guard
  console.log('\n5️⃣ Testing Protected Route without Token (Expected 401)...');
  const unauthorizedRes = await fetch(`${BASE_URL}/services`);
  assert.strictEqual(unauthorizedRes.status, 401);
  console.log('   ✅ Unauthorized request correctly blocked with 401');

  // 6. RBAC Guard: Viewer attempting Admin Action (Expected 403)
  console.log('\n6️⃣ Testing RBAC Authorization Guard (Viewer trying to create service, expected 403)...');
  const forbiddenRes = await fetch(`${BASE_URL}/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${viewerToken}`
    },
    body: JSON.stringify({
      serviceId: 'unauthorized-service',
      name: 'Hack Attempt',
      url: 'http://hack.test'
    })
  });
  assert.strictEqual(forbiddenRes.status, 403);
  console.log('   ✅ Viewer prohibited from admin actions with 403 Forbidden');

  // 7. Stats Endpoint
  console.log('\n7️⃣ Testing Dashboard Stats...');
  const statsRes = await fetch(`${BASE_URL}/history/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.strictEqual(statsRes.status, 200);
  const statsData = await statsRes.json();
  assert.strictEqual(statsData.success, true);
  console.log('   ✅ Stats retrieved:', JSON.stringify(statsData.stats));

  // 8. RBAC Guard: Viewer restricted from viewing settings (Expected 403)
  console.log('\n8️⃣ Testing Settings Access Restriction for Viewer (Expected 403 Forbidden)...');
  const viewerSettingsRes = await fetch(`${BASE_URL}/settings`, {
    headers: { Authorization: `Bearer ${viewerToken}` }
  });
  assert.strictEqual(viewerSettingsRes.status, 403, 'Viewer must be denied access to settings');
  console.log('   ✅ Viewer prohibited from viewing settings (403 Forbidden)');

  // Admin access to settings (Expected 200)
  const adminSettingsRes = await fetch(`${BASE_URL}/settings`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.strictEqual(adminSettingsRes.status, 200, 'Admin must be able to view settings');
  const adminSettingsData = await adminSettingsRes.json();
  assert.strictEqual(adminSettingsData.success, true);
  console.log('   ✅ Admin successfully retrieved settings (200 OK)');

  console.log('\n🎉 ALL 8 INTEGRATION TESTS PASSED SUCCESSFULLY!\n');
}

testApi().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
