import { X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
export function Dialog({
  title,
  close,
  children,
  className,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!,
      trigger = document.activeElement;
    d.showModal();
    d.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    return () => {
      d.close();
      if (trigger instanceof HTMLElement)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={title}
      onCancel={(event) => {
        event.stopPropagation();
        close();
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <button type="button" onClick={close}>
          <X aria-hidden="true" /> بستن
        </button>
      </div>
      {children}
    </dialog>
  );
}
