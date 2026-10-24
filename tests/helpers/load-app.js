'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');

function loadAppHtml() {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  return html.replace(
    /<script\b([^>]*?)\bsrc="([^"]+)"([^>]*)>\s*<\/script>/g,
    (match, before, src, after) => {
      if (/\bdata-dev\b/.test(before + after)) return '';
      const code = fs.readFileSync(path.join(root, src), 'utf8');
      return '<script>\n' + code + '\n</script>';
    },
  );
}

module.exports = { loadAppHtml };
