import { isOpen, reviewRequest } from "../domain/request.ts";
import type { ChatAction } from "../domain/types.ts";
import { conflict, member, type RecordSet, type Owner } from "./records.ts";
import { text } from "../domain/categories.ts";
export function communicate(
  d: RecordSet,
  actor: Owner,
  a: ChatAction,
  time: string,
) {
  const account = d.accounts.find((x) => x.id === actor);
  if (!account || !text(a.id)) throw Error(conflict);
  if (a.type === "decision") {
    const c = d.cards.find((c) => c.id === a.id);
    const t = d.threads.find((t) => t.id === c?.threadId);
    if (
      !c ||
      !t ||
      !member(d, t, actor) ||
      !isOpen(c.status) ||
      c.version !== a.version ||
      typeof a.text !== "string"
    )
      throw Error(conflict);
    const buyer = t.buyerId === actor,
      body = a.text.trim();
    if (
      buyer
        ? a.to !== "cancelled"
        : !["accepted", "rejected", "coordination"].includes(a.to)
    )
      throw Error(conflict);
    if (a.to === "coordination") {
      if (!body || c.status !== "pending") throw Error(conflict);
    } else {
      if (a.to !== "rejected" && body) throw Error(conflict);
      d.openRequests = d.openRequests.filter((r) => r.requestId !== c.id);
    }
    d.events.push({
      seq: d.events.length + 1,
      threadId: t.id,
      author: account.id,
      time,
      type: "decision",
      requestId: c.id,
      text: body,
      from: c.status,
      to: a.to,
    });
    c.status = a.to;
    c.version++;
    return c.id;
  }
  const direct = a.type === "message" && a.thread === true;
  let t = d.threads.find((x) =>
    direct ? x.id === a.id : x.listingId === a.id && x.buyerId === actor,
  );
  const l = d.listings.find((x) => x.id === a.id);
  if (!t) {
    if (direct || !l || l.status !== "active" || l.makerId === account.makerId)
      throw Error(conflict);
    t = {
      id: crypto.randomUUID(),
      buyerId: account.id,
      listingId: l.id,
      makerId: l.makerId,
      title: l.title,
    };
    d.threads.push(t);
  }
  if (!member(d, t, actor)) throw Error(conflict);
  if (a.type === "request") {
    if (
      !l ||
      l.status !== "active" ||
      a.version !== l.version ||
      l.makerId === account.makerId
    )
      throw Error(conflict);
    if (
      d.openRequests.some((r) =>
        d.cards.some((c) => c.id === r.requestId && c.threadId === t.id),
      )
    )
      throw Error("درخواست باز دارید");
    const { errors, total } = reviewRequest(l, a, new Date(time));
    if (Object.keys(errors).length) throw Error(Object.values(errors)[0]);
    const { quantity, options, date, personal, note, delivery } = a;
    const { title, unit, supply, prep, price, makerId } = l;
    const id = crypto.randomUUID();
    d.cards.push({
      id,
      threadId: t.id,
      version: 1,
      status: "pending",
      time,
      snapshot: {
        title,
        unit,
        supply,
        prep,
        price,
        makerId,
        quantity,
        options,
        date,
        personal,
        note,
        delivery,
        total,
        buyer: account.displayName,
        buyerId: account.id,
        maker: d.makers.find((x) => x.id === makerId)!.name,
        listingId: l.id,
      },
    });
    d.openRequests.push({ requestId: id, listingId: l.id });
    d.events.push({
      seq: d.events.length + 1,
      threadId: t.id,
      author: account.id,
      time,
      type: "request",
      requestId: id,
      text: "درخواست سفارش",
    });
    return id;
  }
  if (
    !text(a.text) ||
    (a.requestId !== undefined &&
      !d.cards.some((c) => c.id === a.requestId && c.threadId === t.id))
  )
    throw Error(conflict);
  d.events.push({
    seq: d.events.length + 1,
    threadId: t.id,
    author: account.id,
    time,
    type: "message",
    requestId: a.requestId,
    text: a.text.trim(),
  });
  return t.id;
}
