import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseFetchProblem, consoleProblem, requestProblem, responseProblem } from './smoke.ts';

const O = 'http://127.0.0.1:4173';

test('data:, blob: and about:blank requests are allowed', () => {
  assert.equal(requestProblem('data:image/png;base64,AA', O), null);
  assert.equal(requestProblem('blob:http://127.0.0.1:4173/x', O), null);
  assert.equal(requestProblem('about:blank', O), null);
  assert.equal(requestProblem(`${O}/assets/a.js`, O), null);
});

test('an off-origin request is flagged', () => {
  assert.match(
    requestProblem('https://example.com/x.js', O)!,
    /off-origin request: https:\/\/example.com/,
  );
});

test('a port that merely starts with the origin port is off-origin', () => {
  assert.match(requestProblem('http://127.0.0.1:41730/a.js', O)!, /off-origin request/);
  assert.match(requestProblem('http://127.0.0.1:4173.evil.com/a.js', O)!, /off-origin request/);
  assert.match(requestProblem('not a url', O)!, /off-origin request/);
});

test('HTTP 400 is the boundary', () => {
  assert.equal(responseProblem(`${O}/a`, 400), 'HTTP 400: http://127.0.0.1:4173/a');
});

test('HTTP 404 is flagged, 200 and 399 are not', () => {
  assert.equal(responseProblem(`${O}/a`, 404), 'HTTP 404: http://127.0.0.1:4173/a');
  assert.equal(responseProblem(`${O}/a`, 200), null);
  assert.equal(responseProblem(`${O}/a`, 399), null);
});

test('only console.error is a problem', () => {
  assert.equal(consoleProblem('log', [{ value: 'x' }]), null);
  assert.equal(
    consoleProblem('error', [{ value: 'boom' }, { description: 'Err' }]),
    'console.error: boom Err',
  );
});

test('a throwing fetch becomes a problem string', async () => {
  const p = await baseFetchProblem(`${O}/x/`, () => Promise.reject(new Error('ECONNREFUSED')));
  assert.match(p!, /^--base: fetch failed: .*privacy\.html: ECONNREFUSED$/);
});

test('privacy.html status under --base', async () => {
  assert.equal(await baseFetchProblem(`${O}/x/`, () => Promise.resolve({ status: 200 })), null);
  assert.match(
    (await baseFetchProblem(`${O}/x/`, () => Promise.resolve({ status: 404 })))!,
    /HTTP 404/,
  );
});
