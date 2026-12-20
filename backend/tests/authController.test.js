import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { after, afterEach, test } from 'node:test';
import authController from '../src/controllers/authController.js';
import authModel from '../src/models/authModel.js';
import {authRateLimit} from '../src/config/authSecurity.js';

const originalLookup = authModel.getUserByUsername;
const originalCreateSession=authModel.createSession;
const originalClearRate=authModel.clearRateLimit;
const originalConsumeRate=authModel.consumeRateLimit;
const originalSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'test-only-jwt-secret';

afterEach(() => {
  authModel.getUserByUsername = originalLookup;
  authModel.createSession=originalCreateSession;
  authModel.clearRateLimit=originalClearRate;
  authModel.consumeRateLimit=originalConsumeRate;
});

test('login returns a signed role token without disclosing the password hash', async () => {
  authModel.createSession=async()=>true;
  authModel.clearRateLimit=async()=>{};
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
  assert.equal(claims.exp-claims.iat,3600);
  assert.ok(claims.jti);
  assert.equal(Object.hasOwn(res.body.data.user, 'password'), false);
  assert.doesNotMatch(JSON.stringify(res.body), /test-only-password/);
});

test('browser login sends an HttpOnly cookie and omits the token from response JSON',async()=>{
  authModel.getUserByUsername=async()=>({id:'7',name:'Admin Uji',username:'test-user',password:await bcrypt.hash('test-only-password',4),role:'admin',is_active:true});
  authModel.createSession=async()=>true;
  authModel.clearRateLimit=async()=>{};
  const res={status(code){this.statusCode=code;return this;},cookie(name,value,options){this.cookies={name,value,options};return this;},json(body){this.body=body;return this;}};
  await authController.login({body:{username:'test-user',password:'test-only-password',session_mode:'browser'},get:()=> 'http://127.0.0.1:5178'},res);
  assert.equal(res.statusCode,200);
  assert.equal(Object.hasOwn(res.body.data,'accessToken'),false);
  assert.equal(res.cookies.options.httpOnly,true);
  assert.equal(res.cookies.options.sameSite,'strict');
  assert.equal(res.cookies.options.maxAge,3600000);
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

test('AI requests share a bounded rate limit per authenticated account',async()=>{
  authModel.consumeRateLimit=async(key,seconds)=>{
    assert.match(key,/^ai-account:[a-f0-9]{64}$/);assert.equal(seconds,600);
    return {attempts:31,retry_after:42};
  };
  const headers={};
  await assert.rejects(authRateLimit('ai')({user:{id:'7'}},{set:(key,value)=>{headers[key]=value;}},()=>assert.fail('rate limit bypassed')),error=>error.statusCode===429&&error.code==='AI_RATE_LIMIT');
  assert.equal(headers['Retry-After'],'42');
});

after(() => {
  if (originalSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalSecret;
  }
});
