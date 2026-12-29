import { useState, type ComponentType } from 'react';
import { BlankFace } from '../../components/card/BlankFace.tsx';
import { CardView } from '../../components/card/CardView.tsx';
import type { HandItem, HandProps } from '../../components/hand/hand.tsx';
import { currentBeat } from '@cartagraph/core/game/play.ts';
import { fillText } from '@cartagraph/core/card/character.ts';
import { Prose } from '../../features/play/scene/Prose.tsx';
import { book } from '../data.ts';
import { sampleCharacter, sampleItems, startedPlay } from './sample.ts';
import './catalog.css';

const fill = (t: string) => fillText(t, book, sampleCharacter);

export function HandDemo({ hand: Hand }: { hand: ComponentType<HandProps> }) {
  const [played, setPlayed] = useState<HandItem>();
  return (
    <div className="table-frame">
      <div className="table-story">
        <div className="table-field">
          <span className="table-label">場</span>
          {played?.type === 'card' ? <CardView card={played.card} /> : null}
          {played?.type === 'blank' ? <BlankFace /> : null}
          {played ? (
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setPlayed(undefined);
              }}
            >
              手札に戻す
            </button>
          ) : (
            <span className="table-empty">（まだ何も出していない）</span>
          )}
        </div>
        <Prose lines={currentBeat(startedPlay).text} fill={fill} />
      </div>
      <Hand
        items={played ? sampleItems.filter((it) => it !== played) : sampleItems}
        onPlay={setPlayed}
      />
    </div>
  );
}
