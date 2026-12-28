import { editing } from "../domain/draft.ts";
import { photoId } from "../domain/photos.ts";
import type { AccountId, Draft, MarketplaceStore } from "../domain/types.ts";
import { conflict, refs, type RecordSet, type Owner, type Transaction } from "./records.ts";
export function draftMethods(
  run: Transaction,
  session: () => { owner: Owner; generation: number },
): Pick<MarketplaceStore, "edit" | "saveDraft"> {
  async function changeDraft(fn: (d: RecordSet, id: AccountId) => Draft) {
    const { generation: current, owner: actor } = session();
    if (actor === "guest") throw Error(conflict);
    const result = await run("draft", (d) => {
      if (current !== session().generation) throw Error(conflict);
      const draft = fn(d, actor);
      return structuredClone(draft);
    });
    if (current !== session().generation) throw Error(conflict);
    return result;
  }
  return {
    edit(id) {
      return changeDraft((d, actor) => {
        const listing = d.listings.find(
          (l) => l.id === id && l.makerId === d.accounts.find((a) => a.id === actor)?.makerId,
        );
        if (!listing) throw Error(conflict);
        const old = d.drafts.find((x) => x.listingId === id && x.owner === actor);
        if (old) return old;
        const draft = editing(actor, listing);
        d.drafts.push(draft);
        return draft;
      });
    },
    async saveDraft(input, files = new Map()) {
      const current = session().generation,
        x = structuredClone(input);
      const added = new Map(files);
      for (const [id, b] of added) if ((await photoId(b)) !== id) throw Error(conflict);
      if (current !== session().generation) throw Error(conflict);
      return changeDraft((d, actor) => {
        const old = d.drafts.find((a) => a.id === x.id);
        if (d.pending.some((i) => i.action.type === "publish" && i.action.id === x.id))
          throw Error(conflict);
        const permitted = refs(d, actor);
        for (const id of [...x.photos, x.makerPhoto]) {
          if (id === undefined) continue;
          if (typeof id === "number") {
            if (!old?.photos.includes(id)) throw Error(conflict);
            continue;
          }
          const blob = added.get(id);
          if (blob) d.blobs.set(id, blob);
          else if (!permitted.has(id)) throw Error(conflict);
        }
        if (
          x.owner !== actor ||
          !Array.isArray(x.photos) ||
          Array.from(x.photos).some((p) => typeof p !== "number" && typeof p !== "string") ||
          ![1, 2, 3].includes(x.step) ||
          !x.fields ||
          !Object.values(x.fields).every((v) => typeof v === "string") ||
          (old
            ? old.owner !== actor ||
              old.draftVersion !== x.draftVersion ||
              old.listingId !== x.listingId
            : x.id !== "" || x.draftVersion !== 0 || x.listingId !== undefined)
        )
          throw Error(conflict);
        if (
          x.listingId &&
          !d.listings.some(
            (l) =>
              l.id === x.listingId &&
              l.version === x.baseListingVersion &&
              l.makerId === d.accounts.find((a) => a.id === actor)?.makerId,
          )
        )
          throw Error(conflict);
        const draft = {
          owner: actor,
          listingId: x.listingId,
          baseListingVersion: x.baseListingVersion,
          photos: x.photos,
          makerPhoto: x.makerPhoto,
          fields: x.fields,
          step: x.step,
          id: old?.id ?? crypto.randomUUID(),
          draftVersion: x.draftVersion + 1,
          savedAt: new Date().toISOString(),
        };
        if (old) d.drafts.splice(d.drafts.indexOf(old), 1);
        d.drafts.push(draft);
        return draft;
      });
    },
  };
}
