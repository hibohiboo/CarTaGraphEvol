// 決定の記録（docs/decisions/）だけの textlint の設定（#117）。
// ふだんの設定（.textlintrc.json）から、同じ助詞の重なり（no-doubled-joshi）だけを外す。
// 決定の記録は理由を残すためのもので、言い換えの手間に見合わない。遊ぶ人が見る文や AGENTS.md などは、これまでどおり見る
const base = require('./.textlintrc.json');
const preset = 'preset-ja-technical-writing';

module.exports = {
  ...base,
  rules: { ...base.rules, [preset]: { ...base.rules[preset], 'no-doubled-joshi': false } },
};
