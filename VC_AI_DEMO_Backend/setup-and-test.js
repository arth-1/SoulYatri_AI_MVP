#!/usr/bin/env node

/**
 * Soul Yatri Backend Setup and Test Script
 * This script helps you quickly set up and test the backend
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const REQUIRED_ENV_VARS = [
  'GEMINI_API_KEY',
  'ELEVENLABS_API_KEY'
];

function checkEnvironment() {
  console.log('🔍 Checking environment setup...\n');

  // Check if .env file exists
  if (!fs.existsSync('.env')) {
    console.log('❌ .env file not found');
    console.log('📝 Please copy .env.example to .env and fill in your API keys:');
    console.log('   cp .env.example .env');
    console.log('   # Then edit .env with your actual API keys\n');
    return false;
  }

  // Load .env file
  const envContent = fs.readFileSync('.env', 'utf8');
  const envVars = {};
  
  envContent.split('\n').forEach(line => {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  });

  // Check required variables
  const missing = REQUIRED_ENV_VARS.filter(key => 
    !envVars[key] || envVars[key] === 'your_gemini_api_key_here' || envVars[key] === 'your_elevenlabs_api_key_here'
  );

  if (missing.length > 0) {
    console.log('❌ Missing or placeholder API keys:');
    missing.forEach(key => console.log(`   - ${key}`));
    console.log('\n📝 Please update your .env file with actual API keys\n');
    return false;
  }

  console.log('✅ Environment setup looks good!\n');
  return true;
}

function checkDependencies() {
  console.log('📦 Checking dependencies...\n');

  if (!fs.existsSync('node_modules')) {
    console.log('❌ Dependencies not installed');
    console.log('📝 Run: npm install\n');
    return false;
  }

  console.log('✅ Dependencies installed!\n');
  return true;
}

function buildProject() {
  console.log('🔨 Building TypeScript project...\n');

  try {
    execSync('npm run build', { stdio: 'inherit' });
    console.log('✅ Build successful!\n');
    return true;
  } catch (error) {
    console.log('❌ Build failed\n');
    return false;
  }
}

function startServer() {
  console.log('🚀 Starting Soul Yatri Backend...\n');
  console.log('Server will start on http://localhost:8000');
  console.log('API endpoints available at http://localhost:8000/api');
  console.log('\nPress Ctrl+C to stop the server\n');

  try {
    execSync('npm run dev', { stdio: 'inherit' });
  } catch (error) {
    console.log('\n❌ Server failed to start');
    process.exit(1);
  }
}

function showQuickTest() {
  console.log('🧪 Quick Test Commands:\n');
  console.log('# Health check');
  console.log('curl http://localhost:8000/health\n');
  
  console.log('# AI services health check');
  console.log('curl http://localhost:8000/api/conversation/health\n');
  
  console.log('# Text conversation test');
  console.log('curl -X POST http://localhost:8000/api/conversation/text \\');
  console.log('  -H "Content-Type: application/json" \\');
  console.log('  -d \'{"message": "Hello, I need someone to talk to"}\'\n');
  
  console.log('# Get available voices');
  console.log('curl http://localhost:8000/api/conversation/voices\n');
}

function main() {
  console.log('🌟 Soul Yatri Backend Setup & Test\n');

  // Check environment
  if (!checkEnvironment()) {
    process.exit(1);
  }

  // Check dependencies
  if (!checkDependencies()) {
    process.exit(1);
  }

  // Build project
  if (!buildProject()) {
    process.exit(1);
  }

  // Show test commands
  showQuickTest();

  // Ask if user wants to start server
  console.log('Ready to start the server! (Ctrl+C to cancel)');
  setTimeout(startServer, 3000);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Goodbye!');
  process.exit(0);
});

main();