import { useState } from 'react';
import { buildPath, parseLocation } from '@/lib/routes';
import { indexHref, projectFolder } from './projectTrail';

function returnLink() {
  const page = typeof window !== 'undefined' ? parseLocation(location.pathname).page : '';
  const origin = typeof window !== 'undefined' && history.state?.projectOrigin;
  const fromToolkit = origin?.toolkit && origin.path === buildPath(page);
  if (origin?.indexSource && origin.path === buildPath(page)) {
    return { fromToolkit: false, fallback: indexHref(origin.indexSource, origin.item) };
  }
  const folder = projectFolder(page);
  const fallback = fromToolkit ? buildPath('toolkit') : buildPath('projects') + (folder ? '?item=' + encodeURIComponent(folder) : '');
  return { fromToolkit, fallback };
}

export function ProjectReturn({className = 'backlink'}: {className?: string}) {
  // The source belongs to this detail view, even while the browser switches between its anchors.
  const [{ fromToolkit, fallback }] = useState(returnLink);
  return (
    <a className={className} data-project-return="" href={fallback} onClick={event => {
      if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return;
      const source = history.state?.projectOrigin;
      if (source?.direct && source.path === location.pathname && history.length > 1) {
        event.preventDefault();
        history.back();
      }
    }}>
      <span aria-hidden="true">← </span>{fromToolkit ? 'Toolkit' : 'Projects'}
    </a>
  );
}
