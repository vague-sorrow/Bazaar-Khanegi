"use client";
import { useEffect, useState } from "react";
import { useMarket } from "@/app/providers";
export function makerPortrait(photo: string | undefined, makerId?: string): string | undefined {
  return photo || (makerId && /^M1[0-8]$/.test(makerId) ? "maker-" + makerId : undefined);
}
export function Photo({
  photo,
  small,
  local,
  ...props
}: React.ComponentProps<"img"> & {
  photo: string | number;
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
  return (
    <img
      {...props}
      src={typeof photo === "number" ? "/photos/" + photo + (small ? "-sm" : "") + ".webp" : /^maker-M1[0-8]$/.test(photo) ? "/photos/" + photo + ".webp" : url}
    />
  );
}
