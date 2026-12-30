import "@fontsource-variable/vazirmatn";
import "./globals.css";
import "./control-theme.css";
import "./editorial-refresh.css";
import "@/components/product-card.css";
import "@/features/discovery/maker-spot-grid.css";
import { Shell } from "@/components/shell";
import { Suspense } from "react";
import { RouteFeedback } from "@/components/navigation-feedback";
import { Provider, Loading } from "./providers";
export const metadata = {
  title: "بازار خانگی | محصولات سازندگان خانگی",
  description: "کشف محصولات سازندگان خانگی ایران",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <Suspense fallback={<Loading />}>
          <RouteFeedback />
          <Provider>
            <Shell>{children}</Shell>
          </Provider>
        </Suspense>
      </body>
    </html>
  );
}
