/**
 * Runs before the page is drawn (src/layouts/BaseLayout.astro). The navigation bar plays its opening only
 * when a visitor arrives on the site; between our own pages it stays still, like a bar that never left.
 */
if (!document.referrer.startsWith(`${location.origin}/`)) {
  document.documentElement.classList.add('is-arriving');
}
