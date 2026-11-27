"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal, flushSync } from "react-dom";
import { TbArrowsMove } from "react-icons/tb";

export type NavPosition = "top" | "left" | "right" | "bottom";

const storageKey = "nav-position";
const changeEvent = "nav-position-change";
const positions: {
  value: NavPosition;
  label: "navTop" | "navLeft" | "navRight" | "navBottom";
}[] = [
  { value: "top", label: "navTop" },
  { value: "left", label: "navLeft" },
  { value: "right", label: "navRight" },
  { value: "bottom", label: "navBottom" },
];
// Pointer travel (px) before a press becomes a drag instead of a click.
const dragThreshold = 6;

// A per-viewer preference: storage may be unavailable, so "top" is always the fallback.
function readPosition(): NavPosition {
  try {
    const value = localStorage.getItem(storageKey);
    if (positions.some((position) => position.value === value))
      return value as NavPosition;
  } catch {}
  return "top";
}

function writePosition(value: NavPosition) {
  try {
    if (value === "top") localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, value);
  } catch {}
  document.documentElement.dataset.nav = value;
  window.dispatchEvent(new Event(changeEvent));
}

function subscribe(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Current bar position; mirrored on <html data-nav> so page spacing can follow it. */
export function useNavPosition() {
  const position = useSyncExternalStore(subscribe, readPosition, () => "top");
  useEffect(() => {
    document.documentElement.dataset.nav = position;
  }, [position]);
  return position as NavPosition;
}

/**
 * Commits a position. `beforeUpdate` runs inside the transition so a dragged bar
 * can drop its drag offset and glide from where it was released to its new edge.
 */
function movePosition(value: NavPosition, beforeUpdate?: () => void) {
  const update = () => {
    beforeUpdate?.();
    writePosition(value);
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !document.startViewTransition) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}

/** The edge nearest to a viewport point. */
function nearestEdge(x: number, y: number): NavPosition {
  const distances: [NavPosition, number][] = [
    ["top", y],
    ["bottom", window.innerHeight - y],
    ["left", x],
    ["right", window.innerWidth - x],
  ];
  return distances.sort((a, b) => a[1] - b[1])[0][0];
}

const arrowKeys: Record<string, NavPosition> = {
  ArrowUp: "top",
  ArrowDown: "bottom",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const noop = () => () => {};

type Phase = "idle" | "pressed" | "dragging" | "picking";

export default function NavDragHandle({
  position,
  className,
}: {
  position: NavPosition;
  className: string;
}) {
  const t = useTranslations("Controls");
  const [phase, setPhase] = useState<Phase>("idle");
  const [target, setTarget] = useState<NavPosition>(position);
  const handleRef = useRef<HTMLButtonElement>(null);
  const drag = useRef({ x: 0, y: 0, moved: false });

  const header = () =>
    handleRef.current?.closest<HTMLElement>(".site-header") ?? null;

  function clearDrag() {
    const bar = header();
    if (!bar) return;
    bar.style.transform = "";
    delete bar.dataset.dragging;
  }

  function close(focusHandle = false) {
    setPhase("idle");
    if (focusHandle) handleRef.current?.focus();
  }

  function choose(value: NavPosition) {
    close(true);
    if (value !== position) movePosition(value);
  }

  // Picking mode: Escape cancels, arrows jump between edges.
  useEffect(() => {
    if (phase !== "picking") return;
    document
      .querySelector<HTMLButtonElement>(`.nav-drop-zone[data-edge="${target}"]`)
      ?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setPhase("idle");
        handleRef.current?.focus();
        return;
      }
      const edge = arrowKeys[event.key];
      if (!edge) return;
      event.preventDefault();
      setTarget(edge);
      document
        .querySelector<HTMLButtonElement>(`.nav-drop-zone[data-edge="${edge}"]`)
        ?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // Focus only on entering the mode; target changes are handled above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const showZones = phase !== "idle";
  // Portals need the DOM, so they render only after hydration. The preview shares
  // the header's stacking context (its parent isolates) so the dragged bar floats above.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const layerHost = mounted
    ? (document.querySelector(".site-header")?.parentElement ?? document.body)
    : null;

  return (
    <>
      <button
        ref={handleRef}
        type="button"
        className={`${className} nav-drag-handle`}
        aria-label={t("navPosition")}
        aria-expanded={phase === "picking"}
        title={t("navPosition")}
        data-phase={phase}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, moved: false };
          setTarget(position);
          setPhase("pressed");
        }}
        onPointerMove={(event) => {
          if (phase !== "pressed" && phase !== "dragging") return;
          const dx = event.clientX - drag.current.x;
          const dy = event.clientY - drag.current.y;
          if (!drag.current.moved && Math.hypot(dx, dy) < dragThreshold) return;
          drag.current.moved = true;
          const bar = header();
          if (bar) {
            bar.dataset.dragging = "";
            bar.style.transform = `translate(${dx}px, ${dy}px)`;
          }
          setTarget(nearestEdge(event.clientX, event.clientY));
          if (phase !== "dragging") setPhase("dragging");
        }}
        onPointerUp={(event) => {
          if (!drag.current.moved) return; // a plain click opens picking mode
          const edge = nearestEdge(event.clientX, event.clientY);
          setPhase("idle");
          if (edge === position) clearDrag();
          else movePosition(edge, clearDrag);
        }}
        onPointerCancel={() => {
          clearDrag();
          drag.current.moved = false;
          setPhase("idle");
        }}
        onClick={() => {
          if (drag.current.moved) {
            drag.current.moved = false;
            return;
          }
          setTarget(position);
          setPhase(phase === "picking" ? "idle" : "picking");
        }}
      >
        <TbArrowsMove size={20} aria-hidden="true" />
      </button>

      {layerHost &&
        createPortal(
          <AnimatePresence>
            {showZones && (
              <motion.div
                key="nav-drop"
                className="nav-drop-layer"
                data-phase={phase}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onClick={(event) => {
                  if (event.target === event.currentTarget) close(true);
                }}
              >
                <p className="nav-drop-hint">{t("navHint")}</p>
                <div role="group" aria-label={t("navPosition")}>
                  {positions.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      className="nav-drop-zone"
                      data-edge={value}
                      data-active={target === value || undefined}
                      aria-label={t(label)}
                      aria-pressed={position === value}
                      tabIndex={phase === "picking" ? 0 : -1}
                      onPointerEnter={() => setTarget(value)}
                      onFocus={() => setTarget(value)}
                      onClick={() => choose(value)}
                    >
                      <span aria-hidden="true">
                        {t(label)}
                        {position === value && (
                          <small>{t("navCurrent")}</small>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          layerHost,
        )}
    </>
  );
}
