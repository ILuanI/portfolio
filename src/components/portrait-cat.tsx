"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

/**
 * The portfolio cat living on the portrait: it strolls along the top arc of the
 * photo, stops to watch the cursor, curls up to sleep when nobody plays with it,
 * and hops when clicked. Position updates bypass React (CSS variables per frame);
 * React only switches poses.
 */

type Pose = "walk" | "sit" | "sleep" | "stretch";
type Mode = "walk" | "sit" | "watch" | "sleep" | "stretch";

const startAngle = -22; // degrees from the top of the photo; negative is left
const arcLimit = 46; // it never wanders below this, so it stays off the face
const walkSpeed = 7; // degrees per second: an unhurried stroll
const idleBeforeNap = 15_000;
const nearFactor = 0.75; // cursor counts as "near" within this × photo width

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/*
 * The photo is a blob: `border-radius: 57% 43% … / 44% 41% …` on a mask that is
 * 87% of the composition (keep in sync with presentation.module.css). Its top is
 * two quarter-ellipses meeting at x = 57%, so the cat follows those exactly.
 */
const maskSize = 87;
const maskInset = (100 - maskSize) / 2;
const topCorners = [
  { cx: 0.57, cy: 0.44, rx: 0.57, ry: 0.44, left: true }, // top-left
  { cx: 0.57, cy: 0.41, rx: 0.43, ry: 0.41, left: false }, // top-right
];

/**
 * Where a ray from the photo's centre at `angle` (degrees from straight up) meets
 * the edge, in composition percent, and how far the surface there is tilted.
 */
function edgeAt(angle: number) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const corner = topCorners[dx < 0 ? 0 : 1];
  // Solve ((0.5 + t·dx − cx)/rx)² + ((0.5 + t·dy − cy)/ry)² = 1 for the far root.
  const ox = (0.5 - corner.cx) / corner.rx;
  const oy = (0.5 - corner.cy) / corner.ry;
  const vx = dx / corner.rx;
  const vy = dy / corner.ry;
  const a = vx * vx + vy * vy;
  const b = 2 * (ox * vx + oy * vy);
  const c = ox * ox + oy * oy - 1;
  const t = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  const x = 0.5 + t * dx;
  const y = 0.5 + t * dy;
  // Outward normal of the ellipse gives the surface tilt.
  const nx = (x - corner.cx) / (corner.rx * corner.rx);
  const ny = (y - corner.cy) / (corner.ry * corner.ry);
  return {
    x: maskInset + x * maskSize,
    y: maskInset + y * maskSize,
    tilt: (Math.atan2(nx, -ny) * 180) / Math.PI,
  };
}

function placeRig(rig: HTMLElement, angle: number) {
  const edge = edgeAt(angle);
  rig.style.setProperty("--x", edge.x.toFixed(2));
  rig.style.setProperty("--y", edge.y.toFixed(2));
  rig.style.setProperty("--tilt", edge.tilt.toFixed(2));
  return edge.tilt;
}
const startEdge = edgeAt(startAngle);

