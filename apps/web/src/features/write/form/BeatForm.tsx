import type { Beat } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { LinesField } from '../../../components/form/LinesField.tsx';
import { AnswersForm, type AnswerOption } from './AnswersForm.tsx';
import type { BeatOption } from './PlainFields.tsx';
import { SceneCardsForm } from './SceneCardsForm.tsx';

const KIND_OPTIONS: AnswerOption[] = KINDS.map((k) => ({ key: k, label: k }));

/** このフォームでは直さず、そのまま残す部品の名前 */
function keptParts(b: Beat): string[] {
  return [
    b.deal ? '配る札' : '',
    b.battle ? '戦闘' : '',
    b.join ? '酒場に登録する仲間' : '',
  ].filter(Boolean);
}

/**
 * 場面のフォーム（#168）：題・場面の文・いまの状況・結末か、と、場面の札・札に応じた結果・系統に応じた結果の部品
 */
export function BeatForm({
  beat,
  beats,
  cards,
  newCardId,
  onChange,
}: {
  beat: Beat;
  beats: BeatOption[];
  /** 札に応じた結果の相手にできる札 */
  cards: AnswerOption[];
  newCardId: string;
  onChange: (b: Beat) => void;
}) {
  const kept = keptParts(beat);
  return (
    <div className="beat-form">
      <label className="field-block">
        <span className="field-label">場面の題</span>
        <input
          value={beat.title}
          onChange={(e) => {
            onChange({ ...beat, title: e.target.value });
          }}
        />
      </label>
      <LinesField
        label="場面の文（入ったときに一度だけ読む）"
        lines={beat.text}
        onChange={(text) => {
          onChange({ ...beat, text });
        }}
      />
      <LinesField
        label="いまの状況（札を選ぶあいだ見せる）"
        lines={beat.situation ?? []}
        onChange={(situation) => {
          onChange(setOptional(beat, 'situation', situation.length > 0 ? situation : undefined));
        }}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={Boolean(beat.end)}
          onChange={(e) => {
            onChange(setOptional(beat, 'end', e.target.checked || undefined));
          }}
        />
        結末の場面（ここでシナリオが終わる）
      </label>
      {kept.length > 0 ? (
        <p className="part-note">{kept.join('・')}は、このフォームでは直せない（そのまま残す）</p>
      ) : null}
      <SceneCardsForm
        cards={beat.sceneCards}
        beats={beats}
        newId={newCardId}
        onChange={(sceneCards) => {
          onChange({ ...beat, sceneCards });
        }}
      />
      <AnswersForm
        title="札に応じた結果"
        answers={beat.byCard}
        options={cards}
        beats={beats}
        onChange={(byCard) => {
          onChange({ ...beat, byCard });
        }}
      />
      <AnswersForm
        title="系統に応じた結果"
        answers={beat.byKind}
        options={KIND_OPTIONS}
        beats={beats}
        onChange={(byKind) => {
          onChange({ ...beat, byKind });
        }}
      />
    </div>
  );
}
