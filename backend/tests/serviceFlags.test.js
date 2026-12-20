import test from 'node:test';
import assert from 'node:assert/strict';
import { getServiceFlags, validateServiceConfig } from '../src/config/serviceFlags.js';

const ae = { AI_SERVICE_URL: 'https://ae.example.test', AI_SERVICE_API_KEY: 'a'.repeat(32), JWT_SECRET: 'z'.repeat(32) };
const ds = { PREDICTION_SERVICE_URL: 'https://ds.example.test', PREDICTION_API_KEY: 'd'.repeat(32), PREDICTION_API_ENDPOINT: '/predict/return-30d' };

test('legacy default enables both, master false disables both', () => {
  assert.deepEqual(getServiceFlags({}), { ae: true, ds: true });
  assert.deepEqual(getServiceFlags({AI_SERVICES_ENABLED:'false',AE_SERVICE_ENABLED:'true',DS_SERVICE_ENABLED:'true'}), { ae: false, ds: false });
  assert.deepEqual(validateServiceConfig({AI_SERVICES_ENABLED:'false'}), { ae: false, ds: false });
});

test('AE only does not require DS origin, key or endpoint', () => {
  const env = {...ae, AI_SERVICES_ENABLED:'true', AE_SERVICE_ENABLED:'true', DS_SERVICE_ENABLED:'false'};
  assert.deepEqual(validateServiceConfig(env), { ae: true, ds: false });
  assert.throws(() => validateServiceConfig({...env, AI_SERVICE_API_KEY:''}), /AI_SERVICE_API_KEY/);
});

test('DS only does not require AE origin or key', () => {
  const env = {...ds, AE_SERVICE_ENABLED:'false'};
  assert.deepEqual(validateServiceConfig(env), { ae: false, ds: true });
  assert.throws(() => validateServiceConfig({...env, PREDICTION_API_ENDPOINT:'/predict'}), /PREDICTION_API_ENDPOINT/);
});

test('both enabled: distinct valid key and origins still required', () => {
  assert.deepEqual(validateServiceConfig({...ae,...ds}), { ae: true, ds: true });
  assert.throws(() => validateServiceConfig({...ae,...ds,PREDICTION_API_KEY:ae.AI_SERVICE_API_KEY}), /berbeda/);
  assert.throws(() => validateServiceConfig({...ae,...ds,AI_SERVICE_URL:'https://ae.example.test/chat/answer'}), /AI_SERVICE_URL/);
  assert.throws(() => validateServiceConfig({...ae,...ds,AI_SERVICE_API_KEY:ae.JWT_SECRET}), /AI_SERVICE_API_KEY/);
});

test('invalid flag rejected', () => {
  assert.throws(() => getServiceFlags({DS_SERVICE_ENABLED:'disabled'}), /DS_SERVICE_ENABLED/);
});
