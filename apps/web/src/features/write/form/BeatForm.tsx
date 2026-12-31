import type { Beat } from '@cartagraph/core/scenario/types.ts';
import { canPace } from '@cartagraph/core/scenario/pace.ts';
import { setOptional } from '@cartagraph/core/scenario/write.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { LinesField } from '../../../components/form/LinesField.tsx';
import { AnswersForm } from './AnswersForm.tsx';
import { BattleForm } from './battle/BattleForm.tsx';
import type { AnswerOption, FormContext } from './context.ts';
import { DealtForm } from './DealtForm.tsx';
import { CastFields } from '../board/CastFields.tsx';
import { SceneFields } from '../board/SceneFields.tsx';
import { SceneCardsForm } from './SceneCardsForm.tsx';

const KIND_OPTIONS: AnswerOption[] = KINDS.map((k) => ({ key: k, label: k }));

/** 欄が消えたあとに残ると、検査に落ちても直せない */
const withoutUnusablePace = (b: Beat): Beat =>
  canPace(b) ? b : setOptional(b, 'paced', undefined);

/** 酒場に登録する仲間（join）は、このフォームでは直さず、そのまま残す */
export function BeatForm({
  beat,
  cards,
  ctx,
  onChange,
}: {
  beat: Beat;
  cards: AnswerOption[];
  ctx: FormContext;
  onChange: (b: Beat) => void;
}) {
  return (
    <div className="beat-form">
      <label className="field-block">
        <span className="field-label">シーン名</span>
        <input
          value={beat.title}
          onChange={(e) => {
            onChange({ ...beat, title: e.target.value });
          }}
        />
      </label>
      <SceneFields beat={beat} autoPhase={ctx.autoPhase} onChange={onChange} />
      <CastFields beat={beat} world={ctx.world} onChange={onChange} />
      <LinesField
        label="シーンの描写（最初に一度だけ表示）"
        lines={beat.text}
        onChange={(text) => {
          onChange({ ...beat, text });
        }}
      />
      {canPace(beat) ? (
        <label className="check">
          <input
            type="checkbox"
            checked={Boolean(beat.paced)}
            onChange={(e) => {
              onChange(setOptional(beat, 'paced', e.target.checked || undefined));
            }}
          />
          描写を1文ずつ送る（読み終えると、状況が出る）
        </label>
      ) : null}
      <LinesField
        label="状況（カードを選ぶ間、表示）"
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
            onChange(withoutUnusablePace(setOptional(beat, 'end', e.target.checked || undefined)));
          }}
        />
        結末のシーン（ここでシナリオが終わる）
      </label>
      {beat.byNature ? (
        <p className="part-note">
          {'{ひとこと}'}に入ることばは、このフォームでは直せない（そのまま残す）
        </p>
      ) : null}
      {beat.epithets ? (
        <p className="part-note">
          {'{二つ名}'}と{'{思い出}'}に入ることばは、このフォームでは直せない（そのまま残す）
        </p>
      ) : null}
      {beat.join ? (
        <p className="part-note">酒場に登録する仲間は、このフォームでは直せない（そのまま残す）</p>
      ) : null}
      {beat.split || beat.group ? (
        <p className="part-note">
          二手に分かれる決まり（split・group・place）は、このフォームでは直せない（そのまま残す）
        </p>
      ) : null}
      <DealtForm
        title="配るカード"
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
          onChange(withoutUnusablePace(setOptional(beat, 'battle', battle)));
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
        title="カードごとの結果"
        answers={beat.byCard}
        options={cards}
        ctx={ctx}
        onChange={(byCard) => {
          onChange({ ...beat, byCard });
        }}
      />
      <AnswersForm
        title="カードの種類ごとの結果"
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
