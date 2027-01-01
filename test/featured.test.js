const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../featured/index.mjs');
const slugs = ['a', 'b', 'c'];

test('reads each project once, in site order', async () => {
  const { slugsFrom } = await load();
  const html = '<a href="b" class="pcard-case">x</a><a href="/status" class="other"></a><a href="a" class="pcard-case">y</a><a href="b" class="pcard-case">z</a>';
  assert.deepEqual(slugsFrom(html), ['b', 'a']);
});

test('moves to the next project each month and wraps around', async () => {
  const { pick } = await load();
  assert.equal(pick(slugs, { slug: 'a', month: '2027-01' }, '2027-02'), 'b');
  assert.equal(pick(slugs, { slug: 'c', month: '2027-03' }, '2027-04'), 'a');
});

test('a second run in the same month changes nothing', async () => {
  const { pick } = await load();
  assert.equal(pick(slugs, { slug: 'b', month: '2027-02' }, '2027-02'), 'b');
});

test('starts with the chosen project and accepts a forced one', async () => {
  const { pick } = await load();
  assert.equal(pick(slugs, undefined, '2027-01', { first: 'c' }), 'c');
  assert.equal(pick(slugs, { slug: 'a', month: '2027-01' }, '2027-01', { forced: 'c' }), 'c');
  assert.throws(() => pick(slugs, undefined, '2027-01', { forced: 'zzz' }), /Unknown project/);
  assert.throws(() => pick([], undefined, '2027-01'), /No projects/);
});

test('the month follows New York time', async () => {
  const { monthOf } = await load();
  assert.equal(monthOf(new Date('2027-02-01T03:00:00Z')), '2027-01');
});
