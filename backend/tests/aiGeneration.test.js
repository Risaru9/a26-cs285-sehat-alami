import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import aiGenerationModel from '../src/models/aiGenerationModel.js';
import pool from '../src/config/database.js';

const originalQuery = pool.query;

afterEach(() => {
  pool.query = originalQuery;
});

test('generation lifecycle inserts and transitions only processing rows', async () => {
  const statements = [];
  pool.query = async (sql, values) => {
    statements.push({ sql, values });
    const generationStatus = sql.includes('UPDATE ai_generations')
      ? 'success'
      : 'processing';
    return {
      rows: [{ id: '18', generation_status: generationStatus }],
    };
  };

  const started = await aiGenerationModel.startGeneration({
    session_id: '12',
    user_id: '7',
    prompt_message_id: '31',
    provider: 'provider-from-runtime-config',
    model_name: 'model-from-runtime-config',
  });
  const completed = await aiGenerationModel.completeGeneration({
    id: started.id,
    response_message_id: '32',
    prompt_tokens: 10,
    completion_tokens: 20,
  });

  assert.equal(statements.length, 2);
  assert.deepEqual(statements[0].values, [
    '12',
    '7',
    '31',
    'provider-from-runtime-config',
    'model-from-runtime-config',
    null,
  ]);
  assert.match(statements[1].sql, /generation_status = 'processing'/);
  assert.equal(completed.generation_status, 'success');
});

test('generation failure persists only safe internal failure messages', async () => {
  let values;
  pool.query = async (_sql, queryValues) => {
    values = queryValues;
    return { rows: [{ id: '18', generation_status: 'failed' }] };
  };

  const failed = await aiGenerationModel.failGeneration({
    id: '18',
    failure_type: 'timeout',
  });

  assert.equal(failed.generation_status, 'failed');
  assert.equal(values[1], 'Permintaan ke layanan AI melewati batas waktu');
  await assert.rejects(
    aiGenerationModel.failGeneration({
      id: '18',
      failure_type: 'provider response containing a secret',
    }),
    TypeError
  );
});
