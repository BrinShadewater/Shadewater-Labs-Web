import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './pages/BrineSpace.css'
import './components/tool-release.css'
import App from './App.tsx'
import { pageImports } from './lib/pageImports'
import { recordChatgptVisit } from './lib/projectClicks'
import { parseLocation } from './lib/routes'

async function mount() {
  const { page } = parseLocation(window.location.pathname);
  recordChatgptVisit(page);
  const loadPage = pageImports[page as keyof typeof pageImports] ?? pageImports['not-found'];
  // Keep the prerendered page usable while its interactive module downloads.
  const { default: Page } = await loadPage();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App initialPage={page} InitialPage={Page} />
    </StrictMode>,
  );
}

void mount().catch(error => {
  console.error('Unable to start Shadewater Labs', error);
  // Leave the server-rendered links and article in place. A full reload also
  // refreshes the module URLs if a visitor has an older copy of the HTML.
  const notice = document.createElement('div');
  notice.className = 'static-notice';
  notice.setAttribute('role', 'status');
  notice.textContent = 'Interactive controls couldn’t load.';
  const retry = document.createElement('button');
  retry.className = 'reload-page';
  retry.textContent = 'Reload page';
  retry.addEventListener('click', () => window.location.reload());
  notice.append(retry);
  const header = document.querySelector('[data-prerender-route] .mast');
  if (header) header.after(notice);
  else document.getElementById('root')?.prepend(notice);
});
