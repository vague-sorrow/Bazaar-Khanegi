export const spaceError = "ذخیره انجام نشد. عکس‌ها را کم‌حجم‌تر کنید یا فضای مرورگر را بررسی کنید";
export function checkBudget(blobs: Map<string, Blob>) {
  let total = 0;
  for (const b of blobs.values()) total += b.size;
  if (total > 67108864) throw Error("سقف ۶۴ مگابایت عکس پر شده است. " + spaceError);
}
function pixels(w: number, h: number) {
  if (!w || !h) throw Error("عکس خراب است");
  if (w * h > 16000000) throw Error("عکس بیش از ۱۶ میلیون پیکسل است");
  return [w, h];
}
export function dimensions(b: Uint8Array, type: string, source = true) {
  if (source && b.length > 5242880) throw Error("حجم عکس بیشتر از ۵ مگابایت است");
  const v = new DataView(b.buffer, b.byteOffset, b.length);
  const tag = (n: number) => String.fromCharCode(...b.subarray(n, n + 4));
  const actual =
    b[0] === 255 && b[1] === 216
      ? "image/jpeg"
      : b[0] === 137 && tag(1) === "PNG\r" && b[5] === 10 && b[6] === 26 && b[7] === 10
        ? "image/png"
        : tag(0) === "RIFF" && tag(8) === "WEBP"
          ? "image/webp"
          : "";
  if (!actual || (type && actual !== type)) throw Error("نوع عکس باید JPEG، PNG یا WebP باشد");
  try {
    if (actual === "image/png" && tag(12) === "IHDR")
      return pixels(v.getUint32(16), v.getUint32(20));
    if (actual === "image/jpeg") {
      let i = 2;
      while (i < b.length && b[i] === 255) {
        while (b[i] === 255) i++;
        const m = b[i++],
          len = v.getUint16(i);
        if (m === 218 || len < 2) break;
        if (m >= 192 && m <= 207 && ![196, 200, 204].includes(m))
          return pixels(v.getUint16(i + 5), v.getUint16(i + 3));
        i += len;
      }
    }
    if (actual === "image/webp")
      switch (tag(12)) {
        case "VP8X":
          return pixels(1 + (v.getUint32(24, true) & 0xffffff), 1 + (v.getUint32(26, true) >>> 8));
        case "VP8 ":
          return pixels(v.getUint16(26, true) & 16383, v.getUint16(28, true) & 16383);
        case "VP8L": {
          const n = v.getUint32(21, true);
          return pixels(1 + (n & 16383), 1 + ((n >>> 14) & 16383));
        }
      }
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
  }
  throw Error("عکس خراب است");
}
export async function photoId(blob: Blob) {
  const bytes = await blob.arrayBuffer();
  if (
    !["image/webp", "image/png"].includes(blob.type) ||
    Math.max(...dimensions(new Uint8Array(bytes), blob.type, false)) > 1600
  )
    throw Error("عکس تبدیل نشده است");
  if (typeof createImageBitmap === "function") {
    const decoded = await createImageBitmap(blob).catch(() => {
      throw Error("عکس تبدیل‌شده ناخواناست");
    });
    decoded.close();
  }
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, "0")).join("");
}
export async function prepare(file: File) {
  if (file.size > 5242880) throw Error("حجم عکس بیشتر از ۵ مگابایت است");
  dimensions(new Uint8Array(await file.arrayBuffer()), file.type);
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw Error("عکس خراب یا ناخواناست");
  });
  const canvas = document.createElement("canvas");
  try {
    const { width, height } = bitmap;
    pixels(width, height);
    const scale = Math.min(1, 1600 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("تبدیل عکس ممکن نشد");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82),
    );
    if (!blob) throw Error("تبدیل عکس ممکن نشد");

    return { id: await photoId(blob), blob };
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
