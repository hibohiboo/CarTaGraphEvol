import { useState } from 'react';
import { handOf } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import { currentBeat, fillText, playCard, startPlay, type Play as PlayState } from '../game.ts';
import { draftProposal, newIssueUrl, postProposal } from '../proposal.ts';
import type { Scenario } from '../scenario/types.ts';
import { loadToken } from '../token.ts';
import { CardView } from './Card.tsx';

interface Props {
  book: CharacterBook;
  character: Character;
  scenario: Scenario;
  onBack: () => void;
}

export function Play({ book, character, scenario, onBack }: Props) {
  const [play, setPlay] = useState(() => startPlay(scenario, character));
  const hand = handOf(book, character);
  const beat = currentBeat(play);
  const fill = (t: string) => fillText(t, book, character);
  const put = (card: Card) => {
    setPlay((p) => playCard(p, card));
    window.scrollTo(0, 0);
  };

  return (
    <section className="play">
      <p className="prog">{scenario.title}</p>
      {play.last ? (
        <div className="outcome">
          <p className="played">「{play.last.card.name}」を出した</p>
          <Prose lines={play.last.outcome.text} fill={fill} />
          {typeof play.last.outcome.from === 'number' ? (
            <p className="origin">#{play.last.outcome.from} の提案から</p>
          ) : null}
        </div>
      ) : null}
      <h1>{beat.title}</h1>
      <div className="text">
        <Prose lines={beat.text} fill={fill} />
      </div>
      {beat.end ? (
        <End
          play={play}
          onAgain={() => {
            setPlay(startPlay(scenario, character));
          }}
          onBack={onBack}
        />
      ) : (
        <div>
          <p className="lbl">札を1枚出す</p>
          <div className="hand">
            {beat.sceneCards.map((c) => (
              <CardView
                key={c.card.id}
                card={c.card}
                label={`場面の札・${c.card.kind}`}
                onPlay={() => {
                  put(c.card);
                }}
              />
            ))}
            {hand.map((c) => {
              const tried = play.tried.includes(c.id);
              return (
                <CardView
                  key={c.id}
                  card={c}
                  disabled={tried}
                  {...(tried ? { note: 'この場面では、もう出した' } : {})}
                  onPlay={() => {
                    put(c);
                  }}
                />
              );
            })}
          </div>
          <BlankCard play={play} hand={hand} />
        </div>
      )}
    </section>
  );
}

function Prose({ lines, fill }: { lines: string[]; fill: (t: string) => string }) {
  // 同じ文が2度出ることもあるので、順番も key に入れる
  return lines.map((t, i) => <p key={`${String(i)}:${t}`}>{fill(t)}</p>);
}

function End({
  play,
  onAgain,
  onBack,
}: {
  play: PlayState;
  onAgain: () => void;
  onBack: () => void;
}) {
  return (
    <div className="end">
      <h2>足跡</h2>
      <ol className="footprints">
        {play.footprints.map((f, i) => (
          <li key={`${String(i)}:${f.card.id}`}>
            {play.scenario.beats[f.beatId]?.title ?? f.beatId}：「{f.card.name}」（{f.card.kind}）
          </li>
        ))}
      </ol>
      <div className="row">
        <button type="button" onClick={onAgain}>
          もう一度
        </button>
        <button type="button" className="secondary" onClick={onBack}>
          冒険者証へ
        </button>
      </div>
    </div>
  );
}

type Sent =
  | { at: 'idle' | 'sending' }
  | { at: 'done'; number: number; url: string }
  | { at: 'error'; message: string };

/** 白紙の札：手札に無いことを書いて出すと、提案になる */
function BlankCard({ play, hand }: { play: PlayState; hand: Card[] }) {
  const [wish, setWish] = useState('');
  const [sent, setSent] = useState<Sent>({ at: 'idle' });

  const send = () => {
    if (!wish.trim()) {
      setSent({ at: 'error', message: 'したいことを書いてください' });
      return;
    }
    const draft = draftProposal(play, hand, wish);
    const token = loadToken();
    if (!token) {
      window.open(newIssueUrl(draft), '_blank', 'noopener');
      setSent({
        at: 'error',
        message:
          'トークンが無いので、GitHub の画面で送ってください（「設定」で入れると、ここから送れます）',
      });
      return;
    }
    setSent({ at: 'sending' });
    postProposal(draft, token)
      .then((issue) => {
        setWish('');
        setSent({ at: 'done', number: issue.number, url: issue.html_url });
      })
      .catch((e: unknown) => {
        setSent({ at: 'error', message: e instanceof Error ? e.message : '送れませんでした' });
      });
  };

  return (
    <details className="card blank">
      <summary>
        <span className="card-top">
          <i>白</i>白紙の札
        </span>
        <span className="card-name">手札に無いことをする</span>
        <span className="card-text">
          書いて出すと、作者への提案になる。取り込まれたら、次からこの場面で出せる札になる。
        </span>
      </summary>
      <textarea
        rows={3}
        placeholder="どうしたい？（1文でよい）"
        aria-label="したいこと"
        value={wish}
        onChange={(e) => {
          setWish(e.target.value);
        }}
      />
      <button type="button" onClick={send} disabled={sent.at === 'sending'}>
        白紙の札を出す
      </button>
      <p className="status">
        {sent.at === 'sending' ? '送っています…' : null}
        {sent.at === 'error' ? sent.message : null}
        {sent.at === 'done' ? (
          <>
            送りました：
            <a href={sent.url} target="_blank" rel="noopener noreferrer">
              #{sent.number}
            </a>
          </>
        ) : null}
      </p>
    </details>
  );
}
