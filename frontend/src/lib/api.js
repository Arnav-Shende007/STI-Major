
const apiRoot = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

async function request(path, { signal, body } = {}) {
  const response = await fetch(apiRoot + path, {
    signal,
    cache: 'no-store',
    headers: body ? { Accept: 'application/json', 'Content-Type': 'application/json' } : { Accept: 'application/json' },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw new Error('The service returned HTTP ' + response.status + '.');
  return response.json();
}

export const api = {
  health: (signal) => request('/health', { signal }),
  cases: (signal) => request('/cases', { signal }),
  metrics: (signal) => request('/metrics', { signal }),
  trends: async (signal) => {
    // Pandas can emit bare NaN for missing observations through Flask.
    const response = await fetch(apiRoot + '/amr-trends', { signal, cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('The service returned HTTP ' + response.status + '.');
    return JSON.parse((await response.text()).replace(/("(?:[^"\\]|\\.)*")|\bNaN\b/g, (match, quoted) => quoted ?? 'null'));
  },
  cohort: (signal) => request('/cohort-stats', { signal }),
  diagnose: (body, signal) => request('/diagnose', { body, signal }),
  recommendations: (body, signal) => request('/recommendations', { body, signal }),
};
