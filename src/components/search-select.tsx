"use client";
import { useId, useRef, useState, useEffect, useLayoutEffect } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { normalize } from "@/domain/format";
import "./search-select.css";

// Required markers and trailing separators belong only to the visible field label.
const controlLabel = (text: string) =>
  text.replace(/[\s*＊✱✳⁎:：]+$/u, "").trim();

export function SearchSelect({
  label,
  value,
  options,
  onChange,
  emptyLabel = "همه",
  allowEmpty = true,
  triggerId,
  invalid,
  describedBy,
  searchLabel,
  optionDetails,
  floating = false,
}: {
  label: string;
  value: string;
  options: Record<string, string>;
  onChange: (value: string) => void;
  emptyLabel?: string;
  allowEmpty?: boolean;
  triggerId?: string;
  invalid?: boolean;
  describedBy?: string;
  searchLabel?: string;
  optionDetails?: Record<string, string>;
  floating?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null),
    optionsRef = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [active, setActive] = useState(0),
    [compactSearch, setCompactSearch] = useState(false);
  const semanticLabel = controlLabel(label);
  const searchName = controlLabel(searchLabel || "جست‌وجوی " + semanticLabel);
  const entries = [
    ...(allowEmpty ? [["", options[""] || emptyLabel]] : []),
    ...Object.entries(options).filter(([key]) => key !== ""),
  ];
  const needle = normalize(query).toLocaleLowerCase("fa");
  const filtered = entries.filter(([v, text]) => {
    const searchable = normalize(
      (optionDetails?.[v] || "") + " " + text,
    ).toLocaleLowerCase("fa");
    return needle.split(" ").every((word) => searchable.includes(word));
  });
  const index = Math.min(active, Math.max(0, filtered.length - 1));
  function close(restore = false) {
    setOpen(false);
    setQuery("");
    setActive(0);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  function choose(v: string) {
    onChange(v);
    close(true);
  }
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () =>
      setCompactSearch(
        (trigger.current?.getBoundingClientRect().width ?? 300) < 210,
      );
    measure();
    input.current?.focus({ preventScroll: true });
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);
  // The optional floating presentation keeps the surrounding layout unchanged.
  // Anchor to the trigger, flip when necessary and cap the menu within the
  // current visual viewport (including the mobile keyboard and navigation).
  useLayoutEffect(() => {
    if (!open || !floating) return;
    const place = () => {
      const anchor = trigger.current;
      const menu = panel.current;
      if (!anchor || !menu) return;
      const box = anchor.getBoundingClientRect();
      const vv = window.visualViewport;
      const viewportTop = vv?.offsetTop ?? 0;
      const viewportBottom = viewportTop + (vv?.height ?? window.innerHeight);
      const viewportLeft = vv?.offsetLeft ?? 0;
      const viewportRight = viewportLeft + (vv?.width ?? window.innerWidth);
      const obstructions = [
        ...document.querySelectorAll<HTMLElement>(
          ".mobile, .listing-editor .editor-steps",
        ),
      ]
        .filter(
          (el) =>
            el.getClientRects().length &&
            ["fixed", "sticky"].includes(getComputedStyle(el).position),
        )
        .map((el) => el.getBoundingClientRect())
        .filter(
          (rect) =>
            rect.top < viewportBottom && rect.bottom >= viewportBottom - 8,
        );
      const top = viewportTop + 8;
      const bottom = Math.max(
        top,
        Math.min(viewportBottom, ...obstructions.map((rect) => rect.top)) - 8,
      );
      const belowStart = Math.max(top, Math.min(bottom, box.bottom + 6));
      const aboveEnd = Math.max(top, Math.min(bottom, box.top - 6));
      const below = Math.max(0, bottom - belowStart);
      const above = Math.max(0, aboveEnd - top);
      const flip = below < Math.min(280, menu.scrollHeight) && above > below;
      const maxHeight = Math.max(0, Math.min(360, flip ? above : below));
      const width = Math.min(
        box.width,
        Math.max(0, viewportRight - viewportLeft - 16),
      );
      const left = Math.max(
        viewportLeft + 8,
        Math.min(box.left, viewportRight - width - 8),
      );
      menu.style.left = left + "px";
      menu.style.width = width + "px";
      menu.style.maxHeight = maxHeight + "px";
      menu.style.top = flip ? "auto" : belowStart + "px";
      menu.style.bottom = flip ? window.innerHeight - aboveEnd + "px" : "auto";
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [open, floating]);
  // Keep keyboard navigation visible without letting pointer hover or
  // wheel-driven movement reposition the list (or the surrounding page).
  function revealOption(i: number) {
    const list = optionsRef.current;
    const option = document.getElementById(id + "-option-" + i);
    if (!list || !option) return;
    const bounds = list.getBoundingClientRect();
    const item = option.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom)
      list.scrollTop += item.bottom - bounds.bottom;
  }
  useLayoutEffect(() => {
    if (open) revealOption(index);
    // Only opening or filtering should reposition the list here.
  }, [open, query, id]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <div
      ref={root}
      className="search-select"
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget as Node)) close();
      }}
    >
      <span className="search-select-label" id={id + "-label"}>
        {label}
      </span>
      <button
        type="button"
        ref={trigger}
        id={triggerId}
        data-value={value}
        className="search-select-trigger"
        aria-label={
          "انتخاب " + semanticLabel + ": " + (options[value] || emptyLabel)
        }
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id + "-options"}
        onClick={() => {
          if (open) close();
          else {
            setQuery("");
            setActive(
              Math.max(
                0,
                entries.findIndex(([v]) => v === value),
              ),
            );
            setOpen(true);
          }
        }}
      >
        <span>{options[value] || emptyLabel}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={panel}
          className={
            "search-select-panel" + (floating ? " search-select-floating" : "")
          }
        >
          <div className="search-select-search">
            <Search aria-hidden="true" size={18} />
            <input
              ref={input}
              role="combobox"
              type="search"
              aria-label={searchName}
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={id + "-options"}
              aria-activedescendant={
                filtered.length ? id + "-option-" + index : undefined
              }
              placeholder={compactSearch ? "جست‌وجو" : searchName}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  close(true);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (filtered[index]) choose(filtered[index][0]);
                } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const next = Math.max(
                    0,
                    Math.min(
                      filtered.length - 1,
                      index + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  );
                  setActive(next);
                  revealOption(next);
                } else if (e.key === "Tab") {
                  close();
                }
              }}
            />
            {query && (
              <button
                type="button"
                className="search-select-clear"
                aria-label="پاک کردن جست‌وجو"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery("");
                  setActive(0);
                  input.current?.focus();
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          <div
            ref={optionsRef}
            id={id + "-options"}
            role="listbox"
            aria-labelledby={id + "-label"}
            className="search-select-options"
          >
            {filtered.map(([v, text], i) => (
              <button
                key={v}
                id={id + "-option-" + i}
                type="button"
                role="option"
                aria-selected={v === value}
                data-value={v}
                aria-label={
                  optionDetails?.[v]
                    ? optionDetails[v] + " / " + text
                    : undefined
                }
                tabIndex={-1}
                data-active={index === i}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => setActive(i)}
                onClick={() => choose(v)}
              >
                <span className="search-select-option-title">
                  {text}
                  {optionDetails?.[v] && <small>{optionDetails[v]}</small>}
                </span>
                {v === value && <Check size={17} aria-hidden="true" />}
              </button>
            ))}
          </div>
          {!filtered.length && <p role="status">گزینه‌ای پیدا نشد</p>}
        </div>
      )}
    </div>
  );
}
