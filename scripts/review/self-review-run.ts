/** self-review.ts を、コマンドから使う（#190）：npm run review -- snapshot ／ done <番号> ／ check */
import { done, snapshot, whyReview } from './self-review.ts';

const [command, tree] = process.argv.slice(2);

if (command === 'snapshot') {
  process.stdout.write(`${snapshot()}\n`);
} else if (command === 'done' && tree) {
  done(tree);
} else if (command === 'check') {
  const why = whyReview();
  if (why !== undefined) {
    process.stderr.write(`${why}。手順は .claude/skills/self-review/SKILL.md\n`);
    process.exitCode = 1;
  }
} else {
  process.stderr.write('使い方：npm run review -- snapshot ／ done <番号> ／ check\n');
  process.exitCode = 1;
}
