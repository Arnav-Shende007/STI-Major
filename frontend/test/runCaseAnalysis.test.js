
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runCaseAnalysis } from '../src/features/cases/runCaseAnalysis.js';

const streamHeaders = { 'Content-Type': 'application/x-ndjson' };

test('a dismissed legacy run finishes before the next request and skips canceled queued inputs', async (context) => {
  const outbound = [];
  let finishFirst;
  let markFirstStarted;
  const firstStarted = new Promise((resolve) => { markFirstStarted = resolve; });
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/stream')) return new Response(null, { status: 405 });
    const { case_id } = JSON.parse(options.body);
    outbound.push(case_id);
    if (case_id === 'case_1') await new Promise((resolve) => {
      finishFirst = resolve;
      markFirstStarted();
    });
    return new Response('{}');
  });

  const first = new AbortController();
  const canceled = new AbortController();
  const next = new AbortController();
  const modes = [];
  const run = runCaseAnalysis({ case_id: 'case_1' }, first.signal, ({ mode }) => modes.push(mode));
  const discarded = runCaseAnalysis({ case_id: 'case_2' }, canceled.signal);
  const retry = runCaseAnalysis({ case_id: 'case_3' }, next.signal);
  const rejection = assert.rejects(discarded, { name: 'AbortError' });
  await firstStarted;
  first.abort();
  canceled.abort();
  assert.deepEqual(outbound, ['case_1']);
  finishFirst();
  await Promise.all([run, rejection, retry]);
  assert.deepEqual(outbound, ['case_1', 'case_3']);
  assert.deepEqual(modes, ['legacy']);
});

test('live progress exposes timed stages and artifacts before the final result', async (context) => {
  const stream = [
    { type: 'stage', stage: 'fusion', status: 'running', elapsed_ms: 1 },
    { type: 'stage', stage: 'fusion', status: 'complete', duration_ms: 12, elapsed_ms: 13 },
    { type: 'output', stage: 'fusion', values: { predicted_class: 'Tinea' }, elapsed_ms: 14 },
    { type: 'heartbeat', elapsed_ms: 14.5 },
    { type: 'result', elapsed_ms: 15 },
  ].map((event) => JSON.stringify(event)).join('\n');
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response(stream, { headers: streamHeaders }));
  const progress = [];
  const result = await runCaseAnalysis({ case_id: 'case_6' }, new AbortController().signal, (update) => progress.push(update));
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(progress[1].activeStage, 'fusion');
  assert.equal(progress[2].stages.fusion.duration_ms, 12);
  assert.deepEqual(progress[3].outputs, { predicted_class: 'Tinea' });
  assert.equal(progress[4].elapsedMs, 14.5);
  assert.equal(progress.at(-1).elapsedMs, 15);
  assert.deepEqual(result, { predicted_class: 'Tinea' });
});

test('a partial or failed live stream cannot trigger a second diagnosis request', async (context) => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response(
    '{"type":"error","message":"Image decoding failed.","elapsed_ms":1}\n', { headers: streamHeaders },
  ));
  await assert.rejects(() => runCaseAnalysis({}, new AbortController().signal), /Image decoding failed/);
  assert.equal(fetch.mock.callCount(), 1);
});
