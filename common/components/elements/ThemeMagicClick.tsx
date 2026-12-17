"use client";

import { useEffect, useState, useCallback } from "react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  rotation: number;
  color: string;
}

const MAX_ACTIVE_PARTICLES = 24;

// Singleton AudioContext agar tidak bocor (leak) setiap kali layar diklik
let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

// THEME CONFIGURATIONS
const themeConfigs = {
  forest: {
    colors: ["#ead161", "#fbe400", "#fffa86", "#c2a725"],
    shape: "star",
    playSound: () => {
      try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const playTone = (freq: number, startTime: number, duration: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);
          gain.gain.setValueAtTime(0, ctx.currentTime + startTime);
          gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + startTime + duration * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);
          osc.start(ctx.currentTime + startTime);
          osc.stop(ctx.currentTime + startTime + duration);
        };
        playTone(880, 0, 0.3);
        playTone(1108.73, 0.05, 0.3);
        playTone(1318.51, 0.1, 0.4);
        playTone(1760, 0.15, 0.5);
      } catch {}
    },
  },
  dark: {
    colors: ["#818cf8", "#a78bfa", "#c084fc", "#e879f9"],
    shape: "diamond",
    playSound: () => {
      try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        // Deep warm synth pulse — volume dinaikkan (gain 0.12) agar terdengar jelas di speaker laptop & HP
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "triangle";
        osc.frequency.setValueAtTime(380, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.35);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1250, ctx.currentTime);

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.38);
      } catch {}
    },
  },
  light: {
    colors: ["#38bdf8", "#34d399", "#fbbf24", "#fb923c"],
    shape: "circle",
    playSound: () => {
      try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "sine";
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
      } catch {}
    },
  },
};

const ThemeMagicClick = () => {
  const { theme } = useTheme();
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleGlobalClick = useCallback(
    (e: MouseEvent) => {
      const activeTheme =
        theme === "forest" || theme === "dark" || theme === "light" ? theme : "light";
      const config = themeConfigs[activeTheme];

      config.playSound();

      if (
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      const numParticles = Math.floor(Math.random() * 3) + 5;
      const newParticles: Particle[] = Array.from({ length: numParticles }).map(() => {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * 30 + 10;
        return {
          id: Date.now() + Math.random(),
          x: e.clientX + Math.cos(angle) * distance,
          y: e.clientY + Math.sin(angle) * distance,
          size: Math.random() * 10 + 8,
          rotation: Math.random() * 360,
          color: config.colors[Math.floor(Math.random() * config.colors.length)],
        };
      });

      const batchIds = new Set(newParticles.map((np) => np.id));
      setParticles((prev) => [...prev, ...newParticles].slice(-MAX_ACTIVE_PARTICLES));

      setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !batchIds.has(p.id)));
      }, 900);
    },
    [theme],
  );

  useEffect(() => {
    if (!mounted) return;
    window.addEventListener("click", handleGlobalClick, { passive: true });
    return () => {
      window.removeEventListener("click", handleGlobalClick);
    };
  }, [handleGlobalClick, mounted]);

  if (!mounted || !theme) return null;

  const renderShape = (themeMode: string) => {
    if (themeMode === "forest") {
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M12 2l2.4 7.4h7.6l-6.2 4.5 2.4 7.4-6.2-4.5-6.2 4.5 2.4-7.4-6.2-4.5h7.6z" />
        </svg>
      );
    }
    if (themeMode === "dark") {
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
          <path d="M12 2l10 10-10 10L2 12z" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%">
        <circle cx="12" cy="12" r="10" />
      </svg>
    );
  };

  const activeTheme =
    theme === "forest" || theme === "dark" || theme === "light" ? theme : "light";

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      <AnimatePresence>
        {particles.map((particle) => (
          <motion.div
            key={particle.id}
            initial={{
              opacity: 1,
              x: particle.x,
              y: particle.y,
              scale: 0,
              rotate: particle.rotation,
            }}
            animate={{
              opacity: 0,
              y: particle.y - 40 - Math.random() * 40,
              x: particle.x + (Math.random() - 0.5) * 40,
              scale: 1.5,
              rotate: particle.rotation + 90,
            }}
            transition={{ duration: 0.75, ease: "easeOut" }}
            className="absolute"
            style={{
              width: particle.size,
              height: particle.size,
              color: particle.color,
            }}
          >
            {renderShape(activeTheme)}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ThemeMagicClick;
