import { useState } from "react";
import {
  PROFILE_TEXT_MAX,
  type Profile,
} from "../../../../../contract/library";
import { useRoomHost } from "../../../host/room-host";
import { useSaveProfile, useShelf } from "../use-library";

/** 関心プロファイルを書くところ。 */
export function ProfileEditor() {
  const { data } = useShelf();
  return data && <ProfileForm profile={data.profile} />;
}

function ProfileForm({ profile }: { profile: Profile | null }) {
  const words = useRoomHost().contents.words.profile;
  const [interests, setInterests] = useState(profile?.interests ?? "");
  const [avoid, setAvoid] = useState(profile?.avoid ?? "");
  const [isMissing, setIsMissing] = useState(false);
  const { mutate, reset, isPending, isSuccess, isError } = useSaveProfile();
  const problem = isMissing
    ? words.interestsMissing
    : isError && words.saveFailed;

  return (
    <form
      className="pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (interests.trim()) mutate({ interests, avoid });
        else setIsMissing(true);
      }}
      onChange={() => {
        // 書き足したら、前に保存したときの知らせは消す
        setIsMissing(false);
        reset();
      }}
    >
      <h1 className="font-display text-2xl">関心プロファイル</h1>
      <Field
        label="集めるもの"
        rows={5}
        value={interests}
        onChange={setInterests}
      />
      <Field label="避けるもの" rows={3} value={avoid} onChange={setAvoid} />
      {problem && (
        <p role="alert" className="text-danger mt-3 text-sm">
          {problem}
        </p>
      )}
      {isSuccess && (
        <p role="status" className="text-ink-dim mt-3 text-sm">
          {words.saved}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="bg-ink mt-4 min-h-12 w-full rounded-full font-bold text-black transition-opacity hover:opacity-85 disabled:opacity-40"
      >
        {isPending ? words.saving : "保存する"}
      </button>
    </form>
  );
}

interface FieldProps {
  label: string;
  rows: number;
  value: string;
  onChange: (text: string) => void;
}

function Field({ label, rows, value, onChange }: FieldProps) {
  return (
    <label className="mt-6 block text-sm font-bold">
      {label}
      <textarea
        rows={rows}
        maxLength={PROFILE_TEXT_MAX}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="border-line bg-surface mt-2 block w-full rounded-2xl border p-3 text-base leading-relaxed font-normal"
      />
    </label>
  );
}