export default function PortraitCat() {
  const t = useTranslations("UI");
  const rigRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLButtonElement>(null);
  const pokeRef = useRef<() => void>(() => {});
  const [pose, setPose] = useState<Pose>("sit");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [hops, setHops] = useState(0);

  useEffect(() => {
    const rig = rigRef.current;
    const cat = catRef.current;
    const composition = rig?.parentElement;
    if (!rig || !cat || !composition) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const now = () => performance.now();
    const s = {
      mode: "sit" as Mode,
      angle: startAngle,
      target: startAngle,
      until: now() + 2500,
      face: 1 as 1 | -1,
      napAfterWalk: false,
      lastActive: now(),
      pointer: null as null | { x: number; y: number; at: number },
      eyesMoved: false,
      tilt: startEdge.tilt,
      last: now(),
      frame: 0,
    };
    let shown: Pose = "sit";

    const show = (next: Pose) => {
      if (next === shown) return;
      shown = next;
      setPose(next);
    };
    const face = (next: 1 | -1) => {
      if (next === s.face) return;
      s.face = next;
      setFacing(next);
    };
    const enter = (mode: Mode, ms = 0) => {
      s.mode = mode;
      s.until = now() + ms;
      show(mode === "watch" ? "sit" : mode);
    };

    /** A viewport point in the cat's own frame (x along the arc, y outward-down). */
    const toLocal = (x: number, y: number) => {
      const box = cat.getBoundingClientRect();
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      const rad = (-s.tilt * Math.PI) / 180;
      return {
        x: dx * Math.cos(rad) - dy * Math.sin(rad),
        y: dx * Math.sin(rad) + dy * Math.cos(rad),
      };
    };

    const walkTo = (target: number, nap = false) => {
      if (reduced.matches) {
        if (nap) enter("sleep", rand(20_000, 30_000));
        else enter("sit", rand(3000, 6000));
        return;
      }
      s.target = target;
      s.napAfterWalk = nap;
      face(target > s.angle ? 1 : -1);
      enter("walk");
    };

    const wake = () => {
      s.lastActive = now();
      enter("stretch", 1300);
    };

    const afterSitting = () => {
      // Bored: wander to the top of the photo and nap there.
      if (now() - s.lastActive > idleBeforeNap) {
        walkTo(rand(-10, 10), true);
        return;
      }
      let target = rand(-arcLimit, arcLimit);
      if (Math.abs(target - s.angle) < 20)
        target = s.angle > 0 ? target - 30 : target + 30;
      walkTo(Math.max(-arcLimit, Math.min(arcLimit, target)));
    };

    const look = () => {
      const pointer = s.pointer;
      const fresh = pointer && now() - pointer.at < 4000 && s.mode !== "sleep";
      if (!fresh) {
        if (s.eyesMoved) {
          cat.style.setProperty("--ex", "0px");
          cat.style.setProperty("--ey", "0px");
          s.eyesMoved = false;
        }
        return;
      }
      const local = toLocal(pointer.x, pointer.y);
      const length = Math.hypot(local.x, local.y) || 1;
      cat.style.setProperty("--ex", `${((local.x / length) * 1.6 * s.face).toFixed(2)}px`);
      cat.style.setProperty("--ey", `${((local.y / length) * 1.4).toFixed(2)}px`);
      s.eyesMoved = true;
    };

    const tick = (time: number) => {
      const dt = Math.min(0.1, (time - s.last) / 1000);
      s.last = time;
      switch (s.mode) {
        case "walk": {
          const direction = Math.sign(s.target - s.angle);
          s.angle += direction * walkSpeed * dt;
          if (Math.sign(s.target - s.angle) !== direction) {
            s.angle = s.target;
            if (s.napAfterWalk) enter("sleep", rand(20_000, 32_000));
            else enter("sit", rand(2500, 5500));
          }
          break;
        }
        case "sit":
          if (time > s.until) afterSitting();
          break;
        case "watch":
          if (time - s.lastActive > 1800) enter("sit", rand(1500, 3000));
          break;
        case "stretch":
          if (time > s.until) enter("sit", 2500);
          break;
        case "sleep":
          if (time > s.until) wake();
          break;
      }
      s.tilt = placeRig(rig, s.angle);
      look();
      s.frame = requestAnimationFrame(tick);
    };

    const onPointer = (event: PointerEvent) => {
      const box = composition.getBoundingClientRect();
      const distance = Math.hypot(
        event.clientX - (box.left + box.width / 2),
        event.clientY - (box.top + box.height / 2),
      );
      if (distance > box.width * nearFactor) return;
      s.pointer = { x: event.clientX, y: event.clientY, at: now() };
      s.lastActive = now();
      if (event.pointerType !== "mouse") return; // touch reacts to taps only
      if (s.mode === "sleep") wake();
      else if (s.mode === "walk" || s.mode === "sit") enter("watch");
      if (s.mode === "watch")
        face(toLocal(event.clientX, event.clientY).x >= 0 ? 1 : -1);
    };

    pokeRef.current = () => {
      s.lastActive = now();
      if (s.mode === "sleep") {
        wake();
        return;
      }
      if (!reduced.matches) setHops((count) => count + 1);
      if (s.mode !== "stretch") enter("watch");
    };

    // Only animate while the photo is on screen.
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(s.frame);
      if (!entry.isIntersecting) return;
      s.last = now();
      s.frame = requestAnimationFrame(tick);
    });
    visibility.observe(composition);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    return () => {
      visibility.disconnect();
      cancelAnimationFrame(s.frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      pokeRef.current = () => {};
    };
  }, []);

  return (
    <div
      ref={rigRef}
      className="pc-rig"
      style={
        {
          "--x": startEdge.x.toFixed(2),
          "--y": startEdge.y.toFixed(2),
          "--tilt": startEdge.tilt.toFixed(2),
        } as React.CSSProperties
      }
    >
      <button
        ref={catRef}
        type="button"
        className="pc"
        data-pose={pose}
        aria-label={t("portraitCat")}
        onClick={() => pokeRef.current()}
      >
        <span key={hops} className="pc-jump" data-hop={hops > 0 || undefined}>
          <svg
            viewBox="0 0 120 84"
            className="pc-svg"
            style={{ scale: `${facing} 1` }}
            aria-hidden="true"
          >
            <WalkPose />
            <SitPose />
            <SleepPose />
            <StretchPose />
          </svg>
        </span>
        {hops > 0 && (
          <span key={`spark-${hops}`} className="pc-spark" aria-hidden="true">
            ✦
          </span>
        )}
      </button>
    </div>
  );
}

