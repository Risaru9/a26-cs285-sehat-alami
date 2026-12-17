import chatContextModel from '../../src/models/chatContextModel.js';
import pool from '../../src/config/database.js';

async function testChatContext() {
  try {
    console.log('Testing booking summary...');
    console.log(await chatContextModel.getBookingSummary());

    console.log('Testing reminder summary...');
    console.log(await chatContextModel.getReminderSummary());

    console.log('Testing visit summary...');
    console.log(await chatContextModel.getVisitSummary());

    console.log('Testing service summary...');
    console.log(await chatContextModel.getServiceSummary());

    console.log('\nAll chat context queries executed successfully.');
  } catch (error) {
    console.error('Chat context test failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testChatContext();