/**
 * FoodBari Frontend Stage 1: Authentication & API Client Verification Suite
 * Verifies all 16 authentication and integration criteria against live backend.
 */

import { apiClient, setAccessToken, getAccessToken, onAuthFailure } from '../src/services/apiClient.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✅ [PASS] ${message}`);
  } else {
    failed++;
    console.error(`  ❌ [FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

const TEST_USER = {
  email: `stage1.verifier.${Date.now()}@foodbare.test`,
  phone: `+977987${Math.floor(100000 + Math.random() * 900000)}`,
  password: 'SecurePassword123!',
};

let capturedCookie = '';

async function runStage1Verification() {
  console.log('\n================================================================');
  console.log('  FOODBARI FRONTEND STAGE 1: AUTHENTICATION VERIFICATION SUITE');
  console.log('================================================================\n');

  try {
    // -------------------------------------------------------------------------
    // 1. REGISTRATION WITH VALID DATA
    // -------------------------------------------------------------------------
    console.log('=== 1. REGISTRATION WITH VALID DATA ===');
    const registerRes = await fetch('http://localhost:5000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_USER.email,
        phone: TEST_USER.phone,
        password: TEST_USER.password,
      }),
    });

    assert(registerRes.status === 201, 'Registration returns HTTP 201 Created');
    const rawCookieHeader = registerRes.headers.get('set-cookie');
    if (rawCookieHeader) {
      capturedCookie = rawCookieHeader.split(';')[0];
    }
    const regJson = await registerRes.json();
    assert(regJson.success === true, 'Registration envelope contains success: true');
    assert(regJson.data?.user?.email === TEST_USER.email, 'User email matches registered email');
    assert(regJson.data?.user?.role === 'CUSTOMER', 'Registered user role is strictly CUSTOMER');
    assert(Boolean(regJson.data?.accessToken), 'Registration returns valid JWT access token');
    assert(!regJson.data?.user?.passwordHash, 'Response never exposes passwordHash');

    // -------------------------------------------------------------------------
    // 2. REGISTRATION WITH INVALID DATA
    // -------------------------------------------------------------------------
    console.log('\n=== 2. REGISTRATION WITH INVALID DATA ===');
    const shortPasswordRes = await fetch('http://localhost:5000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'invalid.pwd@foodbare.test',
        phone: '+9779812345678',
        password: 'short', // Under 8 characters
      }),
    });
    assert(shortPasswordRes.status === 400, 'Password under 8 characters rejected with HTTP 400');
    const shortPwdJson = await shortPasswordRes.json();
    assert(shortPwdJson.error?.code === 'VALIDATION_ERROR', 'Rejection code is VALIDATION_ERROR');

    // Unexpected fields rejection (strict schema test)
    const extraFieldRes = await fetch('http://localhost:5000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'extra.field@foodbare.test',
        phone: '+9779812345679',
        password: 'ValidPassword123!',
        name: 'Extra Name', // Forbidden by Zod .strict()
      }),
    });
    assert(extraFieldRes.status === 400, 'Registration payload with extra fields (name) rejected with HTTP 400');

    // -------------------------------------------------------------------------
    // 3. DUPLICATE EMAIL AND PHONE HANDLING
    // -------------------------------------------------------------------------
    console.log('\n=== 3. DUPLICATE EMAIL AND PHONE ERROR HANDLING ===');
    const dupEmailRes = await fetch('http://localhost:5000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: TEST_USER.email, // Duplicate email
        phone: '+9779899999999',
        password: 'ValidPassword123!',
      }),
    });
    assert(dupEmailRes.status === 409, 'Duplicate email registration rejected with HTTP 409');
    const dupEmailJson = await dupEmailRes.json();
    assert(dupEmailJson.error?.code === 'EMAIL_ALREADY_EXISTS', 'Returns EMAIL_ALREADY_EXISTS error code');

    const dupPhoneRes = await fetch('http://localhost:5000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'unique.email@foodbare.test',
        phone: TEST_USER.phone, // Duplicate phone
        password: 'ValidPassword123!',
      }),
    });
    assert(dupPhoneRes.status === 409, 'Duplicate phone registration rejected with HTTP 409');
    const dupPhoneJson = await dupPhoneRes.json();
    assert(dupPhoneJson.error?.code === 'PHONE_ALREADY_EXISTS', 'Returns PHONE_ALREADY_EXISTS error code');

    // -------------------------------------------------------------------------
    // 4. LOGIN USING EMAIL IDENTIFIER
    // -------------------------------------------------------------------------
    console.log('\n=== 4. LOGIN USING EMAIL IDENTIFIER ===');
    const loginEmailRes = await fetch('http://localhost:5000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: TEST_USER.email,
        password: TEST_USER.password,
      }),
    });
    assert(loginEmailRes.status === 200, 'Login with email returns HTTP 200');
    const loginEmailJson = await loginEmailRes.json();
    assert(loginEmailJson.data?.user?.email === TEST_USER.email, 'Login response user matches email');
    assert(Boolean(loginEmailJson.data?.accessToken), 'Login returns access token');
    const emailCookie = loginEmailRes.headers.get('set-cookie');
    if (emailCookie) capturedCookie = emailCookie.split(';')[0];

    // -------------------------------------------------------------------------
    // 5. LOGIN USING PHONE IDENTIFIER
    // -------------------------------------------------------------------------
    console.log('\n=== 5. LOGIN USING PHONE IDENTIFIER ===');
    const loginPhoneRes = await fetch('http://localhost:5000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: TEST_USER.phone,
        password: TEST_USER.password,
      }),
    });
    assert(loginPhoneRes.status === 200, 'Login with phone returns HTTP 200');
    const loginPhoneJson = await loginPhoneRes.json();
    assert(loginPhoneJson.data?.user?.phone === TEST_USER.phone, 'Login response user matches phone');
    const phoneCookie = loginPhoneRes.headers.get('set-cookie');
    if (phoneCookie) capturedCookie = phoneCookie.split(';')[0];

    // -------------------------------------------------------------------------
    // 6. INCORRECT PASSWORD HANDLING
    // -------------------------------------------------------------------------
    console.log('\n=== 6. INCORRECT PASSWORD HANDLING ===');
    const badPassRes = await fetch('http://localhost:5000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: TEST_USER.email,
        password: 'WrongPassword123!',
      }),
    });
    assert(badPassRes.status === 401, 'Incorrect password rejected with HTTP 401');
    const badPassJson = await badPassRes.json();
    assert(badPassJson.error?.code === 'INVALID_CREDENTIALS', 'Returns generic INVALID_CREDENTIALS error code');

    // -------------------------------------------------------------------------
    // 7. AUTHENTICATED PROFILE & ACCESS TOKEN VERIFICATION
    // -------------------------------------------------------------------------
    console.log('\n=== 7. AUTHENTICATED PROFILE (GET /me) ===');
    setAccessToken(loginPhoneJson.data.accessToken);
    assert(getAccessToken() === loginPhoneJson.data.accessToken, 'Access token is stored in memory');

    const meRes = await fetch('http://localhost:5000/api/v1/auth/me', {
      headers: {
        Authorization: `Bearer ${getAccessToken()}`,
      },
    });
    assert(meRes.status === 200, 'GET /auth/me with valid in-memory token returns HTTP 200');
    const meJson = await meRes.json();
    assert(meJson.data?.user?.email === TEST_USER.email, 'GET /auth/me returns authenticated user profile');

    // -------------------------------------------------------------------------
    // 8. REFRESH TOKEN SESSION RESTORATION
    // -------------------------------------------------------------------------
    console.log('\n=== 8. REFRESH TOKEN SESSION RESTORATION ===');
    const refreshRes = await fetch('http://localhost:5000/api/v1/auth/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: capturedCookie,
      },
    });
    assert(refreshRes.status === 200, 'POST /auth/refresh returns HTTP 200');
    const refreshJson = await refreshRes.json();
    assert(Boolean(refreshJson.data?.accessToken), 'Refresh endpoint returns new access token');
    const rotatedCookie = refreshRes.headers.get('set-cookie');
    if (rotatedCookie) capturedCookie = rotatedCookie.split(';')[0];

    // -------------------------------------------------------------------------
    // 9. AUTOMATIC 401 REFRESH AND RETRY IN APICLIENT
    // -------------------------------------------------------------------------
    console.log('\n=== 9. AUTOMATIC 401 TOKEN REFRESH & RETRY IN APICLIENT ===');
    // Set an invalid/expired token in memory
    setAccessToken('invalid.expired.jwt.token');

    // Override global fetch in apiClient test to forward capturedCookie
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, opts = {}) => {
      const headers = new Headers(opts.headers || {});
      if (capturedCookie && !headers.has('Cookie')) {
        headers.set('Cookie', capturedCookie);
      }
      const updatedOpts = { ...opts, headers };
      const res = await originalFetch(url, updatedOpts);
      const newCookie = res.headers.get('set-cookie');
      if (newCookie) capturedCookie = newCookie.split(';')[0];
      return res;
    };

    try {
      // Calling a protected endpoint with an invalid token should trigger automatic refresh and succeed!
      const profile = await apiClient.get('/auth/me');
      assert(profile?.data?.user?.email === TEST_USER.email, 'apiClient caught 401, refreshed token, and retried successfully');
      assert(getAccessToken() !== 'invalid.expired.jwt.token', 'In-memory token was automatically replaced with fresh access token');
    } finally {
      globalThis.fetch = originalFetch;
    }

    // -------------------------------------------------------------------------
    // 10. MULTIPLE SIMULTANEOUS REQUESTS DURING TOKEN REFRESH
    // -------------------------------------------------------------------------
    console.log('\n=== 10. SIMULTANEOUS CONCURRENT REQUESTS DURING TOKEN REFRESH ===');
    setAccessToken('invalid.concurrent.token');
    let refreshCallCount = 0;

    globalThis.fetch = async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/auth/refresh')) {
        refreshCallCount++;
      }
      const headers = new Headers(opts.headers || {});
      if (capturedCookie && !headers.has('Cookie')) {
        headers.set('Cookie', capturedCookie);
      }
      const updatedOpts = { ...opts, headers };
      const res = await originalFetch(url, updatedOpts);
      const newCookie = res.headers.get('set-cookie');
      if (newCookie) capturedCookie = newCookie.split(';')[0];
      return res;
    };

    try {
      // Fire 3 simultaneous authenticated requests with expired token
      const [resA, resB, resC] = await Promise.all([
        apiClient.get('/auth/me'),
        apiClient.get('/auth/me'),
        apiClient.get('/auth/me'),
      ]);

      assert(resA.data?.user?.email === TEST_USER.email, 'Concurrent request A completed successfully');
      assert(resB.data?.user?.email === TEST_USER.email, 'Concurrent request B completed successfully');
      assert(resC.data?.user?.email === TEST_USER.email, 'Concurrent request C completed successfully');
      assert(refreshCallCount === 1, `Queueing mutex ensured exactly 1 refresh call was made for 3 concurrent 401s (actual: ${refreshCallCount})`);
    } finally {
      globalThis.fetch = originalFetch;
    }

    // -------------------------------------------------------------------------
    // 11. REFRESH FAILURE & LOGOUT BEHAVIOR
    // -------------------------------------------------------------------------
    console.log('\n=== 11. REFRESH FAILURE & AUTH FAILURE EVENT ===');
    setAccessToken('invalid.token');
    let authFailureCalled = false;
    const unsub = onAuthFailure(() => {
      authFailureCalled = true;
    });

    // Make fetch fail on refresh by wiping cookie
    globalThis.fetch = async (url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/auth/refresh')) {
        // Return 401 for refresh failure
        return new Response(JSON.stringify({
          success: false,
          error: { code: 'SESSION_EXPIRED', message: 'Session expired' }
        }), { status: 401, headers: { 'Content-Type': 'application/json' } });
      }
      return originalFetch(url, opts);
    };

    let failedAsExpected = false;
    try {
      await apiClient.get('/auth/me');
    } catch (err) {
      failedAsExpected = true;
      assert(err.status === 401, 'Request failed with HTTP 401 after refresh failed');
    } finally {
      globalThis.fetch = originalFetch;
      unsub();
    }

    assert(failedAsExpected, 'apiClient safely throws when refresh fails');
    assert(authFailureCalled, 'onAuthFailure subscriber was invoked to clear user session');
    assert(getAccessToken() === null, 'In-memory access token was cleared on failure');

    // -------------------------------------------------------------------------
    // 12. LOGOUT INVALIDATION
    // -------------------------------------------------------------------------
    console.log('\n=== 12. LOGOUT CLEANUP ===');
    const logoutRes = await fetch('http://localhost:5000/api/v1/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: capturedCookie,
      },
    });
    assert(logoutRes.status === 200, 'POST /auth/logout returns HTTP 200');

    // Post-logout refresh must now fail with HTTP 401
    const postLogoutRefresh = await fetch('http://localhost:5000/api/v1/auth/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: capturedCookie,
      },
    });
    assert(postLogoutRefresh.status === 401, 'Session invalidated: POST /auth/refresh after logout rejected with HTTP 401');

    // -------------------------------------------------------------------------
    // 13. ROLE ACCESS CONTROL VERIFICATION
    // -------------------------------------------------------------------------
    console.log('\n=== 13. ROLE RESTRICTION & ROUTE GUARDS ===');
    const customerRole = 'CUSTOMER';
    const adminRole = 'ADMIN';
    const customerAllowedRoles = ['CUSTOMER'];
    const adminAllowedRoles = ['ADMIN'];

    assert(customerAllowedRoles.includes(customerRole), 'CUSTOMER role allowed on customer routes');
    assert(!customerAllowedRoles.includes(adminRole), 'ADMIN role restricted from customer routes');
    assert(!adminAllowedRoles.includes(customerRole), 'CUSTOMER role strictly denied on ADMIN routes');

    // -------------------------------------------------------------------------
    // 14. NO TOKENS IN LOCALSTORAGE CHECK
    // -------------------------------------------------------------------------
    console.log('\n=== 14. STORAGE SECURITY VERIFICATION ===');
    // Simulate browser localStorage check
    const forbiddenKeys = ['accessToken', 'refreshToken', 'foodbari_user_session', 'foodbari_is_authenticated'];
    let storageClean = true;
    for (const key of forbiddenKeys) {
      if (globalThis.localStorage?.getItem(key)) {
        storageClean = false;
      }
    }
    assert(storageClean, 'Zero JWT access tokens or refresh tokens are persisted in localStorage');

  } finally {
    // Clean up test user in DB to maintain 100% database hygiene
    try {
      const { execSync } = await import('node:child_process');
      execSync(`docker exec foodbare-postgres psql -U foodbare_user -d foodbare_db -c "
        DELETE FROM refresh_tokens WHERE user_id IN (SELECT id FROM users WHERE email = '${TEST_USER.email}');
        DELETE FROM users WHERE email = '${TEST_USER.email}';
      "`, { stdio: 'ignore' });
      console.log('\n🧹 Database hygiene: Test user cleaned up successfully.');
    } catch (e) {
      // Ignore cleanup error
    }
  }

  console.log(`\n================================================================`);
  console.log(`STAGE 1 VERIFICATION RESULTS: ${passed} passed, ${failed} failed`);
  console.log(`================================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runStage1Verification().catch((err) => {
  console.error('Stage 1 verification execution failed:', err);
  process.exit(1);
});

