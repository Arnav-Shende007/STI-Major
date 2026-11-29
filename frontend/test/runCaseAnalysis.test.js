
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runCaseAnalysis } from '../src/features/cases/runCaseAnalysis.js';

test('a dismissed run does not overlap the next request or send canceled queued inputs', async (context) => {
  const outbound = [];
  let finishFirst;
  context.mock.method(globalThis, 'fetch', async (_url, options) => {
    const { case_id } = JSON.parse(options.body);
    outbound.push(case_id);
    if (case_id === 'case_1') await new Promise((resolve) => { finishFirst = resolve; });
    return new Response('{}');
  });

  const first = new AbortController();
  const canceled = new AbortController();
  const next = new AbortController();
  const run = runCaseAnalysis({ case_id: 'case_1' }, first.signal);
  const discarded = runCaseAnalysis({ case_id: 'case_2' }, canceled.signal);
  const retry = runCaseAnalysis({ case_id: 'case_3' }, next.signal);
  const rejection = assert.rejects(discarded, { name: 'AbortError' });
  await Promise.resolve();
  first.abort();
  canceled.abort();
  assert.deepEqual(outbound, ['case_1']);
  finishFirst();
  await Promise.all([run, rejection, retry]);
  assert.deepEqual(outbound, ['case_1', 'case_3']);
});
