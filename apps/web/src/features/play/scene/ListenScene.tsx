import type { Message } from '@cartagraph/core/game/messages.ts';
import type { Play } from '@cartagraph/core/game/play.ts';
import { MessageWindow } from './MessageWindow.tsx';
import { Outcome } from './Outcome.tsx';

/** 応えと場面の説明を、メッセージの窓で読んでいるところ（#50）。readKey が変わると、1通目から読み直す */
export function ListenScene({
  play,
  messages,
  readKey,
  show,
  onDone,
  onAt,
}: {
  play: Play;
  messages: Message[];
  readKey: number;
  show: (m: Message) => string;
  onDone: () => void;
  onAt?: (at: number) => void;
}) {
  return (
    <>
      {play.last ? <Outcome last={play.last} /> : null}
      <MessageWindow key={readKey} messages={messages} show={show} onDone={onDone} onAt={onAt} />
    </>
  );
}
