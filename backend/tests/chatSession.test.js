import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import chatSessionController from '../src/controllers/chatSessionController.js';
import pool from '../src/config/database.js';

const originalQuery = pool.query;

afterEach(() => {
  pool.query = originalQuery;
});

const captureResponse = () => {
  const response = {};
  return {
    response,
    status(code) {
      response.statusCode = code;
      return this;
    },
    json(body) {
      response.body = body;
      return this;
    },
  };
};

test('chat session creation binds ownership to the authenticated user', async () => {
  let queryValues;
  pool.query = async (_sql, values) => {
    queryValues = values;
    return {
      rows: [{ id: '12', session_title: 'Operasional', is_active: true }],
    };
  };
  const res = captureResponse();

  await chatSessionController.create(
    {
      user: { id: '7' },
      body: { session_title: 'Operasional', user_id: '999' },
    },
    res
  );

  assert.equal(res.response.statusCode, 201);
  assert.deepEqual(queryValues, ['7', 'Operasional']);
});

test('chat history is queried only within the authenticated user session', async () => {
  let queryText;
  let queryValues;
  pool.query = async (sql, values) => {
    queryText = sql;
    queryValues = values;
    return { rows: [] };
  };
  const res = captureResponse();

  await chatSessionController.getMessages(
    {
      params: { sessionId: '44' },
      user: { id: '7' },
    },
    res
  );

  assert.equal(res.response.statusCode, 404);
  assert.match(queryText, /s\.user_id = \$2/);
  assert.match(queryText, /m\.sender_type <> 'system'/);
  assert.match(queryText, /jsonb_build_object\(\s*'intent',m\.metadata->'intent',\s*'ai_status',m\.metadata->'ai_status',\s*'is_simulated',m\.metadata->'is_simulated',\s*'generation_provider',m\.metadata->'generation_provider',\s*'generation_model',m\.metadata->'generation_model'\s*\)/);
  assert.doesNotMatch(queryText, /'metadata',\s*m\.metadata/);
  assert.deepEqual(queryValues, ['44', '7']);
});

test('chat history rejects invalid session IDs without querying', async () => {
  let queried = false;
  pool.query = async () => {
    queried = true;
    return { rows: [] };
  };
  const res = captureResponse();

  await chatSessionController.getMessages(
    {
      params: { sessionId: '9223372036854775808' },
      user: { id: '7' },
    },
    res
  );

  assert.equal(res.response.statusCode, 400);
  assert.equal(queried, false);
});
