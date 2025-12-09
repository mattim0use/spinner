"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Application,
  Container,
  Graphics,
  Text,
  TextStyle,
  BlurFilter,
} from "pixi.js";
import gsap from "gsap";
import confetti from "canvas-confetti";

const TAU = Math.PI * 2;
const WHEEL_SIZE = 520;

function truncateAddress(addr = "") {
  if (!addr) return "";
  if (addr.length <= 8) return addr;
  return `${addr.slice(0, 3)}...${addr.slice(-3)}`;
}

export default function WinnerWheel({ holders = [], winner = "", onSpinAgain }) {
  const canvasWrapRef = useRef(null);
  const appRef = useRef(null);
  const wheelContainerRef = useRef(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [pointerPulse, setPointerPulse] = useState(false);

  const normalizedHolders = useMemo(() => {
    if (!holders || holders.length === 0) return [];
    return holders
      .map((h) => ({
        address: h.address,
        amount: Number(h.amount) || 0,
      }))
      .filter((h) => h.amount > 0);
  }, [holders]);

  const totalTokens = useMemo(
    () => normalizedHolders.reduce((sum, h) => sum + h.amount, 0),
    [normalizedHolders]
  );

  // Initialize Pixi application once
  useEffect(() => {
    if (!canvasWrapRef.current || appRef.current) return;

    let mounted = true;

    (async () => {
      const app = new Application();
      await app.init({
        width: WHEEL_SIZE,
        height: WHEEL_SIZE,
        backgroundAlpha: 0,
        antialias: true,
      });

      if (!mounted) {
        app.destroy(true, { children: true });
        return;
      }

      app.canvas.style.width = "100%";
      app.canvas.style.height = "100%";
      app.canvas.style.display = "block";

      const wheelContainer = new Container();
      wheelContainer.x = WHEEL_SIZE / 2;
      wheelContainer.y = WHEEL_SIZE / 2;

      const stageBackdrop = new Graphics();
      stageBackdrop.beginFill(0x040604, 0.82);
      stageBackdrop.drawCircle(WHEEL_SIZE / 2, WHEEL_SIZE / 2, WHEEL_SIZE / 2.12);
      stageBackdrop.endFill();
      stageBackdrop.filters = [new BlurFilter(10)];

      app.stage.addChild(stageBackdrop);
      app.stage.addChild(wheelContainer);

      canvasWrapRef.current.appendChild(app.canvas);
      appRef.current = app;
      wheelContainerRef.current = wheelContainer;
    })();

    return () => {
      mounted = false;
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
      wheelContainerRef.current = null;
    };
  }, []);

  // Draw slices whenever holder data changes
  useEffect(() => {
    const app = appRef.current;
    const wheel = wheelContainerRef.current;
    if (!app || !wheel) return;

    wheel.removeChildren();

    if (!normalizedHolders.length) {
      app.render();
      return;
    }

    // Outer neon ring glow
    const glowRing = new Graphics();
    glowRing.lineStyle(16, 0x00ff66, 0.35);
    glowRing.drawCircle(0, 0, WHEEL_SIZE * 0.48);
    glowRing.filters = [new BlurFilter(18)];
    wheel.addChild(glowRing);

    const outerRing = new Graphics();
    outerRing.beginFill(0x050805);
    outerRing.lineStyle(8, 0x00ff66, 0.9);
    outerRing.drawCircle(0, 0, WHEEL_SIZE * 0.47);
    outerRing.endFill();
    outerRing.filters = [new BlurFilter(6)];
    wheel.addChild(outerRing);

    let startAngle = -Math.PI / 2; // align pointer to 12 o'clock
    const fontSize = Math.max(11, 16 - Math.floor(normalizedHolders.length / 6));

    normalizedHolders.forEach((holder, idx) => {
      const sliceAngle = totalTokens > 0 ? (holder.amount / totalTokens) * TAU : 0;
      const slice = new Graphics();
      const isEven = idx % 2 === 0;

      slice.beginFill(isEven ? 0x0b0f0c : 0x101512, 0.95);
      slice.lineStyle(2.5, 0x00ff66, 0.9);
      slice.moveTo(0, 0);
      slice.arc(0, 0, WHEEL_SIZE * 0.45, startAngle, startAngle + sliceAngle);
      slice.lineTo(0, 0);
      slice.endFill();

      const text = new Text(
        truncateAddress(holder.address),
        new TextStyle({
          fill: "#00ff66",
          fontSize,
          fontWeight: "600",
          fontFamily: "Space Grotesk, Inter, sans-serif",
          stroke: "#003b1d",
          strokeThickness: 2,
          dropShadow: true,
          dropShadowColor: "#00ff66",
          dropShadowBlur: 4,
        })
      );

      const mid = startAngle + sliceAngle / 2;
      const textRadius = WHEEL_SIZE * 0.28;
      text.anchor.set(0.5);
      text.position.set(Math.cos(mid) * textRadius, Math.sin(mid) * textRadius);
      // Align text tangent to the arc for a cleaner along-the-slice orientation
      text.rotation = mid;

      wheel.addChild(slice);
      wheel.addChild(text);

      startAngle += sliceAngle;
    });

    const hub = new Graphics();
    hub.beginFill(0x060a08);
    hub.lineStyle(4, 0x00ff66, 0.95);
    hub.drawCircle(0, 0, 40);
    hub.endFill();
    hub.filters = [new BlurFilter(4)];
    wheel.addChild(hub);

    const innerGlow = new Graphics();
    innerGlow.lineStyle(7, 0x00ff66, 0.35);
    innerGlow.drawCircle(0, 0, WHEEL_SIZE * 0.35);
    innerGlow.filters = [new BlurFilter(14)];
    wheel.addChild(innerGlow);

    app.render();
  }, [normalizedHolders, totalTokens]);

  // Spin to the current winner when data changes
  useEffect(() => {
    if (!normalizedHolders.length || !winner) return;
    spinToWinner(winner);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winner, normalizedHolders]);

  const spinToWinner = (winningAddress) => {
    const wheel = wheelContainerRef.current;
    if (!wheel || !normalizedHolders.length) return;

    const total = totalTokens || 1;
    let start = -Math.PI / 2;
    const winnerIndex = normalizedHolders.findIndex((h) => h.address === winningAddress);

    const targetIndex =
      winnerIndex >= 0 ? winnerIndex : Math.floor(Math.random() * normalizedHolders.length);
    let midpoint = -Math.PI / 2;

    normalizedHolders.forEach((h, idx) => {
      const slice = (h.amount / total) * TAU;
      if (idx === targetIndex) {
        midpoint = start + slice / 2;
      }
      start += slice;
    });

    const fullSpins = 6 + Math.floor(Math.random() * 3); // 6–8 full spins
    const targetRotation = -(midpoint + fullSpins * TAU);

    gsap.killTweensOf(wheel);
    setShowModal(false);
    setPointerPulse(false);

    // Normalize starting rotation to avoid jitter and always spin from 0
    gsap.set(wheel, { rotation: 0 });

    gsap.fromTo(
      wheel,
      { rotation: 0 },
      {
        rotation: targetRotation,
        duration: 4.6,
        ease: "power4.out",
        onStart: () => setIsSpinning(true),
        onComplete: () => {
          wheel.rotation = targetRotation;
          setIsSpinning(false);
          setPointerPulse(true);
          setShowModal(true);
          fireConfetti();
        },
      }
    );
  };

  const fireConfetti = () => {
    const bursts = 3 + Math.floor(Math.random() * 3); // 3–5 bursts
    for (let i = 0; i < bursts; i++) {
      confetti({
        particleCount: 80,
        spread: 65,
        origin: { x: 0.5, y: 0.4 },
        startVelocity: 45,
        ticks: 180,
      });
    }
  };

  return (
    <div className="relative flex flex-col items-center gap-6">
      <div
        className="relative flex items-center justify-center w-[320px] h-[320px] md:w-[520px] md:h-[520px] neon-ring shadow-neon-strong"
        style={{ filter: "drop-shadow(0 12px 50px rgba(0,255,102,0.35))" }}
      >
        <div
          ref={canvasWrapRef}
          className="relative w-full h-full rounded-full overflow-visible pointer-events-none"
        />

        <div
          className={`absolute -top-3 left-1/2 -translate-x-1/2 ${
            pointerPulse ? "animate-pointer-pulse" : ""
          }`}
        >
          <div className="relative">
            <div className="w-0 h-0 border-l-[16px] border-r-[16px] border-t-[26px] border-l-transparent border-r-transparent border-t-neon drop-shadow-[0_0_18px_rgba(0,255,102,0.9)]" />
            <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-black absolute bottom-[6px] left-1/2 -translate-x-1/2" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            if (onSpinAgain && !isSpinning) {
              onSpinAgain();
            }
          }}
          disabled={isSpinning}
          className="px-5 py-2 rounded-full bg-neon/20 border border-neon/70 text-neon font-semibold uppercase tracking-wide shadow-neon hover:bg-neon/30 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSpinning ? "Spinning..." : "Spin Again"}
        </button>
        <div className="text-xs text-gray-400">
          Weighted by token amounts - {normalizedHolders.length} holders
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-strong px-4">
          <div className="relative w-full max-w-md rounded-2xl border border-neon/60 bg-[#07100c]/80 px-6 py-6 shadow-neon animate-pulse-neon">
            <div className="absolute inset-0 rounded-2xl blur-3xl opacity-30 bg-neon/40" />
            <div className="relative space-y-3 text-center">
              <div className="text-3xl">🎉 Winner!</div>
              <div className="text-neon text-lg font-semibold break-all">{winner}</div>
              <button
                onClick={() => setShowModal(false)}
                className="mt-2 px-4 py-2 rounded-full bg-neon text-black font-bold shadow-neon hover:shadow-neon-strong transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

