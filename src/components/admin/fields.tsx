import React, { useId } from "react";
import styles from "./admin.module.scss";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: React.ReactNode;
  long?: boolean;
  rows?: number;
  type?: string;
  required?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}

export const Field = ({
  label,
  value,
  onChange,
  hint,
  long,
  rows = 3,
  ...input
}: FieldProps) => {
  const id = useId();
  const shared = {
    id,
    value,
    "aria-describedby": hint ? `${id}-hint` : undefined,
  };
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {long ? (
        <textarea
          {...shared}
          rows={rows}
          required={input.required}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          {...shared}
          {...input}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
};

export type Notice = { text: string; isError?: boolean } | null;

/** Always in the page, so screen readers announce what appears in it. */
export const NoticeLine = ({ notice }: { notice: Notice }) => (
  <p
    role="status"
    className={`${styles.notice} ${notice?.isError ? styles.error : ""}`}
  >
    {notice?.text}
  </p>
);

const STATUS_NAMES: Record<string, string> = {
  live: "Live",
  draft: "Draft",
  changed: "Unpublished changes",
  hidden: "Hidden",
};
export const Status = ({ value }: { value: string }) => (
  <span className={`${styles.status} ${styles[value] ?? ""}`}>
    {STATUS_NAMES[value]}
  </span>
);
