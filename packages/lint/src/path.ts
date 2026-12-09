/**
 * lint のルールが使う、パスの小道具。
 * アプリの「ルール」にも同梱されるので、node:path は使わない。
 */

/** '/' 区切りのパスの '.' と '..' を畳む */
export function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split('/')) {
    if (seg === '..') out.pop();
    else if (seg !== '.' && seg !== '') out.push(seg);
  }
  return out.join('/');
}

/** リポジトリのルートからの相対パス */
export function fromRoot(filename: string, cwd: string): string {
  const f = filename.replaceAll('\\', '/');
  const c = cwd.replaceAll('\\', '/').replace(/\/$/, '');
  return normalize(f.startsWith(`${c}/`) ? f.slice(c.length + 1) : f);
}

/** ファイルのあるフォルダ */
export const dirOf = (path: string): string => path.split('/').slice(0, -1).join('/');
