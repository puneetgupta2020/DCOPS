const { spawn } = require('child_process');
const path = require('path');

// Ensure nodejs directory is in PATH
const nodeDir = 'C:\\Program Files\\nodejs';
const env = { ...process.env, PATH: `${nodeDir};${process.env.PATH || ''}` };

console.log('====================================================');
console.log('   Data Center Operations & Project Management');
console.log('   React + Node.js (MSSQL / Local Resilient DB)');
console.log('====================================================\n');

// 1. Start Backend with watch mode
const backend = spawn('node', ['--watch', 'backend/src/server.js'], {
  stdio: 'inherit',
  shell: true,
  env
});

// 2. Start Frontend
const frontend = spawn('npm.cmd', ['run', 'dev', '--prefix', 'frontend'], {
  stdio: 'inherit',
  shell: true,
  env
});

function cleanup() {
  console.log('\nShutting down DC-Ops servers...');
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
