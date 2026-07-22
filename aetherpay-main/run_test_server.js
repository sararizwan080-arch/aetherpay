const http = require('http');
const https = require('https');
const { URL } = require('url');
const crypto = require('crypto');

const PORT = process.env.PORT || 3001;
const PSP_PUBLIC_KEY = process.env.PSP_PUBLIC_KEY || '';
const PSP_PRIVATE_KEY = process.env.PSP_PRIVATE_KEY || '';
const PSP_GATEWAY_URL = process.env.PSP_GATEWAY_URL || 'https://aetherpay.example.com/api/transaction/apm';
const DIGICASH_GATEWAY_URL = process.env.DIGICASH_GATEWAY_URL || 'https://gateway.digicash.cloud/api/transaction/apm';
const LOG_TRANSACTIONS = (process.env.LOG_TRANSACTIONS || 'true') === 'true';
const TRANSACTION_LOG_PATH = process.env.TRANSACTION_LOG_PATH || './logs/transactions.log';
const LIVE_MODE = process.env.LIVE_MODE === 'true' || process.env.NODE_ENV === 'production';
const fs = require('fs');

function buildTransactionKey(publicKey, privateKey, nonce) {
  const input = `${publicKey}${nonce}${privateKey}`;
  const hash = crypto.createHash('sha256').update(input, 'utf8').digest();
  return hash.toString('base64');
}

function forwardRequest(targetUrl, body, res) {
  try {
    const url = new URL(targetUrl);
    const data = JSON.stringify(body);
    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + (url.search || ''),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (proxyRes) => {
      let buf = '';
      proxyRes.on('data', (c) => buf += c);
      proxyRes.on('end', () => {
        try { res.writeHead(proxyRes.statusCode || 200, {'Content-Type':'application/json'}); res.end(buf); }
        catch (e) { res.writeHead(500); res.end(String(e)); }
      });
    });

    req.on('error', (err) => { res.writeHead(502, {'Content-Type':'application/json'}); res.end(JSON.stringify({ error: 'proxy_error', message: String(err) })); });
    req.write(data);
    req.end();
  } catch (e) {
    res.writeHead(500); res.end(String(e));
  }
}

