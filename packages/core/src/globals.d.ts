/**
 * 中核は DOM も Node も読まない（#66）。ブラウザと Node の両方にある関数だけを、ここで宣言する。
 */
declare function structuredClone<T>(value: T): T;
