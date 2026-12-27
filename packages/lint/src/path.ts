/** どこからでも読めるように、node:path は使わない */

export function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split('/')) {
    if (seg === '..') out.pop();
    else if (seg !== '.' && seg !== '') out.push(seg);
  }
  return out.join('/');
}

export function fromRoot(filename: string, cwd: string): string {
  const f = filename.replaceAll('\\', '/');
  const c = cwd.replaceAll('\\', '/').replace(/\/$/, '');
  return normalize(f.startsWith(`${c}/`) ? f.slice(c.length + 1) : f);
}

export const dirOf = (path: string): string => path.split('/').slice(0, -1).join('/');
