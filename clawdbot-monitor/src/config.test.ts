import { loadConfig } from './config.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Test 1: Loading config with environment variables set
console.log('Test 1: Loading config with environment variables...');
process.env.TELEGRAM_BOT_TOKEN = 'test-token-123';
process.env.WAHA_BASE_URL = 'http://waha:3000';
process.env.WAHA_API_KEY = 'test-api-key';

try {
  const config = loadConfig(path.join(__dirname, '../config/monitor.json'));
  console.log('✓ Config loaded successfully');
  console.log('  - telegram.botToken:', config.telegram.botToken === 'test-token-123' ? 'OK' : 'FAIL');
  console.log('  - waha.baseUrl:', config.waha.baseUrl === 'http://waha:3000' ? 'OK' : 'FAIL');
  console.log('  - waha.apiKey:', config.waha.apiKey === 'test-api-key' ? 'OK' : 'FAIL');
} catch (error) {
  console.error('✗ Test failed:', error);
  process.exit(1);
}

// Test 2: Missing environment variable
console.log('\nTest 2: Testing missing environment variable...');
delete process.env.TELEGRAM_BOT_TOKEN;

try {
  const config = loadConfig(path.join(__dirname, '../config/monitor.json'));
  console.error('✗ Should have thrown error for missing TELEGRAM_BOT_TOKEN');
  process.exit(1);
} catch (error) {
  if (
    error instanceof Error &&
    error.message.includes('TELEGRAM_BOT_TOKEN')
  ) {
    console.log('✓ Correctly threw error for missing environment variable');
  } else {
    console.error('✗ Wrong error:', error);
    process.exit(1);
  }
}

// Test 3: Missing config file
console.log('\nTest 3: Testing missing config file...');
try {
  const config = loadConfig('/nonexistent/path/monitor.json');
  console.error('✗ Should have thrown error for missing file');
  process.exit(1);
} catch (error) {
  if (error instanceof Error && error.message.includes('not found')) {
    console.log('✓ Correctly threw error for missing file');
  } else {
    console.error('✗ Wrong error:', error);
    process.exit(1);
  }
}

console.log('\nAll tests passed!');
