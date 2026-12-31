"use client";
import { useEffect, useState } from "react";
import { useMarket } from "@/app/providers";
export function makerPortrait(photo: string | undefined, makerId?: string): string | undefined {
  return photo || (makerId && /^M(?:0[1-9]|1[0-8])$/.test(makerId) ? "maker-" + makerId : undefined);
}
export function accountPortrait(photo: string | undefined, makerId?: string, accountId?: string): string | undefined {
  return makerPortrait(photo, makerId) || (accountId === "A03" ? "account-A03" : undefined);
}
export function sampleProductPhoto(photo: string | number, listingId?: string) {
  if (typeof photo !== "number" || !listingId || !/^L(?:0[1-9]|[1-6][0-9]|7[0-2])$/.test(listingId)) return photo;
  const n=Number(listingId.slice(1))-1;
  const group=Math.floor(n/4), variant=n%4;
  return photo===group && variant ? 18+(variant-1)*18+group : photo;
}
export function Photo({
  photo,
  listingId,
  small,
  local,
  ...props
}: React.ComponentProps<"img"> & {
  photo: string | number;
  listingId?: string;
  small?: boolean;
  local?: Blob;
}) {
  const { data } = useMarket();
  const blob = local ?? (typeof photo === "string" ? data.blobs.get(photo) : undefined);
  const [url, set] = useState<string>();
  useEffect(() => {
    if (!blob) {
      set(undefined);
      return;
    }
    const src = URL.createObjectURL(blob);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [photo, local, !!blob]);
  const displayed=sampleProductPhoto(photo, listingId);
  return (
    <img
      {...props}
      src={typeof displayed === "number" ? "/photos/" + displayed + (small ? "-sm" : "") + ".webp" : /^(?:maker-M(?:0[1-9]|1[0-8])|account-A03)$/.test(displayed) ? "/photos/" + displayed + ".webp" : url}
    />
  );
}
