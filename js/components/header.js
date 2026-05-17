// Shared site header injected into <header data-site-header> on every page.

import { mountThemeToggle } from './theme.js';

export function mountHeader(currentPath = '') {
  const host = document.querySelector('[data-site-header]');
  if (!host) return;
  const base = computeBase();
  const link = (href, label) => {
    const isActive = currentPath === href || currentPath.startsWith(href + '/');
    return `<a class="nav-link${isActive ? ' active' : ''}" href="${base}${href}">${label}</a>`;
  };
  host.innerHTML = `
    <div class="nav">
      <a class="brand" href="${base}index.html">
        <span class="brand-mark">♪</span>
        <span>Fretboard&nbsp;Trainer</span>
      </a>
      <nav class="nav-links">
        ${link('index.html', 'Home')}
        ${link('courses.html', 'Courses')}
        ${link('exercises.html', 'Exercises')}
      </nav>
      <button class="theme-toggle" data-theme-toggle aria-label="Toggle theme">☾</button>
    </div>
  `;
  mountThemeToggle();
}

// Compute relative base so pages in subfolders link to root correctly.
function computeBase() {
  const depth = location.pathname.split('/').filter(Boolean).length;
  // Heuristic: if the current file is in a subfolder of the site root, walk up one.
  // We assume a single level of nesting (/courses/, /exercises/).
  const parts = location.pathname.split('/');
  const last = parts[parts.length - 1];
  const parent = parts[parts.length - 2];
  if (parent && (parent === 'courses' || parent === 'exercises')) return '../';
  return './';
}
