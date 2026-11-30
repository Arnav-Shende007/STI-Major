
import { api } from '../../lib/api.js';
import { readEventStream } from '../../lib/readEventStream.js';

let previousAnalysis = Promise.resolve();

async function streamCase(payload, signal, onProgress) {
  const stream = await api.diagnoseStream(payload, signal);
  if (!stream) {
    onProgress({ mode: 'legacy' });
    // A legacy server can still be working after a browser stops waiting.
    return api.diagnose(payload);
  }

  let progress = { mode: 'live', stages: {}, outputs: {}, elapsedMs: 0, activeStage: null };
  let finished = false;
  onProgress(progress);

  await readEventStream(stream, (event) => {
    if (finished) return;
    signal.throwIfAborted();
    progress = { ...progress, elapsedMs: Math.max(progress.elapsedMs, event.elapsed_ms ?? 0) };
    if (event.type === 'stage') {
      progress.stages = { ...progress.stages, [event.stage]: event };
      progress.activeStage = event.status === 'running' ? event.stage : null;
    } else if (event.type === 'output') {
      progress.outputs = { ...progress.outputs, ...event.values };
    } else if (event.type === 'result') {
      finished = true;
    } else if (event.type === 'error') {
      onProgress(progress);
      throw new Error(event.message);
    }
    onProgress(progress);
  });

  if (!finished || !progress.outputs.predicted_class) throw new Error('The analysis stream ended before the results arrived.');
  return progress.outputs;
}

export function runCaseAnalysis(payload, signal, onProgress = () => {}) {
  const analysis = previousAnalysis.then(() => {
    signal.throwIfAborted();
    return streamCase(payload, signal, onProgress);
  });
  previousAnalysis = analysis.catch(() => {});
  return analysis;
}
