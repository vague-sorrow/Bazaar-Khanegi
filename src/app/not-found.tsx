import Link from "next/link";
export default function Missing() {
  return (
    <>
      <h1>این صفحه پیدا نشد</h1>
      <Link href="/">بازگشت به خانه</Link>
    </>
  );
}
