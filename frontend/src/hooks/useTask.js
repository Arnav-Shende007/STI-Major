
import { useEffect, useRef, useState } from 'react';

const idle = { status: 'idle', data: null };

export function useTask(run) {
  const [state, setState] = useState(idle);
  const controller = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  function reset() {
    controller.current?.abort();
    setState(idle);
  }

  async function execute(payload, context) {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setState({ status: 'loading', context });
    try {
      const data = await run(payload, request.signal, (progress) => {
        if (!request.signal.aborted) setState((current) => ({ ...current, progress }));
      });
      if (!request.signal.aborted) setState((current) => ({ ...current, status: 'ready', context, data }));
    } catch (error) {
      if (!request.signal.aborted) setState((current) => ({ ...current, status: 'error', context, error }));
    }
  }

  return { ...state, execute, reset };
}
