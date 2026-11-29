
import { useEffect, useState } from 'react';
import { pages } from '../components/workspacePages.js';

function readPage() {
  const key = window.location.hash.slice(1);
  return pages.some((page) => page.key === key) ? key : 'overview';
}

export function useWorkspacePage() {
  const [page, setPage] = useState(readPage);

  useEffect(() => {
    function navigate() {
      setPage(readPage());
      window.scrollTo(0, 0);
      document.getElementById('workspace-main')?.focus({ preventScroll: true });
    }

    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  return page;
}
