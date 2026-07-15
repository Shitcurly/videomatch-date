"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const LIST_MAX_HEIGHT = 240; // matches the old max-h-60

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type SelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  name?: string;
  id?: string;
  className?: string;
  triggerClassName?: string;
  size?: "sm" | "md";
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
};

const sizeClasses = {
  sm: "h-9 min-h-9 px-3 text-sm",
  md: "h-11 min-h-11 px-3.5 text-sm sm:h-12 sm:px-4 sm:text-base",
} as const;

export function Select({
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  invalid = false,
  name,
  id,
  className,
  triggerClassName,
  size = "md",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<
    { left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null
  >(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();
  const typeBufferRef = useRef("");
  const typeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = options.find((o) => o.value === value);
  const enabledIndexes = options
    .map((o, i) => (o.disabled ? -1 : i))
    .filter((i) => i >= 0);

  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, []);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (listRef.current?.contains(target)) return;
      close();
    }

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open, close]);

  // Portaled to document.body so overflow:hidden ancestors (accordion panels,
  // scroll containers) can't clip the option list into a truncated strip.
  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }

    function place() {
      const trigger = rootRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const margin = 6;
      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;
      const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;

      setCoords({
        left: rect.left,
        width: rect.width,
        top: openUp ? undefined : rect.bottom + margin,
        bottom: openUp ? window.innerHeight - rect.top + margin : undefined,
        maxHeight: Math.min(LIST_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow),
      });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function openList(preferSelected = true) {
    if (disabled) return;
    setOpen(true);
    if (preferSelected) {
      const selectedIdx = options.findIndex((o) => o.value === value && !o.disabled);
      setActiveIndex(selectedIdx >= 0 ? selectedIdx : (enabledIndexes[0] ?? -1));
    }
  }

  function choose(next: string) {
    onChange(next);
    close();
  }

  function moveActive(delta: number) {
    if (enabledIndexes.length === 0) return;
    setActiveIndex((current) => {
      const pos = enabledIndexes.indexOf(current);
      const start = pos >= 0 ? pos : delta > 0 ? -1 : enabledIndexes.length;
      const nextPos =
        (start + delta + enabledIndexes.length * 10) % enabledIndexes.length;
      return enabledIndexes[nextPos] ?? enabledIndexes[0];
    });
  }

  // Native <select> style type-ahead: jump to the option whose label starts
  // with the recently typed characters.
  const typeAhead = useCallback(
    (char: string) => {
      if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
      typeBufferRef.current += char.toLowerCase();
      typeTimerRef.current = setTimeout(() => {
        typeBufferRef.current = "";
      }, 600);

      const buffer = typeBufferRef.current;
      const match = options.findIndex(
        (o) => !o.disabled && o.label.toLowerCase().startsWith(buffer),
      );
      if (match >= 0) setActiveIndex(match);
    },
    [options],
  );

  useEffect(
    () => () => {
      if (typeTimerRef.current) clearTimeout(typeTimerRef.current);
    },
    [],
  );

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;

    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (!open) openList();
        else moveActive(event.key === "ArrowDown" ? 1 : -1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!open) openList();
        else if (activeIndex >= 0 && !options[activeIndex]?.disabled) {
          choose(options[activeIndex].value);
        }
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          close();
        }
        break;
      case "Home":
        if (open) {
          event.preventDefault();
          setActiveIndex(enabledIndexes[0] ?? -1);
        }
        break;
      case "End":
        if (open) {
          event.preventDefault();
          setActiveIndex(enabledIndexes[enabledIndexes.length - 1] ?? -1);
        }
        break;
      default:
        if (
          event.key.length === 1 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey
        ) {
          if (!open) openList();
          typeAhead(event.key);
        }
        break;
    }
  }

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {name ? <input type="hidden" name={name} value={value} /> : null}

      <button
        type="button"
        id={id}
        role="combobox"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onTriggerKeyDown}
        onBlur={(event) => {
          // Close when focus leaves the component entirely (e.g. Tab). Option
          // clicks keep focus on the trigger (mousedown is prevented), so this
          // doesn't fire mid-selection.
          if (!rootRef.current?.contains(event.relatedTarget as Node)) close();
        }}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border bg-input text-left outline-none transition-all",
          "focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30",
          "disabled:cursor-not-allowed disabled:opacity-50",
          sizeClasses[size],
          invalid
            ? "border-danger ring-2 ring-danger/25"
            : open
              ? "border-accent shadow-[var(--shadow-soft)]"
              : "border-accent-soft hover:border-accent/70",
          triggerClassName,
        )}
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            selected ? "text-ink" : "text-ink-muted",
          )}
        >
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-ink-muted transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {mounted &&
        open &&
        coords &&
        createPortal(
          <motion.ul
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-activedescendant={
              activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
            }
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "fixed z-[71] overflow-auto rounded-2xl p-1.5",
              "border border-accent-soft/70 bg-surface/98 shadow-[var(--shadow-lift)] backdrop-blur-md",
              "scrollbar-none",
            )}
            style={{
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
              maxHeight: coords.maxHeight,
            }}
          >
            {options.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === activeIndex;
              return (
                <li
                  key={option.value || `__empty-${index}`}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  data-index={index}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors",
                    option.disabled && "cursor-not-allowed opacity-40",
                    !option.disabled && isActive && "bg-accent-soft/55",
                    !option.disabled && !isActive && "hover:bg-accent-soft/35",
                    isSelected ? "font-medium text-ink" : "text-ink",
                  )}
                  onMouseEnter={() => {
                    if (!option.disabled) setActiveIndex(index);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (!option.disabled) choose(option.value);
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && (
                    <Check size={15} className="shrink-0 text-accent" aria-hidden />
                  )}
                </li>
              );
            })}
          </motion.ul>,
          document.body,
        )}
    </div>
  );
}

/** Shared surface for menus / popovers */
export function MenuSurface({
  children,
  className,
  role = "menu",
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  role?: string;
  "aria-label"?: string;
}) {
  return (
    <div
      role={role}
      aria-label={ariaLabel}
      className={cn(
        "overflow-hidden rounded-2xl border border-accent-soft/70",
        "bg-surface/98 shadow-[var(--shadow-lift)] backdrop-blur-md",
        className,
      )}
    >
      {children}
    </div>
  );
}
