import {
  autoTypeOf,
  PHASE_IDS,
  PHASES,
  SCENE_TYPES,
  type Phase,
} from '@cartagraph/core/board/phase.ts';
import type { Beat } from '@cartagraph/core/scenario/types.ts';
import { withNote } from '@cartagraph/core/scenario/write.ts';
import { beatTypeSchema, phaseSchema } from '@cartagraph/schema/game/scenario.ts';
import { AimGuide } from '../../../components/guide/AimGuide.tsx';
import { Help } from '../../../components/guide/Help.tsx';

/** 場面の種別・フェイズ・目的・終わり条件（#237）。書く人のためのもので、遊ぶ画面には出さない。戦闘と結末の種別と、フェイズは自動で付き、選べばそちらを優先する */
export function SceneFields({
  beat,
  autoPhase,
  onChange,
}: {
  beat: Beat;
  /** フェイズを選ばないときの、この場面のフェイズ */
  autoPhase: Phase;
  onChange: (b: Beat) => void;
}) {
  const auto = autoTypeOf(beat);
  return (
    <>
      <label className="field-block">
        <span className="field-label">場面の種別</span>
        <select
          value={beat.type ?? ''}
          onChange={(e) => {
            onChange(withNote(beat, { type: beatTypeSchema.safeParse(e.target.value).data }));
          }}
        >
          <option value="">{auto ? `${SCENE_TYPES[auto]}（自動）` : '選ばない'}</option>
          {beatTypeSchema.options.map((t) => (
            <option key={t} value={t}>
              {SCENE_TYPES[t]}
            </option>
          ))}
        </select>
      </label>
      <label className="field-block">
        <span className="field-label">フェイズ</span>
        <select
          value={beat.phase ?? ''}
          onChange={(e) => {
            onChange(withNote(beat, { phase: phaseSchema.safeParse(e.target.value).data }));
          }}
        >
          <option value="">{PHASES[autoPhase]}（自動）</option>
          {PHASE_IDS.map((p) => (
            <option key={p} value={p}>
              {PHASES[p]}
            </option>
          ))}
        </select>
      </label>
      <label className="field-block">
        <span className="field-label">目的（この場面で、何が起きてほしいか）</span>
        <input
          value={beat.aim ?? ''}
          onChange={(e) => {
            onChange(withNote(beat, { aim: e.target.value }));
          }}
        />
      </label>
      <label className="field-block">
        <span className="field-label">終わり条件（何が決まったら、次へ移るか）</span>
        <input
          value={beat.until ?? ''}
          onChange={(e) => {
            onChange(withNote(beat, { until: e.target.value }));
          }}
        />
      </label>
      <Help about="目的と終わり条件">
        <AimGuide />
      </Help>
    </>
  );
}
