"use client";
import { useState } from "react";
import { ClipboardList, Check, MessageCircle, X } from "lucide-react";
import { Dialog } from "@/components/dialog";
import { useMarket } from "@/app/providers";
import type { Card, Decision } from "@/domain/types";
import { statuses, isOpen } from "@/domain/request";
import { Summary } from "./shared";
const actions = {
  coordination: "هماهنگی بیشتر",
  accepted: "پذیرش درخواست",
  rejected: "رد درخواست",
  cancelled: "لغو درخواست",
};
export function RequestCard({
  card: c,
  reply,
}: {
  card: Card;
  reply: () => void;
}) {
  const { act, busy, data, cancel } = useMarket();
  const buyer = c.snapshot.buyerId === data.account!.id;
  const [choice, choose] = useState<{ to: Decision; version: number }>(),
    [body, set] = useState(""),
    [failed, fail] = useState(false);
  const pending = data.pending.find(
    (p) => p.action.type === "decision" && p.action.id === c.id,
  );
  function close() {
    choose(undefined);
    set("");
    fail(false);
  }
  const buttons: Decision[] = buyer
    ? ["cancelled"]
    : c.status === "pending"
      ? ["coordination", "accepted", "rejected"]
      : ["accepted", "rejected"];
  const stale = choice && c.version !== choice.version;
  const ask = choice?.to === "coordination";
  return (
    <div className="order request-order-card" tabIndex={-1} id={"card-" + c.id}>
      <div className="row request-order-heading">
        <strong>
          <ClipboardList size={20} aria-hidden="true" />
          درخواست سفارش
        </strong>
        <b className={"state " + c.status}>{statuses[c.status]}</b>
      </div>
      <Summary s={c.snapshot} />
      {isOpen(c.status) && (
        <div className="actions request-order-actions">
          {isOpen(c.status) &&
            buttons.map((to) => (
              <button
                key={to}
                disabled={busy || !!pending}
                className={
                  to === "accepted"
                    ? "primary"
                    : to === "coordination"
                      ? "request-action-secondary"
                      : "request-action-danger"
                }
                onClick={() => choose({ to, version: c.version })}
              >
                {to === "accepted" ? (
                  <Check size={17} aria-hidden="true" />
                ) : to === "coordination" ? (
                  <MessageCircle size={17} aria-hidden="true" />
                ) : (
                  <X size={17} aria-hidden="true" />
                )}
                {actions[to]}
              </button>
            ))}
          {c.status === "coordination" && (
            <button onClick={reply}>پیام مرتبط</button>
          )}
        </div>
      )}
      {choice && (
        <Dialog title={actions[choice.to]} close={close}>
          <p>
            {c.snapshot.title} · {statuses[c.status]}
          </p>
          {stale ? (
            <p role="alert">وضعیت تغییر کرده است. کارت را دوباره بررسی کنید.</p>
          ) : (
            <>
              {choice.to === "accepted" && (
                <p>پذیرش فقط توافق اولیه برای ادامه هماهنگی است.</p>
              )}
              {(ask || choice.to === "rejected") && (
                <label className="field">
                  {ask ? "پیام مرتبط با درخواست" : "توضیح رد (اختیاری)"}
                  <textarea
                    data-initial-focus
                    disabled={busy || !!pending}
                    value={body}
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
              )}
              {failed && <p role="alert">ثبت کامل نشد. وضعیت را بررسی کنید.</p>}
              <div className="actions">
                <button
                  className="primary"
                  disabled={busy || (ask && !body.trim())}
                  onClick={async () => {
                    if (
                      await act(
                        pending?.action ?? {
                          type: "decision",
                          id: c.id,
                          version: choice.version,
                          to: choice.to,
                          text: body,
                        },
                        pending?.operationId,
                      )
                    ) {
                      close();
                      requestAnimationFrame(() =>
                        document.getElementById("card-" + c.id)?.focus(),
                      );
                    } else fail(true);
                  }}
                >
                  {pending ? "تلاش دوباره" : ask ? "ارسال" : "تأیید"}
                </button>
                {pending && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      cancel(pending.operationId, pending.action);
                      close();
                    }}
                  >
                    لغو اقدام
                  </button>
                )}
              </div>
            </>
          )}
          <button onClick={close}>انصراف</button>
        </Dialog>
      )}
    </div>
  );
}
