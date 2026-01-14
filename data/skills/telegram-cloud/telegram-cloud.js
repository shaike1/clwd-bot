#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Get configuration from environment
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const PHONE_NUMBER = process.env.TELEGRAM_PHONE_NUMBER || process.env.TELEGRAM_CHAT_ID;

if (!BOT_TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN not set');
  console.error('Get one from https://t.me/BotFather');
  process.exit(1);
}

const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;
const STORAGE_FILE = path.join(__dirname, '.storage.json');

// Simple HTTP request function
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

// Upload file to Telegram
async function uploadFile(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`Error: File not found: ${filePath}`);
    process.exit(1);
  }

  const formData = new (require('url').URLSearchParams)();
  formData.append('chat_id', PHONE_NUMBER);
  
  const stats = fs.statSync(filePath);
  const fileSize = stats.size;
  
  console.log(`Uploading ${path.basename(filePath)} (${(fileSize / 1024).toFixed(2)} KB)...`);

  // Upload to Telegram
  const url = `${API_URL}/sendDocument`;
  
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        const result = JSON.parse(data);
        if (result.ok) {
          const file = result.result.document;
          console.log(`✅ Uploaded successfully!`);
          console.log(`   File ID: ${file.file_id}`);
          console.log(`   Size: ${file.file_size} bytes`);
          
          // Save to storage
          saveToFile(file);
          resolve(file);
        } else {
          console.error(`Error: ${result.description}`);
          reject(result.description);
        }
      });
    });
    
    req.on('error', reject);
    
    // Write multipart form data
    const boundary = '----TelegramCloudBoundary' + Date.now();
    const parts = [];
    
    // Add chat_id
    parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n${PHONE_NUMBER}`);
    
    // Add file
    const fileContent = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    parts.push(`--${boundary}\r\nContent-Disposition: form-data; name="document"; filename="${fileName}"\r\nContent-Type: application/octet-stream\r\n\r\n`);
    parts.push(fileContent);
    parts.push(`\r\n--${boundary}--\r\n`);
    
    req.setHeader('Content-Type', `multipart/form-data; boundary=${boundary}`);
    req.write(Buffer.concat(parts.map(p => Buffer.isBuffer(p) ? p : Buffer.from(p))));
    req.end();
  });
}

// Download file from Telegram
async function downloadFile(fileId, outputPath) {
  console.log(`Downloading file ID: ${fileId}...`);
  
  // Get file info
  const fileInfo = await makeRequest(`${API_URL}/getFile?file_id=${fileId}`);
  if (!fileInfo.ok) {
    console.error(`Error: ${fileInfo.description}`);
    process.exit(1);
  }
  
  const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${fileInfo.result.file_path}`;
  const fileName = path.basename(fileInfo.result.file_path);
  const savePath = outputPath || path.join(process.cwd(), fileName);
  
  // Download file
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(savePath);
    https.get(fileUrl, (res) => {
      res.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`✅ Downloaded to: ${savePath}`);
        resolve(savePath);
      });
    }).on('error', (err) => {
      fs.unlink(savePath, () => {});
      reject(err);
    });
  });
}

// List stored files
function listFiles() {
  if (!fs.existsSync(STORAGE_FILE)) {
    console.log('No files stored yet.');
    return [];
  }
  
  const storage = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'));
  
  if (storage.files.length === 0) {
    console.log('No files stored yet.');
    return [];
  }
  
  console.log('\n📋 Stored Files:\n');
  storage.files.forEach((file, index) => {
    console.log(`${index + 1}. ${file.file_name}`);
    console.log(`   ID: ${file.file_id}`);
    console.log(`   Size: ${(file.file_size / 1024).toFixed(2)} KB`);
    console.log(`   Uploaded: ${new Date(file.uploaded_at).toLocaleString('he-IL')}`);
    console.log('');
  });
  
  return storage.files;
}

// Delete file
async function deleteFile(fileId) {
  const storage = fs.existsSync(STORAGE_FILE) ? JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8')) : { files: [] };
  const index = storage.files.findIndex(f => f.file_id === fileId);
  
  if (index === -1) {
    console.error(`Error: File ID not found: ${fileId}`);
    process.exit(1);
  }
  
  const file = storage.files[index];
  console.log(`Deleting: ${file.file_name}...`);
  
  // Note: Telegram doesn't have a direct delete API for user files
  // Files can be deleted from the Telegram app
  
  // Remove from local storage
  storage.files.splice(index, 1);
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(storage, null, 2));
  
  console.log('✅ Removed from storage list');
  console.log('⚠️  Note: Delete from Telegram app to permanently remove');
}

// Save file to local storage
function saveToFile(file) {
  const storage = fs.existsSync(STORAGE_FILE) ? JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8')) : { files: [] };
  
  const fileRecord = {
    file_id: file.file_id,
    file_name: file.file_name,
    file_size: file.file_size,
    uploaded_at: new Date().toISOString()
  };
  
  // Check if already exists
  const existingIndex = storage.files.findIndex(f => f.file_id === file.file_id);
  if (existingIndex >= 0) {
    storage.files[existingIndex] = fileRecord;
  } else {
    storage.files.push(fileRecord);
  }
  
  fs.writeFileSync(STORAGE_FILE, JSON.stringify(storage, null, 2));
}

// Main CLI
const args = process.argv.slice(2);
const command = args[0];

if (!command) {
  console.log(`
Telegram Cloud - File Storage for Telegram

Usage:
  telegram-cloud upload <file>           Upload a file
  telegram-cloud download <file_id>      Download a file
  telegram-cloud list                      List stored files
  telegram-cloud delete <file_id>         Delete a file
  
Environment Variables:
  TELEGRAM_BOT_TOKEN=your_bot_token
  TELEGRAM_PHONE_NUMBER=+972500000000
  `);
  process.exit(0);
}

switch (command) {
  case 'upload':
    if (!args[1]) {
      console.error('Error: File path required');
      process.exit(1);
    }
    uploadFile(args[1]).catch(console.error);
    break;
    
  case 'download':
    if (!args[1]) {
      console.error('Error: File ID required');
      process.exit(1);
    }
    downloadFile(args[1], args[2]).catch(console.error);
    break;
    
  case 'list':
    listFiles();
    break;
    
  case 'delete':
    if (!args[1]) {
      console.error('Error: File ID required');
      process.exit(1);
    }
    deleteFile(args[1]).catch(console.error);
    break;
    
  default:
    console.error(`Error: Unknown command: ${command}`);
    process.exit(1);
}
