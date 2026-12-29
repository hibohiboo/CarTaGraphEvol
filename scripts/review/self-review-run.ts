/** 使い方：npm run review -- snapshot ／ done <番号> ／ read <番号> ／ check */
import { done, doneReading, snapshot, whyRead, whyReview } from './self-review.ts';

const [command, tree] = process.argv.slice(2);

function check(): void {
  const found = [
    [whyReview(), 'self-review'],
    [whyRead(), 'read-story'],
  ] as const;
  for (const [why, skill] of found) {
    if (why === undefined) continue;
    process.stderr.write(`${why}。手順は .claude/skills/${skill}/SKILL.md\n`);
    process.exitCode = 1;
  }
}

if (command === 'snapshot') {
  process.stdout.write(`${snapshot()}\n`);
} else if (command === 'done' && tree) {
  done(tree);
} else if (command === 'read' && tree) {
  doneReading(tree);
} else if (command === 'check') {
  check();
} else {
  process.stderr.write(
    '使い方：npm run review -- snapshot ／ done <番号> ／ read <番号> ／ check\n',
  );
  process.exitCode = 1;
}
