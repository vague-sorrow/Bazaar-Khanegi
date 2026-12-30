import { RouteEmpty } from "@/components/controls";
export default function Missing() {
  return <RouteEmpty title="این صفحه پیدا نشد"
    description="شاید نشانی تغییر کرده باشد. می‌توانید به خانه برگردید یا محصولات بازار را ببینید."
    action="بازگشت به خانه" href="/" secondary={{label:"همه محصولات",href:"/browse/"}} />;
}
