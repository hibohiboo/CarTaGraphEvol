import type { Beat } from '@cartagraph/core/scenario/types.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { LinesField } from '../../../components/form/LinesField.tsx';
import { AnswersForm } from './AnswersForm.tsx';
import { BattleForm } from './battle/BattleForm.tsx';
import type { AnswerOption, FormContext } from './context.ts';
import { DealtForm } from './DealtForm.tsx';
import { SceneFields } from '../board/SceneFields.tsx';
import { SceneCardsForm } from './SceneCardsForm.tsx';

const KIND_OPTIONS: AnswerOption[] = KINDS.map((k) => ({ key: k, label: k }));

/**
 * 場面のフォーム（#168）：題・種別・フェイズ・目的・終わり条件・場面の文・いまの状況・結末か、と、配る札・戦闘・場面の札・札に応じた結果・系統に応じた結果の部品。
 * 酒場に登録する仲間（join）は、このフォームでは直さず、そのまま残す
 */
export function BeatForm({
  beat,
  cards,
  ctx,
  onChange,
}: {
  beat: Beat;
  /** 札に応じた結果の相手にできる札 */
  cards: AnswerOption[];
  ctx: FormContext;
  onChange: (b: Beat) => void;
}) {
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
      <SceneFields beat={beat} autoPhase={ctx.autoPhase} onChange={onChange} />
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
      {beat.join ? (
        <p className="part-note">酒場に登録する仲間は、このフォームでは直せない（そのまま残す）</p>
      ) : null}
      <DealtForm
        title="配る札"
        dealt={beat.deal ?? []}
        ctx={ctx}
        onChange={(deal) => {
          onChange(setOptional(beat, 'deal', deal.length > 0 ? deal : undefined));
        }}
      />
      <BattleForm
        battle={beat.battle}
        beats={ctx.beats}
        onChange={(battle) => {
          onChange(setOptional(beat, 'battle', battle));
        }}
      />
      <SceneCardsForm
        cards={beat.sceneCards}
        ctx={ctx}
        onChange={(sceneCards) => {
          onChange({ ...beat, sceneCards });
        }}
      />
      <AnswersForm
        title="札に応じた結果"
        answers={beat.byCard}
        options={cards}
        ctx={ctx}
        onChange={(byCard) => {
          onChange({ ...beat, byCard });
        }}
      />
      <AnswersForm
        title="系統に応じた結果"
        answers={beat.byKind}
        options={KIND_OPTIONS}
        ctx={ctx}
        onChange={(byKind) => {
          onChange({ ...beat, byKind });
        }}
      />
    </div>
  );
}
