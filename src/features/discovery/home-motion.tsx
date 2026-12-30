"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { ChevronLeft, Pause, Play } from "lucide-react";
import { categories } from "@/domain/categories";
import Link from "@/components/navigation-feedback";
import "./home-motion.css";

function useMotionState(ref: RefObject<HTMLElement | null>) {
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    const observer = new IntersectionObserver(
      (entries) => {
        setVisible(entries.some((e) => e.isIntersecting));
      },
      { threshold: 0.2 },
    );
    if (ref.current) observer.observe(ref.current);
    return () => {
      media.removeEventListener("change", update);
      observer.disconnect();
    };
  }, [ref]);
  return { reduced, visible };
}

const leadPhrases = [
  "از خانه‌های خلاق",
  "از دل خانه‌ها",
  "از دست‌های هنرمند",
  "از هنر ایرانی",
  "از کارگاه‌های کوچک",
  "از دستان توانمند",
];
const accentPhrases = [
  "برای سلیقهٔ تو",
  "با عشق و هنر",
  "برای لحظه‌های خاص",
  "برای زندگی زیباتر",
  "برای هدیه‌های خاص",
  "برای انتخابی متفاوت",
];

function FadingPhrase({
  phrases,
  line,
  stopped,
  reduced,
  visible,
  hold,
}: {
  phrases: string[];
  line: "lead" | "accent";
  stopped: boolean;
  reduced: boolean;
  visible: boolean;
  hold: number;
}) {
  const [motion, setMotion] = useState<{
    index: number;
    phase: "hold" | "out" | "in";
  }>({ index: 0, phase: "hold" });
  useEffect(() => {
    if (stopped || reduced) {
      if (motion.phase !== "hold") setMotion({ ...motion, phase: "hold" });
      return;
    }
    if (!visible) return;
    const timer = setTimeout(
      () => {
        if (motion.phase === "hold") setMotion({ ...motion, phase: "out" });
        else if (motion.phase === "out") {
          const index =
            (motion.index +
              1 +
              Math.floor(Math.random() * (phrases.length - 1))) %
            phrases.length;
          setMotion({ index, phase: "in" });
        } else setMotion({ ...motion, phase: "hold" });
      },
      motion.phase === "hold" ? hold + Math.random() * 550 : 950,
    );
    return () => clearTimeout(timer);
  }, [motion, phrases, stopped, reduced, visible, hold]);
  const full = phrases[reduced ? 0 : motion.index];
  return (
    <span className={"hero-phrase-stack " + line} aria-hidden="true">
      {phrases.map((phrase) => (
        <span className="hero-phrase-measure" key={phrase}>
          {phrase}
        </span>
      ))}
      <span
        className="hero-phrase"
        data-line={line}
        data-active={line === "accent" ? "true" : undefined}
        data-phrase={full}
        data-phase={stopped || reduced ? "hold" : motion.phase}
      >
        {full}
      </span>
    </span>
  );
}
export function HeroHeading({
  paused,
  onPause,
}: {
  paused: boolean;
  onPause: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced, visible } = useMotionState(ref);
  return (
    <div ref={ref} className="hero-heading-motion">
      <h1 aria-label="از خانه‌های خلاق برای سلیقهٔ تو">
        <FadingPhrase
          phrases={leadPhrases}
          line="lead"
          stopped={paused}
          reduced={reduced}
          visible={visible}
          hold={7400}
        />
        <FadingPhrase
          phrases={accentPhrases}
          line="accent"
          stopped={paused}
          reduced={reduced}
          visible={visible}
          hold={4200}
        />
      </h1>
      {!reduced && (
        <button
          className="motion-a11y-control"
          type="button"
          aria-label={paused ? "شروع تغییر متن" : "توقف تغییر متن"}
          onClick={onPause}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      )}
    </div>
  );
}

