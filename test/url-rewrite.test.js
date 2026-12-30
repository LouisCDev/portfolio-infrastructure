const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// CloudFront Functions have no module exports, so evaluate the source and pick up the handler.
const source = fs.readFileSync(path.join(__dirname, '../cloudfront/url-rewrite.js'), 'utf8');
const handler = new Function(`${source}; return handler;`)();
const run = (uri) => handler({ request: { uri } });

test('root is left to the default root object', () => {
  assert.strictEqual(run('/').uri, '/');
});

test('clean URLs resolve to the .html object', () => {
  assert.strictEqual(run('/all-projects').uri, '/all-projects.html');
});

test('.html URLs redirect permanently to the clean URL', () => {
  const res = run('/all-projects.html');
  assert.strictEqual(res.statusCode, 301);
  assert.strictEqual(res.headers.location.value, '/all-projects');
});

test('/index.html redirects to /', () => {
  assert.strictEqual(run('/index.html').headers.location.value, '/');
});

test('assets and directories pass through', () => {
  assert.strictEqual(run('/assets/css/style.min.css').uri, '/assets/css/style.min.css');
  assert.strictEqual(run('/assets/').uri, '/assets/');
});
