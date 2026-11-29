
import { api } from '../../lib/api.js';

let previousAnalysis = Promise.resolve();

export function runCaseAnalysis(payload, signal) {
  // Flask's Grad-CAM hooks share model state. Finish a dispatched request before sending the next.
  const analysis = previousAnalysis.then(() => {
    signal.throwIfAborted();
    return api.diagnose(payload);
  });
  previousAnalysis = analysis.catch(() => {});
  return analysis;
}
