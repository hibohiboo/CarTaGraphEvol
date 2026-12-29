import type { Message } from '@cartagraph/core/game/footprint/messages.ts';
import type { Last } from '@cartagraph/core/game/footprint/footprint.ts';
import { MessageWindow } from './MessageWindow.tsx';
import { Outcome } from './Outcome.tsx';

export function ListenScene({
  last,
  messages,
  at,
  show,
  onDone,
  onAt,
}: {
  last: Last | undefined;
  messages: Message[];
  at: number;
  show: (m: Message) => string;
  onDone: () => void;
  onAt: (at: number) => void;
}) {
  return (
    <>
      {last ? <Outcome last={last} /> : null}
      <MessageWindow messages={messages} show={show} onDone={onDone} at={at} onAt={onAt} />
    </>
  );
}