export function CategoryRail() {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced, visible } = useMotionState(ref);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const interactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function pauseForInteraction() {
    setInteracting(true);
    if (interactionTimer.current) clearTimeout(interactionTimer.current);
    interactionTimer.current = setTimeout(() => setInteracting(false), 1100);
  }
  useEffect(() => {
    const resetHover = () => { setHovered(false); setInteracting(false); };
    window.addEventListener("blur", resetHover);
    return () => { window.removeEventListener("blur", resetHover); if (interactionTimer.current) clearTimeout(interactionTimer.current); };
  }, []);
  const trackRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const rail = ref.current,
      track = trackRef.current;
    if (!rail || !track || paused || reduced || hovered || focused || interacting || !visible)
      return;
    let animation: Animation | null = null;
    let period = 0;
    const stop = () => {
      if (!animation) return;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(track).transform);
      const pos =
        (Math.max(0, matrix.m41) + Math.abs(rail.scrollLeft)) %
        Math.max(period, 1);
      animation.cancel();
      animation = null;
      rail.scrollLeft = -pos;
    };
    const start = () => {
      stop();
      const first = track.children[0] as HTMLElement | undefined;
      const repeat = track.children[categories.length] as
        HTMLElement | undefined;
      if (!first || !repeat) return;
      period = Math.abs(first.offsetLeft - repeat.offsetLeft);
      if (period <= 0) return;
      const offset = Math.abs(rail.scrollLeft) % period;
      rail.scrollLeft = 0;
      const duration = (period / 38) * 1000;
      // Compositor translation retains fractional pixels; identical copies meet at the seam.
      animation = track.animate(
        [
          { transform: "translate3d(0,0,0)" },
          { transform: "translate3d(" + period + "px,0,0)" },
        ],
        { duration, iterations: Infinity, easing: "linear" },
      );
      animation.currentTime = (offset / period) * duration;
    };
    start();
    const observer = new ResizeObserver(() => {
      const first = track.children[0] as HTMLElement | undefined;
      const repeat = track.children[categories.length] as
        HTMLElement | undefined;
      if (
        first &&
        repeat &&
        Math.abs(Math.abs(first.offsetLeft - repeat.offsetLeft) - period) > 0.5
      )
        start();
    });
    observer.observe(rail);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [paused, reduced, hovered, focused, interacting, visible]);
  function manualKey(e: React.KeyboardEvent<HTMLDivElement>) {
    if (
      e.target !== e.currentTarget ||
      !["ArrowLeft", "ArrowRight"].includes(e.key)
    )
      return;
    e.preventDefault();
    pauseForInteraction();
    ref.current?.scrollBy({
      left: e.key === "ArrowLeft" ? -180 : 180,
      behavior: reduced ? "instant" : "smooth",
    });
  }
  return (
    <section className="category-rail-shell">
      <div className="row category-rail-header">
        <h2>دنبال چی می‌گردی؟</h2>
        <Link className="section-link" href="/categories/">
          همه دسته‌ها <ChevronLeft />
        </Link>
        {!reduced && (
          <button
            type="button"
            className="motion-a11y-control"
            aria-label={paused ? "شروع حرکت دسته‌ها" : "توقف حرکت دسته‌ها"}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
      </div>
      <div
        className="categories category-rail"
        ref={ref}
        tabIndex={0}
        role="region"
        aria-label="دسته‌های محصولات"
        onKeyDown={manualKey}
        onWheel={pauseForInteraction}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={(e) => {
          const target = e.target;
          const keyboardFocus = target instanceof HTMLElement && target.matches(":focus-visible");
          setFocused(keyboardFocus);
          if (keyboardFocus && target instanceof HTMLAnchorElement)
            requestAnimationFrame(() =>
              target.scrollIntoView({ block: "nearest", inline: "nearest" }),
            );
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node))
            setFocused(false);
        }}
        onPointerDown={pauseForInteraction}
        onPointerCancel={() => { setHovered(false); setInteracting(false); }}
      >
        <div className="category-track" ref={trackRef}>
          {[false, ...(reduced ? [] : [true])].map((duplicate) =>
            categories.map((c, i) => (
              <Link
                key={(duplicate ? "repeat-" : "real-") + c.id}
                href={"/browse/?category=" + c.id}
                aria-hidden={duplicate ? true : undefined}
                tabIndex={duplicate ? -1 : undefined}
                onMouseDown={duplicate ? (e) => e.preventDefault() : undefined}
                data-category={c.id}
              >
                <span className="category-visual">
                  <img src={"/photos/" + i + ".webp"} width="400" height="300" alt="" />
                </span>
                <span className="category-title">{c.title}</span>
              </Link>
            )),
          )}
        </div>
      </div>
    </section>
  );
}

