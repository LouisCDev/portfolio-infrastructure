const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../cloudfront/security-headers.js'), 'utf8');
const handler = new Function(`${source}; return handler;`)();
const run = (uri) => handler({ request: { uri }, response: { statusCode: 200, headers: { 'content-type': { value: 'text/html' } } } }).headers;
const directive = (h, name) => h['content-security-policy'].value.split('; ').find((d) => d.startsWith(name + ' '));

test('pages get a strict script policy with no inline scripts', () => {
  const h = run('/quorum.html');
  assert.strictEqual(directive(h, 'script-src'), "script-src 'self'");
  assert.strictEqual(directive(h, 'object-src'), "object-src 'none'");
  assert.strictEqual(h['content-type'].value, 'text/html'); // existing headers are kept
});

test('only the two single-file demos may run inline scripts', () => {
  for (const uri of ['/status', '/status.html', '/relay-demo', '/relay-demo.html']) {
    assert.strictEqual(directive(run(uri), 'script-src'), "script-src 'self' 'unsafe-inline'", uri);
  }
  assert.strictEqual(directive(run('/status-data/status.json'), 'script-src'), "script-src 'self'");
});

test('the apps can reach their APIs, and the map can load', () => {
  const h = run('/');
  const connect = directive(h, 'connect-src');
  assert.match(connect, /lambda-url\.us-east-2\.on\.aws/);
  assert.match(connect, /^connect-src 'self' .*wss:\/\/w7totyskfh\.execute-api\.us-east-2\.amazonaws\.com$/);
  assert.strictEqual(directive(h, 'frame-src'), 'frame-src https://www.google.com');
});

test('adds HSTS for subdomains and locks down powerful features', () => {
  const h = run('/');
  assert.strictEqual(h['strict-transport-security'].value, 'max-age=63072000; includeSubDomains');
  assert.match(h['permissions-policy'].value, /camera=\(\)/);
  assert.match(h['permissions-policy'].value, /geolocation=\(\)/);
});
