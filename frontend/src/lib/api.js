
const apiRoot = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

async function post(path, body, signal, accept = 'application/json') {
  return fetch(apiRoot + path, {
    method: 'POST',
    signal,
    cache: 'no-store',
    headers: { Accept: accept, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function assertSuccess(response) {
  if (!response.ok) throw new Error('The service returned HTTP ' + response.status + '.');
}

async function request(path, { signal, body } = {}) {
  const response = body
    ? await post(path, body, signal)
    : await fetch(apiRoot + path, { signal, cache: 'no-store', headers: { Accept: 'application/json' } });
  assertSuccess(response);
  return response.json();
}

export const api = {
  health: (signal) => request('/health', { signal }),
  cases: (signal) => request('/cases', { signal }),
  metrics: (signal) => request('/metrics', { signal }),
  trends: async (signal) => {
    // Pandas can emit bare NaN for missing observations through Flask.
    const response = await fetch(apiRoot + '/amr-trends', { signal, cache: 'no-store', headers: { Accept: 'application/json' } });
    assertSuccess(response);
    return JSON.parse((await response.text()).replace(/("(?:[^"\\]|\\.)*")|\bNaN\b/g, (match, quoted) => quoted ?? 'null'));
  },
  cohort: (signal) => request('/cohort-stats', { signal }),
  diagnose: (body, signal) => request('/diagnose', { body, signal }),
  diagnoseStream: async (body, signal) => {
    const response = await post('/diagnose/stream', body, signal, 'application/x-ndjson');
    if ([404, 405, 501].includes(response.status)) return null;
    assertSuccess(response);
    if (!response.headers.get('content-type')?.includes('application/x-ndjson')) {
      await response.body?.cancel().catch(() => {});
      throw new Error('The server returned an unexpected analysis response.');
    }
    if (!response.body) throw new Error('The server returned an empty analysis stream.');
    return response.body;
  },
  recommendations: (body, signal) => request('/recommendations', { body, signal }),
};
