"use client";
import { useId, useRef, useState, useEffect, useLayoutEffect } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { normalize } from "@/domain/format";
import "./search-select.css";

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
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null),
    optionsRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [active, setActive] = useState(0);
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
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);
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
        aria-label={"انتخاب " + label + ": " + (options[value] || emptyLabel)}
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
        <div className="search-select-panel">
          <div className="search-select-search">
            <Search aria-hidden="true" size={18} />
            <input
              ref={input}
              role="combobox"
              type="search"
              aria-label={searchLabel || "جست‌وجوی " + label}
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={id + "-options"}
              aria-activedescendant={
                filtered.length ? id + "-option-" + index : undefined
              }
              placeholder={searchLabel || "جست‌وجوی " + label}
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
                    Math.min(filtered.length - 1, index + (e.key === "ArrowDown" ? 1 : -1)),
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
