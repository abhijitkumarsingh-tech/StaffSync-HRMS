const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_only_jwt_secret_key';

const crypto = require('node:crypto');
const app = require('../server');
const User = require('../models/User');
const emailService = require('../utils/emailService');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');
const generateToken = require('../utils/generateToken');
const { escapeRegex } = require('../utils/regexHelper');
const { authorize } = require('../middleware/authMiddleware');
const {
  toDateKey,
  normalizeDateOnly,
  calculateLeaveDays,
  determineCheckInStatus,
  calculateWorkHours,
} = require('../utils/dateHelpers');

const requestApp = (server, method, path, headers = {}, payload = null) => {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const serialized = payload ? JSON.stringify(payload) : null;
    const reqHeaders = { ...headers };
    if (serialized) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(serialized);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: address.port,
        path,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            resolve({
              status: res.statusCode,
              body: body ? JSON.parse(body) : null,
            });
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('error', reject);
    if (serialized) {
      req.write(serialized);
    }
    req.end();
  });
};

test('dateHelpers: calculateLeaveDays and work hours', () => {
  assert.equal(calculateLeaveDays('2026-12-10', '2026-12-12'), 3);
  assert.equal(calculateLeaveDays('2026-12-10', '2026-12-10'), 1);
  assert.equal(calculateLeaveDays('2026-12-12', '2026-12-10'), 0);
  assert.equal(normalizeDateOnly('invalid-date'), null);

  const onTime = new Date(2026, 11, 14, 9, 15, 0);
  const late = new Date(2026, 11, 14, 9, 31, 0);
  assert.equal(determineCheckInStatus(onTime), 'Present');
  assert.equal(determineCheckInStatus(late), 'Late');

  assert.equal(
    calculateWorkHours('2026-12-14T09:00:00.000Z', '2026-12-14T17:30:00.000Z'),
    8.5
  );
  assert.match(toDateKey(new Date(2026, 11, 14)), /^2026-12-14$/);
});

test('escapeRegex escapes special regex metacharacters', () => {
  const escaped = escapeRegex('C++ (Senior) [Lead]?');
  assert.doesNotThrow(() => new RegExp(escaped, 'i'));
  assert.equal(escaped, 'C\\+\\+ \\(Senior\\) \\[Lead\\]\\?');
});

test('generateToken signs user id and role into JWT', () => {
  const token = generateToken({ _id: '507f1f77bcf86cd799439011', role: 'manager' });
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(decoded.id, '507f1f77bcf86cd799439011');
  assert.equal(decoded.role, 'manager');
});

test('authorize middleware enforces RBAC roles', () => {
  const hrOnly = authorize('hr');

  let statusCode = null;
  let nextCalled = false;
  hrOnly(
    { user: { role: 'employee' } },
    {
      status: (code) => {
        statusCode = code;
        return { json: () => {} };
      },
    },
    () => {
      nextCalled = true;
    }
  );
  assert.equal(statusCode, 403);
  assert.equal(nextCalled, false);

  let hrNextCalled = false;
  hrOnly(
    { user: { role: 'hr' } },
    { status: () => ({ json: () => {} }) },
    () => {
      hrNextCalled = true;
    }
  );
  assert.equal(hrNextCalled, true);
});

