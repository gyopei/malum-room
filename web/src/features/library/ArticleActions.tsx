import { useState } from "react";
import { LineIcon } from "../../components/LineIcon";
import { useRoomHost } from "../../host/room-host";
import { QuietButton } from "./QuietButton";
import { useMarkRead, useRemoveArticle } from "./use-library";

interface Props {
  id: number;
  /** できたら呼ぶ。できなければ、そう伝えて、もう一度試せるようにする */
  onDone: () => void;
}

/** 記事の下に出す、読んだ後にできること。 */
export function ArticleActions({ id, onDone }: Props) {
  const [isConfirming, setIsConfirming] = useState(false);
  return (
    <div className="border-line mt-12 border-t pt-5">
      {isConfirming ? (
        <ConfirmRemoval
          id={id}
          onDone={onDone}
          onCancel={() => {
            setIsConfirming(false);
          }}
        />
      ) : (
        <Choices
          id={id}
          onDone={onDone}
          onRemove={() => {
            setIsConfirming(true);
          }}
        />
      )}
    </div>
  );
}

function Choices({ id, onDone, onRemove }: Props & { onRemove: () => void }) {
  const words = useRoomHost().contents.words.library;
  const { mutate, isPending, isError } = useMarkRead();
  return (
    <>
      {isError && <Failure message={words.markUnreadFailed} />}
      <div className="flex flex-wrap gap-2">
        <QuietButton
          disabled={isPending}
          onClick={() => {
            mutate({ id, read: false }, { onSuccess: onDone });
          }}
        >
          未読に戻す
        </QuietButton>
        <QuietButton disabled={isPending} onClick={onRemove}>
          <span className="text-ink-dim flex items-center gap-1.5">
            <LineIcon
              path="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"
              className="size-4"
            />
            棚から外す
          </span>
        </QuietButton>
      </div>
    </>
  );
}

function ConfirmRemoval({
  id,
  onDone,
  onCancel,
}: Props & { onCancel: () => void }) {
  const words = useRoomHost().contents.words.library;
  const { mutate, isPending, isError } = useRemoveArticle();
  return (
    <>
      {isError && <Failure message={words.removeFailed} />}
      <fieldset disabled={isPending}>
        <legend className="text-ink-dim mb-3 text-sm">
          {words.confirmRemoval}
        </legend>
        {/* 「棚から外す」を続けて2回押しても外れないように、同じ場所に「外す」を置かず、「やめる」を選んでおく */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              mutate({ id }, { onSuccess: onDone });
            }}
            className="bg-accent min-h-11 rounded-full px-4 text-sm font-bold text-white transition-opacity hover:opacity-85 disabled:opacity-40"
          >
            外す
          </button>
          <QuietButton autoFocus onClick={onCancel}>
            やめる
          </QuietButton>
        </div>
      </fieldset>
    </>
  );
}

function Failure({ message }: { message: string }) {
  return (
    <p role="alert" className="text-danger mb-4 text-sm">
      {message}
    </p>
  );
}
