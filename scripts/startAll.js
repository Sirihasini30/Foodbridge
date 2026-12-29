const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client');

const isDemo = process.argv.includes('--demo');
const noOpen = process.argv.includes('--no-open');

const serverArgs = isDemo ? ['server.js', '--memory'] : ['server.js'];
const viteBin = path.join(clientDir, 'node_modules', 'vite', 'bin', 'vite.js');

async function isUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function isBackendUp() {
  return (await isUp('http://127.0.0.1:5000/api/health')) || isUp('http://localhost:5000/api/health');
}

async function isFrontendUp() {
  return (await isUp('http://localhost:5173/')) || isUp('http://127.0.0.1:5173/');
}

function openBrowser(url) {
  if (noOpen) return;
  try {
    if (process.platform === 'win32') {
      const child = spawn('explorer.exe', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    } else if (process.platform === 'darwin') {
      const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    } else {
      const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    }
  } catch {
    console.log(`[FoodBridge] Open your browser manually at: ${url}`);
  }
}

async function main() {
  const [alreadyBack, alreadyFront] = await Promise.all([isBackendUp(), isFrontendUp()]);
  if (alreadyBack && alreadyFront) {
    console.log('\n==============================================================');
    console.log(' FoodBridge is ALREADY RUNNING!');
    console.log(' Frontend: http://localhost:5173');
    console.log(' Backend:  http://localhost:5000');
    console.log('==============================================================\n');
    openBrowser('http://localhost:5173');
    return;
  }

  console.log(
    isDemo
      ? '[FoodBridge] Starting Backend (Demo In-Memory MongoDB) + Frontend...'
      : '[FoodBridge] Starting Backend (Configured MONGODB_URI) + Frontend...'
  );

  const serverProc = spawn(process.execPath, serverArgs, {
    cwd: serverDir,
    stdio: 'inherit',
    env: { ...process.env },
  });

  const clientProc = spawn(process.execPath, [viteBin, '--port', '5173'], {
    cwd: clientDir,
    stdio: 'inherit',
    env: { ...process.env },
  });

  let shuttingDown = false;
  function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    if (!serverProc.killed) serverProc.kill();
    if (!clientProc.killed) clientProc.kill();
    process.exit(code);
  }

  serverProc.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`[FoodBridge] Backend exited with code ${code}. Stopping frontend...`);
      shutdown(code || 1);
    }
  });

  clientProc.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`[FoodBridge] Frontend exited with code ${code}. Stopping backend...`);
      shutdown(code || 1);
    }
  });

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  const maxAttempts = 300;
  for (let i = 0; i < maxAttempts; i++) {
    if (shuttingDown) return;
    const [backendOk, frontendOk] = await Promise.all([isBackendUp(), isFrontendUp()]);
    if (backendOk && frontendOk) {
      console.log('\n==============================================================');
      console.log(' FoodBridge is READY!');
      console.log(' Frontend: http://localhost:5173');
      console.log(' Backend:  http://localhost:5000');
      console.log('==============================================================\n');
      openBrowser('http://localhost:5173');
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.warn('[FoodBridge] Timed out waiting for servers to respond on ports 5000/5173.');
}

main();
