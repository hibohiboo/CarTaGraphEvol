import type { Message } from '@cartagraph/core/game/messages.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { MessageWindow } from './MessageWindow.tsx';
import { Outcome } from './Outcome.tsx';

/** 結果とシーンの描写を、メッセージの窓で読んでいるところ（#50）。何通目かは at で受け取る（#125） */
export function ListenScene({
  play,
  messages,
  at,
  show,
  onDone,
  onAt,
}: {
  play: Play;
  messages: Message[];
  at: number;
  show: (m: Message) => string;
  onDone: () => void;
  onAt: (at: number) => void;
}) {
  return (
    <>
      {play.last ? <Outcome last={play.last} /> : null}
      <MessageWindow messages={messages} show={show} onDone={onDone} at={at} onAt={onAt} />
    </>
  );
}