test('Express routes: health check, protected endpoints, and 404 handling', async () => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const root = await requestApp(server, 'GET', '/');
    assert.equal(root.status, 200);
    assert.equal(root.body.success, true);

    const health = await requestApp(server, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const badLoginEmpty = await requestApp(server, 'POST', '/api/auth/login', {}, { email: '', password: '' });
    assert.equal(badLoginEmpty.status, 400);

    const badLoginType = await requestApp(
      server,
      'POST',
      '/api/auth/login',
      {},
      { email: { $ne: '' }, password: 'abc' }
    );
    assert.equal(badLoginType.status, 400);

    const hrDashUnauth = await requestApp(server, 'GET', '/api/dashboard/hr');
    assert.equal(hrDashUnauth.status, 401);

    const mgrDashUnauth = await requestApp(server, 'GET', '/api/dashboard/manager');
    assert.equal(mgrDashUnauth.status, 401);

    const empDashUnauth = await requestApp(server, 'GET', '/api/dashboard/employee');
    assert.equal(empDashUnauth.status, 401);

    const createMgrUnauth = await requestApp(server, 'POST', '/api/employees/managers');
    assert.equal(createMgrUnauth.status, 401);

    const missing = await requestApp(server, 'GET', '/api/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.message, 'Route not found: GET /api/does-not-exist');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('createRateLimiter blocks requests exceeding max threshold with 429', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, message: 'Rate limit exceeded' });
  const req = { ip: '10.0.0.1' };

  let nextCount = 0;
  let blockedStatus = null;
  let blockedBody = null;

  const res = {
    status: (code) => {
      blockedStatus = code;
      return {
        json: (body) => {
          blockedBody = body;
        },
      };
    },
  };

  limiter(req, res, () => {
    nextCount += 1;
  });
  limiter(req, res, () => {
    nextCount += 1;
  });
  limiter(req, res, () => {
    nextCount += 1;
  });

  assert.equal(nextCount, 2);
  assert.equal(blockedStatus, 429);
  assert.equal(blockedBody.success, false);
  assert.equal(blockedBody.message, 'Rate limit exceeded');
});

test('Forgot & Reset Password: token hashing, anti-enumeration, single-use, expired and invalid tokens', async () => {
  const originalFindOne = User.findOne;
  const originalSendReset = emailService.sendPasswordResetEmail;
  const originalResendKey = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = 're_test_key_placeholder';

  const mockUser = {
    _id: '507f1f77bcf86cd799439099',
    email: 'hr@example.com',
    password: 'oldHashedPassword',
    isActive: true,
    resetPasswordToken: null,
    resetPasswordExpire: null,
    save: async () => mockUser,
  };

  let capturedResetUrl = '';
  emailService.sendPasswordResetEmail = async ({ to, resetUrl }) => {
    assert.equal(to, 'hr@example.com');
    capturedResetUrl = resetUrl;
    return { id: 'mock_email_id' };
  };

  User.findOne = (query) => {
    // forgot-password lookup by email
    if (query.email) {
      return Promise.resolve(query.email === mockUser.email ? mockUser : null);
    }

    // reset-password lookup by hashed token + expiry
    return {
      select: async () => {
        if (
          mockUser.resetPasswordToken &&
          query.resetPasswordToken === mockUser.resetPasswordToken &&
          mockUser.resetPasswordExpire &&
          mockUser.resetPasswordExpire > new Date()
        ) {
          return mockUser;
        }
        return null;
      },
    };
  };

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    // 1. Unknown email returns uniform 200 anti-enumeration response
    const unknownRes = await requestApp(
      server,
      'POST',
      '/api/auth/forgot-password',
      {},
      { email: 'nobody@example.com' }
    );
    assert.equal(unknownRes.status, 200);
    assert.equal(unknownRes.body.success, true);
    assert.equal(capturedResetUrl, '');

    // 2. Valid email stores SHA-256 hash (not raw token) and sends link
    const knownRes = await requestApp(
      server,
      'POST',
      '/api/auth/forgot-password',
      {},
      { email: 'HR@Example.com' }
    );
    assert.equal(knownRes.status, 200);
    assert.equal(knownRes.body.message, unknownRes.body.message);
    assert.ok(capturedResetUrl.includes('/reset-password/'));

    const rawToken = capturedResetUrl.split('/reset-password/')[1];
    assert.ok(rawToken && rawToken.length === 64);
    const expectedHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    assert.equal(mockUser.resetPasswordToken, expectedHash);
    assert.notEqual(mockUser.resetPasswordToken, rawToken);
    assert.ok(mockUser.resetPasswordExpire > new Date());

    // 3. Invalid token is rejected
    const invalidTokenRes = await requestApp(
      server,
      'POST',
      '/api/auth/reset-password/invalid-token-123',
      {},
      { password: 'NewStrongPassword1!' }
    );
    assert.equal(invalidTokenRes.status, 400);

    // 4. Short password is rejected without consuming valid token
    const shortPwdRes = await requestApp(
      server,
      'POST',
      `/api/auth/reset-password/${rawToken}`,
      {},
      { password: '123' }
    );
    assert.equal(shortPwdRes.status, 400);
    assert.equal(mockUser.resetPasswordToken, expectedHash);

    // 5. Expired token is rejected
    const savedExpiry = mockUser.resetPasswordExpire;
    mockUser.resetPasswordExpire = new Date(Date.now() - 1000);
    const expiredRes = await requestApp(
      server,
      'POST',
      `/api/auth/reset-password/${rawToken}`,
      {},
      { password: 'NewStrongPassword1!' }
    );
    assert.equal(expiredRes.status, 400);
    mockUser.resetPasswordExpire = savedExpiry;

    // 6. Valid token resets password and clears token/expiry (single-use)
    const validResetRes = await requestApp(
      server,
      'POST',
      `/api/auth/reset-password/${rawToken}`,
      {},
      { password: 'NewStrongPassword1!' }
    );
    assert.equal(validResetRes.status, 200);
    assert.equal(mockUser.password, 'NewStrongPassword1!');
    assert.equal(mockUser.resetPasswordToken, null);
    assert.equal(mockUser.resetPasswordExpire, null);

    // 7. Reusing the same token fails
    const reuseRes = await requestApp(
      server,
      'POST',
      `/api/auth/reset-password/${rawToken}`,
      {},
      { password: 'AnotherPassword1!' }
    );
    assert.equal(reuseRes.status, 400);
  } finally {
    User.findOne = originalFindOne;
    emailService.sendPasswordResetEmail = originalSendReset;
    if (originalResendKey === undefined) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = originalResendKey;
    }
    await new Promise((resolve) => server.close(resolve));
  }
});
