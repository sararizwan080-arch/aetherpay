const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('\x1b[36m%s\x1b[0m', '🚀 AetherPay Enterprise Startup... \n');

// 1. Version Checks
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 18) {
    console.error('\x1b[31m%s\x1b[0m', `❌ ERROR: Incompatible Node version (${nodeVersion}).`);
    console.error('AetherPay requires Node.js v18 or higher to support modern features and security patches.');
    process.exit(1);
}

// 2. Dependency Checks
const checkDeps = (dir) => {
    if (!fs.existsSync(path.join(dir, 'node_modules'))) {
        console.log(`📦 Installing dependencies in ${dir}...`);
        execSync('npm install --ignore-scripts', { cwd: dir, stdio: 'inherit' });
    }
};

try {
    checkDeps(path.join(__dirname, 'payment-orchestrator/backend'));
    checkDeps(path.join(__dirname, 'aetherpay-web'));
} catch (err) {
    console.error('\x1b[31m%s\x1b[0m', '❌ Dependency installation failed. Check your internet connection.');
    process.exit(1);
}

// 3. Infrastructure Checks
console.log('🔍 Checking Infrastructure...');
try {
    // Basic port check for Postgres
    const net = require('net');
    const checkPort = (port, name) => {
        return new Promise((resolve) => {
            const socket = new net.Socket();
            const timeout = 2000;
            socket.setTimeout(timeout);
            socket.on('connect', () => { socket.destroy(); resolve(true); });
            socket.on('timeout', () => { socket.destroy(); resolve(false); });
            socket.on('error', () => { socket.destroy(); resolve(false); });
            socket.connect(port, '127.0.0.1');
        });
    };

    (async () => {
        const dbOk = await checkPort(5432, 'PostgreSQL');
        const redisOk = await checkPort(6379, 'Redis');

        if (!dbOk) console.warn('\x1b[33m%s\x1b[0m', '⚠️  PostgreSQL (5432) not responding. Ensure database is active.');
        if (!redisOk) console.warn('\x1b[33m%s\x1b[0m', '⚠️  Redis (6379) not responding. ML features will run in legacy mode.');

        console.log('\n\x1b[32m%s\x1b[0m', '✨ Setup Verification Complete.');
        console.log('To start the platform, run:');
        console.log('  \x1b[36mnpm run dev:backend\x1b[0m');
        console.log('  \x1b[36mnpm run dev:frontend\x1b[0m');
    })();
} catch (err) {
    console.error('Check failed:', err.message);
}
