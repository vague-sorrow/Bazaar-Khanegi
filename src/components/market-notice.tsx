"use client";
import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CircleAlert, CircleCheck, Info } from "lucide-react";

export type NoticeTone = "success" | "error" | "info";

export function MarketNotice({ text, tone }: { text: string; tone: NoticeTone }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useLayoutEffect(() => {
    if (!text || !ref.current) return;
    const node = ref.current;
    const header = document.querySelector<HTMLElement>("header.market-header");
    const room = document.querySelector<HTMLElement>(".room > .conversation-toolbar");
    const heading = room ?? document.querySelector<HTMLElement>("main .account-heading, main .inbox-heading, main .requests-heading, main .saved-heading") ?? document.querySelector<HTMLElement>("main h1");
    let frame = 0;
    const update = () => {
      const bounds = header?.getBoundingClientRect();
      const control = heading?.getBoundingClientRect();
      // On mobile the marketplace header can be hidden. Protect the visible
      // route heading or conversation toolbar, but only while it fits near the top.
      const top = bounds?.height
        ? Math.max(0, bounds.bottom)
        : control && control.height > 0 && control.top >= 0 && control.bottom < innerHeight * .45
          ? control.bottom
          : 0;
      node.style.setProperty("--notice-top", Math.ceil(top) + "px");
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(schedule);
    if (header) observer.observe(header);
    if (heading) observer.observe(heading);
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule);
    };
  }, [path, text]);

  const Icon = tone === "error" ? CircleAlert : tone === "info" ? Info : CircleCheck;
  return (
    <div ref={ref} role="status" aria-live="polite" aria-atomic="true" className="notice" data-tone={tone}>
      {text && (
        <>
          <span className="notice-icon"><Icon size={21} aria-hidden="true" /></span>
          <span>{text}</span>
        </>
      )}
    </div>
  );
}


