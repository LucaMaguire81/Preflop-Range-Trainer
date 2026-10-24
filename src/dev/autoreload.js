'use strict';

(function () {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  let lastModified = null;
  async function checkForChanges() {
    try {
      const response = await fetch(location.href, { method: 'HEAD', cache: 'no-store' });
      const next = response.headers.get('Last-Modified');
      if (lastModified && next && next !== lastModified) {
        location.reload();
        return;
      }
      lastModified = next;
    } catch {
      // Ignore reload polling errors.
    }
    setTimeout(checkForChanges, 1500);
  }
  checkForChanges();
})();
