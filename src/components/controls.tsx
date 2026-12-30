"use client";
import type { ComponentProps, ReactNode } from "react";
import { Spinner, useDelayedActive } from "./navigation-feedback";
import { X, SearchX, UserRound, ArrowLeft } from "lucide-react";
import Link from "./navigation-feedback";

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

export function RouteEmpty({title,description,action,href,secondary,icon="missing"}:{
  title:string;description:string;action:string;href:string;secondary?:{label:string;href:string};icon?:"missing"|"account";
}) {
  return <section className="route-empty" aria-labelledby="route-empty-title">
    <div className="route-empty-icon">{icon==="account" ? <UserRound aria-hidden="true"/> : <SearchX aria-hidden="true"/>}</div>
    <h1 id="route-empty-title">{title}</h1>
    <p>{description}</p>
    <div className="route-empty-actions">
      <Link className="btn primary" href={href}>{action}<ArrowLeft size={19} aria-hidden="true"/></Link>
      {secondary && <Link className="section-link" href={secondary.href}>{secondary.label}</Link>}
    </div>
  </section>;
}
