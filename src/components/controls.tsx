import type { ComponentProps, ReactNode } from "react";
import { X } from "lucide-react";

export function PrimaryButton(props: ComponentProps<"button">) {
  return <button className="primary" {...props} />;
}

export function Field({ children }: { children: ReactNode }) {
  return <label className="field">{children}</label>;
}

export function SelectField({
  label,
  ...props
}: ComponentProps<"select"> & { label: string }) {
  return (
    <Field>
      {label}
      <select {...props} />
    </Field>
  );
}

export function FilterChip({
  label,
  remove,
}: {
  label: string;
  remove: () => void;
}) {
  return (
    <button className="chip" aria-label={"حذف فیلتر " + label} onClick={remove}>
      <X aria-hidden="true" />
      {label}
    </button>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}
