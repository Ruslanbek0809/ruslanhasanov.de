import { readFileSync, realpathSync, statSync } from 'node:fs';
import { extname, join, sep } from 'node:path';

const types = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

/** Both Chrome checks serve a static build. Resolve symlinks before checking the boundary. */
export function serveDist(dist) {
  const root = realpathSync(dist);
  function lookup(path) {
    try {
      const file = realpathSync(join(root, path));
      if (file.startsWith(root + sep) && statSync(file).isFile()) return file;
    } catch {
      // Missing file or invalid filesystem path.
    }
  }

  return (req, res) => {
    let path;
    try {
      path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.statusCode = 400;
      return res.end();
    }
    const file = lookup(path.endsWith('/') ? path + 'index.html' : path);
    if (!file) res.statusCode = 404;
    const target = file ?? lookup('404.html');
    if (!target) return res.end();
    res.setHeader('content-type', types[extname(target)] ?? 'application/octet-stream');
    res.end(readFileSync(target));
  };
}