/** Head centred on (0,0), facing right; shared by every pose. */
function Head({
  x,
  y,
  tilt = 0,
  asleep = false,
}: {
  x: number;
  y: number;
  tilt?: number;
  asleep?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <path className="pc-fill" d="M-7 -8.5-8-20l8 7.6M5-12l6.5-7.5.5 14.5" />
      <path
        className="pc-fill"
        d="M-10-1C-10-9-4-13 2-12.5 9-12 13-6 12 1 11 8 5 11.5-1 11-7 10.5-10 5-10-1Z"
      />
      <path d="M-6-11-6.6-16M7-13.5l3-3.5" strokeOpacity=".45" />
      {asleep ? (
        <path d="M-5-1.5q2.5 2 5 0M3-1.5q2.5 2 5 0" />
      ) : (
        <g className="pc-eyes" fill="currentColor" stroke="none">
          <circle cx="-2.5" cy="-1.5" r="1.9" />
          <circle cx="5.5" cy="-1.5" r="1.9" />
        </g>
      )}
      <path d="M.5 3.2h3L2 5Z" fill="currentColor" strokeWidth="1" />
      <path d="M2 5v1.3m0 0-2 1.2m2-1.2 2 1.2" strokeWidth="1.1" />
      <path
        d="M-5 4.5-15 3.5M-5 6.5-14 9M9 4l10-2M9 6l9 2"
        strokeWidth=".9"
        strokeOpacity=".6"
      />
    </g>
  );
}

function WalkPose() {
  return (
    <g className="pc-pose pc-walk">
      <g className="pc-torso">
        <path
          className="pc-tail"
          d="M31 46C21 44 14 34 17 23c1.5-5 6.5-4 5.5 0"
        />
        <path className="pc-leg pc-leg-b" d="M46 58v21h4" strokeOpacity=".55" />
        <path className="pc-leg pc-leg-a" d="M75 56l1 23h4" strokeOpacity=".55" />
        <path
          className="pc-fill"
          d="M30 46c0-8 12-11 26-10s20 2 24 8c3 6 0 14-6 16-12 3-30 3-38 0-5-2-6-8-6-14Z"
        />
        <path className="pc-leg pc-leg-a" d="M38 57l-1 22h4" />
        <path className="pc-leg pc-leg-b" d="M68 58l1 21h4" />
        <Head x={84} y={34} />
      </g>
    </g>
  );
}

function SitPose() {
  return (
    <g className="pc-pose pc-sit">
      <path
        className="pc-tail"
        d="M45 77C33 80 24 76 25 68c1-5 6-4 5 0"
      />
      <path
        className="pc-fill"
        d="M53 39c-8 6-12 18-10 30 1 8 5 10 13 10h18c4 0 5-4 3-8 2-10 1-22-5-30Z"
      />
      <path d="M47 64c6-6 15-3 16 6 .5 5-2 8-5 9" />
      <path d="M67 52v26m5-24v24m-8 1h6m0 0h7" />
      <Head x={65} y={30} />
    </g>
  );
}

function SleepPose() {
  return (
    <g className="pc-pose pc-sleep">
      <g className="pc-breath">
        <path
          className="pc-fill"
          d="M26 79c-6 0-8-9-4-16 6-11 24-15 40-13 14 2 24 10 24 20 0 6-3 9-8 9Z"
        />
        <path d="M28 77c12 5 34 5 46-1 4-2 5-6 2-7" />
        <path d="M40 60c4-3 10-4 14-3" strokeOpacity=".45" />
        <Head x={77} y={65} tilt={12} asleep />
      </g>
      <g className="pc-zzz" fill="currentColor" stroke="none">
        <text className="pc-z" x="90" y="48" fontSize="9">z</text>
        <text className="pc-z" x="98" y="37" fontSize="11">z</text>
        <text className="pc-z" x="107" y="25" fontSize="13">z</text>
      </g>
    </g>
  );
}

function StretchPose() {
  return (
    <g className="pc-pose pc-stretch">
      <path className="pc-tail" d="M31 38C24 28 26 16 33 11" />
      <path d="M35 47l-1 32h4M41 50v29h4" />
      <path d="M72 63l24 16h5M78 62l26 15h5" />
      <path
        className="pc-fill"
        d="M30 38c0-6 8-6 16-2 12 6 24 16 34 22 4 3 2 8-3 8-11-2-25-8-37-14-7-3-10-8-10-14Z"
      />
      <Head x={88} y={56} tilt={-10} />
    </g>
  );
}
