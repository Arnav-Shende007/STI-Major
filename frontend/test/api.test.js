
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { api } from '../src/lib/api.js';
import { casePayload, DEFAULT_CONTEXT, simulationPayload } from '../src/lib/clinical.js';

test('read-only requests keep existing Flask paths and abort signals', async (context) => {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options]);
    return new Response('{}');
  });
  const { signal } = new AbortController();

  for (const load of [api.health, api.cases, api.metrics, api.cohort]) await load(signal);

  assert.deepEqual(calls.map(([url]) => url), ['/api/health', '/api/cases', '/api/metrics', '/api/cohort-stats']);
  assert.ok(calls.every(([, options]) => options.signal === signal && options.method === undefined));
});

test('case analysis keeps the preset ID and sends an image only for uploads', async (context) => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response('{}'));
  const settings = { ...DEFAULT_CONTEXT, allergy: true, pregnancy: true, year: 2006 };
  await api.diagnose(casePayload(settings, { id: 'case_2' }));
  await api.diagnose(casePayload(settings, { id: 'custom', image: 'data:image/png;base64,YQ==' }));
  const [[url, options], [, upload]] = fetch.mock.calls.map((call) => call.arguments);

  assert.equal(url, '/api/diagnose');
  assert.equal(options.method, 'POST');
  assert.deepEqual(JSON.parse(options.body), {
    case_id: 'case_2',
    image_base64: null,
    clean_site: DEFAULT_CONTEXT.site,
    gender: 'Unknown',
    surveillance_year: 2006,
    penicillin_allergic: true,
    is_pregnant: true,
  });
  assert.equal(JSON.parse(upload.body).case_id, 'custom');
  assert.equal(JSON.parse(upload.body).image_base64.trimEnd(), 'data:image/png;base64,YQ==');
  assert.equal(JSON.parse(upload.body).image_base64.length, 101);
});

test('research simulator uses the year and condition names expected by Flask', async (context) => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response('[]'));
  const inputs = { condition: 'Tinea', year: 2009, allergy: false, pregnancy: true };
  assert.deepEqual(await api.recommendations(simulationPayload(inputs)), []);
  const [url, options] = fetch.mock.calls[0].arguments;

  assert.equal(url, '/api/recommendations');
  assert.equal(options.method, 'POST');
  assert.deepEqual(JSON.parse(options.body), { condition: 'Tinea', year: 2009, penicillin_allergic: false, is_pregnant: true });
});

test('missing surveillance observations stay missing and preserve quoted content', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => new Response('[{"year":2000,"Cefixime":NaN,"Ceftriaxone":0,"label":"NaN"}]'));
  assert.deepEqual(await api.trends(), [{ year: 2000, Cefixime: null, Ceftriaxone: 0, label: 'NaN' }]);
});

test('API failures reject before treating an error body as application data', async (context) => {
  context.mock.method(globalThis, 'fetch', async () => new Response('<html>Unavailable</html>', { status: 503 }));
  await assert.rejects(() => api.metrics(), /HTTP 503/);
  await assert.rejects(() => api.trends(), /HTTP 503/);
});