function logTransaction(entry) {
  if (!LOG_TRANSACTIONS) return;
  try {
    const dir = require('path').dirname(TRANSACTION_LOG_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(TRANSACTION_LOG_PATH, JSON.stringify(entry) + '\n');
  } catch (e) {
    console.error('Failed to write transaction log', e);
  }
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host}`);
  const url = parsedUrl.pathname;

  if ((req.method === 'GET' || req.method === 'HEAD') && url === '/api/transaction/apm') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(LIVE_MODE ? {
      status: 'ok',
      message: 'Aetherpay masked gateway is active. Use POST /api/transaction/apm for payment requests.',
    } : {
      status: 'ok',
      message: 'Aetherpay local test gateway is running. Use POST /api/transaction/apm for transaction requests.',
    }));
    return;
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && url === '/test-gateway') {
    if (LIVE_MODE) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Aetherpay Local Test Gateway</title>
  <style>body{font-family:system-ui, sans-serif;max-width:900px;margin:0 auto;padding:24px}label{display:block;margin:.75rem 0 0 0}input,select,textarea{width:100%;padding:.5rem;margin-top:.25rem;border:1px solid #bbb;border-radius:4px}button{margin-top:1rem;padding:.75rem 1.25rem;background:#0057ff;color:#fff;border:none;border-radius:5px;cursor:pointer}pre{background:#f4f4f4;padding:16px;border-radius:6px;overflow-x:auto}</style>
</head>
<body>
  <h1>Aetherpay Local Test Gateway</h1>
  <p>Enter transaction information and card details, then submit to see the backend request and response.</p>
  <form id="gatewayForm">
    <fieldset>
      <legend>Merchant / Transaction</legend>
      <label>Public Key<input name="public_key" value="${PSP_PUBLIC_KEY}" /></label>
      <label>Private Key<input name="private_key" value="${PSP_PRIVATE_KEY}" /></label>
      <label>Amount<input name="amount" value="10.00" /></label>
      <label>Currency<input name="currency" value="USD" /></label>
      <label>Merchant Reference ID<input name="merchant_reference_id" value="test123" /></label>
      <label>Redirect URL<input name="redirect_url" value="https://example.com/return" /></label>
      <label>Notification URL<input name="notification_url" value="https://example.com/notify" /></label>
      <label>Return URL<input name="return_url" value="-" /></label>
    </fieldset>
    <fieldset>
      <legend>Customer</legend>
      <label>First Name<input name="first_name" value="Alice" /></label>
      <label>Last Name<input name="last_name" value="Tester" /></label>
      <label>Phone<input name="phone" value="1234567890" /></label>
      <label>Email<input name="email" value="alice@example.com" /></label>
      <label>Address<input name="address" value="123 Main St" /></label>
      <label>Country<input name="country" value="US" /></label>
      <label>State<input name="state" value="CA" /></label>
      <label>City<input name="city" value="San Francisco" /></label>
      <label>Postal Code<input name="postal_code" value="94107" /></label>
      <label>IP<input name="ip" value="127.0.0.1" /></label>
    </fieldset>
    <fieldset>
      <legend>Card Details</legend>
      <label>Card Number<input name="card_number" value="4242424242424242" /></label>
      <label>Expiry Month<input name="card_expiry_month" value="12" /></label>
      <label>Expiry Year<input name="card_expiry_year" value="2028" /></label>
      <label>CVV<input name="card_cvv" value="123" /></label>
    </fieldset>
    <button type="submit">Send Transaction</button>
  </form>
  <h2>Request Payload</h2>
  <pre id="payload">No request sent yet.</pre>
  <h2>Response</h2>
  <pre id="response">No response yet.</pre>
  <h2>Recent Logs</h2>
  <pre id="logs">Loading logs...</pre>
  <script>
    const form = document.getElementById('gatewayForm');
    const payloadEl = document.getElementById('payload');
    const responseEl = document.getElementById('response');
    const logsEl = document.getElementById('logs');

    async function refreshLogs() {
      try {
        const res = await fetch('/logs');
        const logs = await res.json();
        logsEl.textContent = JSON.stringify(logs, null, 2);
      } catch (err) {
        logsEl.textContent = 'Unable to load logs: ' + err;
      }
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const transaction = {
        auth: {
          public_key: data.get('public_key') || '',
          nonce: Math.floor(Date.now() / 1000).toString(),
          transaction_key: ''
        },
        amount: data.get('amount'),
        currency: data.get('currency'),
        merchant_reference_id: data.get('merchant_reference_id'),
        redirect_url: data.get('redirect_url'),
        notification_url: data.get('notification_url'),
        return_url: data.get('return_url'),
        customer: {
          first_name: data.get('first_name'),
          last_name: data.get('last_name'),
          phone: data.get('phone'),
          email: data.get('email'),
          address: data.get('address'),
          country: data.get('country'),
          state: data.get('state'),
          city: data.get('city'),
          postal_code: data.get('postal_code'),
          ip: data.get('ip')
        },
        card: {
          number: data.get('card_number'),
          expiry_month: data.get('card_expiry_month'),
          expiry_year: data.get('card_expiry_year'),
          cvv: data.get('card_cvv')
        }
      };

      payloadEl.textContent = JSON.stringify({ transaction }, null, 2);
      try {
        const res = await fetch('/api/transaction/apm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transaction })
        });
        const result = await res.text();
        try { responseEl.textContent = JSON.stringify(JSON.parse(result), null, 2); }
        catch { responseEl.textContent = result; }
      } catch (err) {
        responseEl.textContent = 'Request failed: ' + err;
      }
      refreshLogs();
    });

    refreshLogs();
  </script>
</body>
</html>
`);
    return;
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && url === '/logs') {
    if (LIVE_MODE) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    try {
      const content = fs.existsSync(TRANSACTION_LOG_PATH) ? fs.readFileSync(TRANSACTION_LOG_PATH, 'utf8') : '';
      const entries = content.trim().split('\n').filter(Boolean).map(line => {
        try { return JSON.parse(line); } catch { return line; }
      });
      res.end(JSON.stringify(entries.slice(-20)));
    } catch (e) {
      res.end(JSON.stringify({ error: String(e) }));
    }
    return;
  }

  if (req.method !== 'POST') { res.writeHead(404); res.end('Not Found'); return; }

  let body = '';
  req.on('data', (chunk) => body += chunk);
  req.on('end', () => {
    let parsed = {};
    try { parsed = JSON.parse(body || '{}'); } catch (e) { parsed = {}; }

    if (url === '/api/transaction/apm') {
      const entry = { timestamp: new Date().toISOString(), url, request: parsed };
      logTransaction(entry);
      forwardRequest(DIGICASH_GATEWAY_URL, parsed, res);
      return;
    }

    if (url === '/psp/test/transaction') {
      const nonce = Math.floor(Date.now() / 1000).toString();
      const auth = {
        public_key: PSP_PUBLIC_KEY,
        nonce,
        transaction_key: buildTransactionKey(PSP_PUBLIC_KEY, PSP_PRIVATE_KEY, nonce)
      };
      const payload = { transaction: Object.assign({}, parsed.transaction || {}, { auth }) };
      const entry = { timestamp: new Date().toISOString(), url, request: payload };
      logTransaction(entry);
      forwardRequest(DIGICASH_GATEWAY_URL, payload, res);
      return;
    }

    res.writeHead(404); res.end('Not Found');
  });
});

server.listen(PORT, () => console.log(`Test server listening on http://localhost:${PORT}`));
