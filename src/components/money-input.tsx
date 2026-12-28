"use client";
import type { InputHTMLAttributes } from "react";
import { moneyDigits, moneyDisplay } from "@/domain/format";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (raw: string) => void;
  strict?: boolean;
};
export function MoneyInput({value, onValueChange, strict=false, ...props}: Props) {
  return <input {...props} type="text" inputMode="numeric" value={moneyDisplay(value)}
    onChange={event => {
      const input=event.currentTarget;
      const raw=input.value, caret=input.selectionStart ?? raw.length;
      const before=moneyDigits(raw.slice(0,caret),strict);
      const n=before.replace(/[^۰-۹]/g,"").length;
      const next=moneyDigits(raw,strict);
      const display=moneyDisplay(next);
      onValueChange(next);
      if (!/^[۰-۹]*$/.test(next)) return;
      // Preserve the digit-relative cursor position when a grouping separator appears.
      requestAnimationFrame(() => {
        if (document.activeElement !== input || input.value !== display) return;
        let offset=0, digits=0;
        while (offset < display.length && digits < n) {
          if (/[۰-۹]/.test(display[offset])) digits++;
          offset++;
        }
        input.setSelectionRange(offset,offset);
      });
    }}
  />;
}
