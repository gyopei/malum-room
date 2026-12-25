import { QuietButton } from "../../components/QuietButton";

interface Props {
  message: string;
  onRetry: () => unknown;
}

/** 開けなかったことを伝え、もう一度試せるようにする。 */
export function Retry({ message, onRetry }: Props) {
  return (
    <div className="py-10 text-center">
      <p role="alert" className="text-danger mb-3 text-sm">
        {message}
      </p>
      <QuietButton
        onClick={() => {
          onRetry();
        }}
      >
        もう一度
      </QuietButton>
    </div>
  );
}
