const { spawn } = require('child_process');
const path = require('path');

const apiProcess = spawn('node', [path.join(__dirname, 'src/backend/api/server.js')], {
  stdio: 'inherit',
  env: process.env
});

apiProcess.on('close', (code) => {
  console.log(`API process exited with code ${code}`);
});
