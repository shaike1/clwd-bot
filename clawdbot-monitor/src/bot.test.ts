import { createBot } from './bot.js';
import type { Config } from './types.js';

// Test 1: Creating bot with valid config
console.log('Test 1: Creating bot with valid configuration...');
const validConfig: Config = {
  telegram: {
    botToken: 'test-token-123456:ABCdefGHIjklmnoPQRstuvWXYZ1234567890',
    allowedUserIds: [123456789, 987654321],
  },
  waha: {
    baseUrl: 'http://waha:3000',
    apiKey: 'test-api-key',
    session: 'test-session',
  },
};

try {
  const bot = createBot(validConfig);
  console.log('✓ Bot instance created successfully');
  console.log('  - Bot type:', typeof bot === 'object' ? 'OK' : 'FAIL');
  console.log('  - Has use method:', typeof bot.use === 'function' ? 'OK' : 'FAIL');
  console.log('  - Has catch method:', typeof bot.catch === 'function' ? 'OK' : 'FAIL');
  console.log('  - Has start method:', typeof bot.start === 'function' ? 'OK' : 'FAIL');
} catch (error) {
  console.error('✗ Test failed:', error);
  process.exit(1);
}

// Test 2: Missing bot token
console.log('\nTest 2: Testing missing bot token...');
const invalidConfig1: Config = {
  telegram: {
    botToken: '',
    allowedUserIds: [123456789],
  },
  waha: {
    baseUrl: 'http://waha:3000',
    apiKey: 'test-api-key',
    session: 'test-session',
  },
};

try {
  createBot(invalidConfig1);
  console.error('✗ Should have thrown error for empty bot token');
  process.exit(1);
} catch (error) {
  if (error instanceof Error && error.message.includes('Invalid or missing Telegram bot token')) {
    console.log('✓ Correctly threw error for empty bot token');
  } else {
    console.error('✗ Wrong error:', error);
    process.exit(1);
  }
}

// Test 3: Invalid bot token type
console.log('\nTest 3: Testing invalid bot token type...');
const invalidConfig2: Config = {
  telegram: {
    botToken: null as any,
    allowedUserIds: [123456789],
  },
  waha: {
    baseUrl: 'http://waha:3000',
    apiKey: 'test-api-key',
    session: 'test-session',
  },
};

try {
  createBot(invalidConfig2);
  console.error('✗ Should have thrown error for null bot token');
  process.exit(1);
} catch (error) {
  if (error instanceof Error && error.message.includes('Invalid or missing Telegram bot token')) {
    console.log('✓ Correctly threw error for null bot token');
  } else {
    console.error('✗ Wrong error:', error);
    process.exit(1);
  }
}

// Test 4: Bot with whitespace-only token
console.log('\nTest 4: Testing whitespace-only bot token...');
const invalidConfig3: Config = {
  telegram: {
    botToken: '   ',
    allowedUserIds: [123456789],
  },
  waha: {
    baseUrl: 'http://waha:3000',
    apiKey: 'test-api-key',
    session: 'test-session',
  },
};

try {
  createBot(invalidConfig3);
  console.error('✗ Should have thrown error for whitespace-only bot token');
  process.exit(1);
} catch (error) {
  if (error instanceof Error && error.message.includes('Invalid or missing Telegram bot token')) {
    console.log('✓ Correctly threw error for whitespace-only bot token');
  } else {
    console.error('✗ Wrong error:', error);
    process.exit(1);
  }
}

console.log('\nAll tests passed!');
