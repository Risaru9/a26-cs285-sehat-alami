import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { after, afterEach, test } from 'node:test';
import authController from '../src/controllers/authController.js';
import authModel from '../src/models/authModel.js';

const originalLookup = authModel.getUserByUsername;
const originalSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'test-only-jwt-secret';

afterEach(() => {
  authModel.getUserByUsername = originalLookup;
});

test('login returns a signed role token without disclosing the password hash', async () => {
  const passwordHash = await bcrypt.hash('test-only-password', 4);
  authModel.getUserByUsername = async () => ({
    id: '7',
    name: 'Pengguna Uji',
    username: 'test-user',
    password: passwordHash,
    role: 'admin',
    is_active: true,
  });
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  await authController.login(
    { body: { username: 'test-user', password: 'test-only-password' } },
    res
  );

  assert.equal(res.statusCode, 200);
  const claims = jwt.verify(res.body.data.accessToken, process.env.JWT_SECRET);
  assert.equal(claims.id, '7');
  assert.equal(claims.role, 'admin');
  assert.equal(typeof claims.iat, 'number');
  assert.equal(Object.hasOwn(res.body.data.user, 'password'), false);
  assert.doesNotMatch(JSON.stringify(res.body), /test-only-password/);
});

test('login rejects an incorrect password with the generic authentication response', async () => {
  const passwordHash = await bcrypt.hash('test-only-password', 4);
  authModel.getUserByUsername = async () => ({
    id: '7',
    name: 'Pengguna Uji',
    username: 'test-user',
    password: passwordHash,
    role: 'admin',
    is_active: true,
  });
  const res = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  await authController.login(
    { body: { username: 'test-user', password: 'wrong-test-password' } },
    res
  );

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, 'Username atau password salah');
});

after(() => {
  if (originalSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalSecret;
  }
});