const mosaicSets = [
  [4, 3, 5],
  [2, 6, 8],
  [1, 0, 7],
];
const mosaicLabels = [
  "طعم‌های خانگی",
  "شیرینی و نان",
  "بافته‌های خاص",
  "زیورهای دست‌ساز",
  "هنر در خانه",
  "هنرهای دست‌ساز",
  "عطر و آرامش",
  "سبزی و زندگی",
  "عروسک‌های دست‌ساز",
];
type MosaicTile = { index: number; incoming: number | null; fading: boolean };
const initialTiles = (): MosaicTile[] =>
  mosaicSets.map((set) => ({ index: set[0], incoming: null, fading: false }));
export function HeroMosaic({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced, visible } = useMotionState(ref);
  const [tiles, setTiles] = useState(initialTiles);
  const [hovered, setHovered] = useState(false),
    [focused, setFocused] = useState(false);
  const step = useRef(0);
  useEffect(() => {
    if (!visible || reduced) return;
    for (let i = 0; i < categories.length; i++) {
      const image = new Image();
      image.src = "/photos/" + i + ".webp";
    }
  }, [visible, reduced]);
  useEffect(() => {
    if (!reduced && !paused) return;
    setTiles((old) =>
      old.some((t) => t.incoming !== null)
        ? old.map((t) => ({ ...t, incoming: null, fading: false }))
        : old,
    );
  }, [reduced, paused]);
  useEffect(() => {
    if (
      reduced ||
      !visible ||
      paused ||
      hovered ||
      focused ||
      tiles.some((t) => t.incoming !== null)
    )
      return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (document.hidden) return;
      const slot = step.current % mosaicSets.length;
      const set = mosaicSets[slot];
      const next = set[(set.indexOf(tiles[slot].index) + 1) % set.length];
      const preload = new Image();
      preload.src = "/photos/" + next + ".webp";
      try {
        await preload.decode();
      } catch {
        return;
      }
      if (cancelled) return;
      step.current++;
      setTiles((old) =>
        old.map((tile, i) =>
          i === slot ? { ...tile, incoming: next, fading: false } : tile,
        ),
      );
    }, 2700);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reduced, visible, paused, hovered, focused, tiles]);
  useLayoutEffect(() => {
    const slot = tiles.findIndex((t) => t.incoming !== null && !t.fading);
    if (slot < 0) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() =>
        setTiles((old) =>
          old.map((t, i) => (i === slot ? { ...t, fading: true } : t)),
        ),
      );
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [tiles]);
  function commit(slot: number, next: number) {
    setTiles((old) =>
      old.map((t, i) =>
        i === slot && t.incoming === next
          ? { index: next, incoming: null, fading: false }
          : t,
      ),
    );
  }
  useEffect(() => {
    const slot = tiles.findIndex((t) => t.fading && t.incoming !== null);
    if (slot < 0) return;
    const timer = setTimeout(() => commit(slot, tiles[slot].incoming!), 1700);
    return () => clearTimeout(timer);
  }, [tiles]);
  const shown = reduced ? initialTiles() : tiles;
  return (
    <div
      className="mosaic"
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node))
          setFocused(false);
      }}
    >
      {shown.map((tile, i) => (
        <Link key={i} href={"/browse/?category=" + categories[tile.index].id}>
          <div className="mosaic-visual">
            <div className="mosaic-layer current" key={tile.index}>
              <img
                src={"/photos/" + tile.index + ".webp"}
                alt=""
                width="400"
                height="300"
              />
            </div>
            {tile.incoming !== null && (
              <div
                key={tile.incoming}
                className="mosaic-layer incoming"
                data-fading={tile.fading}
                aria-hidden="true"
                onTransitionEnd={(e) => {
                  if (
                    e.propertyName === "opacity" &&
                    e.target === e.currentTarget &&
                    tile.fading
                  )
                    commit(i, tile.incoming!);
                }}
              >
                <img
                  src={"/photos/" + tile.incoming + ".webp"}
                  alt=""
                  width="400"
                  height="300"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
          <div className="mosaic-caption" data-changing={tile.fading}>
            <strong className="mosaic-caption-label" key={tile.index}>
              {mosaicLabels[tile.index]}
            </strong>
            <ChevronLeft className="mosaic-caption-arrow" aria-hidden="true" />
          </div>
        </Link>
      ))}
    </div>
  );
}
