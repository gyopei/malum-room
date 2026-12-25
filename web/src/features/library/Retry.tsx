interface Props {
  message: string;
  onRetry: () => unknown;
}

/** 開けなかったことを伝え、もう一度試せるようにする。 */
export function Retry({ message, onRetry }: Props) {
  return (
    <div className="py-10 text-center">
      <p role="alert" className="text-danger text-sm">
        {message}
      </p>
      <button
        type="button"
        onClick={() => {
          onRetry();
        }}
        className="border-line hover:bg-surface-raised mt-3 min-h-11 rounded-full border px-4 text-sm transition-colors"
      >
        もう一度
      </button>
    </div>
  );
}
