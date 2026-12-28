import { review } from "../domain/draft.ts";
import type { Action } from "../domain/types.ts";
import { text, validListing } from "../domain/categories.ts";
import { communicate } from "./inbox.ts";
import { conflict, type RecordSet, type Owner } from "./records.ts";
export async function privateHash(
  a: Extract<Action, { type: "profile" | "decision" | "message" | "request" }>,
) {
  if (
    a.type === "request" &&
    (!a.options ||
      Object.getPrototypeOf(a.options) !== Object.prototype ||
      typeof a.quantity !== "string" ||
      Object.values(a.options).some((value) => !text(value)))
  )
    throw Error(conflict);
  if (
    a.type === "message" &&
    ((a.thread !== undefined && typeof a.thread !== "boolean") ||
      (a.requestId !== undefined && !text(a.requestId)))
  )
    throw Error(conflict);
  const b = a.type === "profile" ? a.business : undefined;
  const bytes = new TextEncoder().encode(
    JSON.stringify(
      a.type === "decision"
        ? [a.type, a.id, a.version, a.to, a.text]
        : a.type === "request"
          ? [
              a.type,
              a.id,
              a.version,
              a.quantity,
              a.delivery,
              Object.entries(a.options).sort(),
              a.personal,
              a.note,
              a.date,
            ]
          : a.type === "message"
            ? [a.type, a.id, !!a.thread, a.text, a.requestId]
            : [
                a.type,
                a.id,
                a.version,
                a.displayName,
                a.photo,
                b?.name,
                b?.city,
                b?.bio,
                b?.photo,
              ],
    ),
  );
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function manage(
  d: RecordSet,
  actor: Owner,
  a: Exclude<Action, { type: "save" | "login" }>,
  time: string,
) {
  if (a.type === "decision" || a.type === "message" || a.type === "request")
    return communicate(d, actor, a, time);
  if (a.type === "profile") {
    const account = d.accounts.find((x) => x.id === actor && x.id === a.id);
    const maker = d.makers.find((m) => m.id === account?.makerId),
      b = a.business;
    if (
      !account ||
      (account.version ?? 0) !== a.version ||
      !text(a.displayName) ||
      !!maker !== !!b
    )
      throw Error(conflict);
    account.version = a.version + 1;
    account.displayName = a.displayName.trim();
    account.photo = a.photo;
    if (maker && b) {
      if (!text(b.name) || !text(b.city) || typeof b.bio !== "string")
        throw Error(conflict);
      Object.assign(maker, {
        name: b.name.trim(),
        city: b.city.trim(),
        bio: b.bio.trim(),
        photo: b.photo,
      });
    }
    return a.id;
  }
  if (a.type === "publish") return publish(d, actor, a, time);
  if (a.type === "discard") {
    const draft = d.drafts.find(
      (x) => x.owner === actor && x.id === a.id && x.draftVersion === a.version,
    );
    if (
      !draft ||
      d.pending.some(
        (i) => i.action.type === "publish" && i.action.id === draft.id,
      )
    )
      throw Error(conflict);
    d.drafts.splice(d.drafts.indexOf(draft), 1);
    return a.id;
  }
  const l = d.listings.find(
    (x) =>
      x.id === a.id &&
      x.makerId === d.accounts.find((y) => y.id === actor)?.makerId,
  );
  if (!l || l.version !== a.version) throw Error(conflict);
  const draft = d.drafts.find((x) => x.listingId === l.id);
  if (
    draft &&
    d.pending.some(
      (i) => i.action.type === "publish" && i.action.id === draft.id,
    )
  )
    throw Error(conflict);
  if (a.type === "status") {
    l.status = a.status;
    l.version++;
  } else {
    if (d.openRequests.some((x) => x.listingId === l.id))
      throw Error("درخواست باز دارد. ابتدا درخواست‌ها را بررسی کنید.");
    if (
      (draft?.id ?? "") !== a.draftId ||
      (draft?.draftVersion ?? 0) !== a.draftVersion
    )
      throw Error(conflict);
    if (draft) d.drafts.splice(d.drafts.indexOf(draft), 1);
    d.listings.splice(d.listings.indexOf(l), 1);
    d.deleted.push({
      id: l.id,
      makerId: l.makerId,
      status: "deleted",
      version: l.version + 1,
      deletedAt: time,
    });
  }
  return a.id;
}
function publish(
  d: RecordSet,
  actor: Owner,
  a: Extract<Action, { type: "publish" }>,
  time: string,
) {
  const account = d.accounts.find((x) => x.id === actor),
    draft = d.drafts.find((x) => x.id === a.id && x.owner === actor);
  if (
    !draft ||
    !account ||
    draft.step !== 3 ||
    draft.draftVersion !== a.version ||
    a.first !== !account.makerId ||
    a.base !== (draft.baseListingVersion ?? 0)
  )
    throw Error(conflict);
  const old = d.listings.find((l) => l.id === draft.listingId);
  if (
    draft.listingId &&
    (!old || old.version !== a.base || old.makerId !== account.makerId)
  )
    throw Error(conflict);
  const { values, errors } = review(draft, a.first);
  if (Object.keys(errors).length) throw Error("اطلاعات آگهی را بررسی کنید");
  if (!account.makerId) {
    account.makerId = crypto.randomUUID();
    account.version = (account.version ?? 0) + 1;
    const f = draft.fields;
    d.makers.push({
      id: account.makerId,
      name: f.name.trim(),
      city: f.makerCity.trim(),
      bio: f.bio?.trim() ?? "",
      photo: draft.makerPhoto,
    });
  }
  const listing = {
    ...values,
    id: old?.id ?? crypto.randomUUID(),
    makerId: account.makerId,
    status: old?.status ?? "active",
    version: (old?.version ?? 0) + 1,
    publishedAt: old?.publishedAt ?? time,
  };
  if (!validListing(listing)) throw Error(conflict);
  if (old) d.listings.splice(d.listings.indexOf(old), 1, listing);
  else d.listings.push(listing);
  d.drafts.splice(d.drafts.indexOf(draft), 1);
  return listing.id;
}
