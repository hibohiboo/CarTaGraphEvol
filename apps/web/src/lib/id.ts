/** 重ならない番号。ローカルの http でも使えるように、randomUUID でなく getRandomValues で作る */
export const newId = (): string =>
  [...crypto.getRandomValues(new Uint8Array(12))]
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
