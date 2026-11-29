
import { useEffect, useState } from 'react';

const pending = { status: 'loading', data: null };

export function useResource(load, enabled = true) {
  const [state, setState] = useState(pending);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setState({ status: 'ready', data }); },
      (error) => { if (!controller.signal.aborted) setState({ status: 'error', error }); },
    );
    return () => controller.abort();
  }, [attempt, enabled, load]);

  return {
    ...state,
    retry() {
      setState(pending);
      setAttempt((number) => number + 1);
    },
  };
}
