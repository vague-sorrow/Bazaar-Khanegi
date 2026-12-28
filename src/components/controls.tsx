"use client";
import type { ComponentProps, ReactNode } from "react";
import { Spinner, useDelayedActive } from "./navigation-feedback";
import { X } from "lucide-react";

export function PrimaryButton({ pending=false, children, ...props }: ComponentProps<"button"> & {pending?:boolean}) {
  const visible = useDelayedActive(pending);
  return <button className="primary" {...props} aria-busy={pending || undefined}>{visible && <Spinner/>}{children}</button>;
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
