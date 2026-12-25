/** 日時（ISO 8601）を、「2026/12/24」のように日だけで見せる */
export const dayOf = (at: string): string => new Date(at).toLocaleDateString('ja-JP');
