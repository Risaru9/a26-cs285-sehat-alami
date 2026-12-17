import chatContextService from '../../src/services/chatContextService.js';
import pool from '../../src/config/database.js';

async function testChatContextService() {
  try {
    console.log('Testing operational context...');

    const context = await chatContextService.getOperationalContext();

    console.log(
      JSON.stringify(context, null, 2)
    );

    console.log('\nOperational context test successful.');
  } catch (error) {
    console.error(
      'Operational context test failed:',
      error.message
    );

    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testChatContextService();