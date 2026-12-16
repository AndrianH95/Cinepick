import type { ReactNode } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';

export const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const SHUTTER_EASE: [number, number, number, number] = [0.19, 1, 0.22, 1];

export const PROJECTOR_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 28,
  mass: 0.85,
};

export function CinemaScrollProgress({ accentColor = '#C89D66' }: { accentColor?: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, backgroundColor: accentColor }}
      className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left opacity-85"
    />
  );
}

export function SpotlightStage({
  children,
  triggerKey,
  accentHex = '#C89D66',
  intensity = 'expressive',
  className = '',
}: {
  children: ReactNode;
  triggerKey: string;
  accentHex?: string;
  intensity?: 'subtle' | 'expressive';
  className?: string;
}) {
  const yOffset = intensity === 'expressive' ? 18 : 8;
  const duration = intensity === 'expressive' ? 0.44 : 0.24;

  return (
    <motion.div
      key={triggerKey}
      initial={{ opacity: 0, y: yOffset, scale: intensity === 'expressive' ? 0.988 : 1 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration, ease: CINEMA_EASE }}
      style={{
        boxShadow:
          intensity === 'expressive'
            ? `0 24px 70px -20px ${accentHex}2b`
            : undefined,
      }}
      className={`relative rounded-[10px] ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function ProjectorShutterBar({
  active,
  progressLabel,
  accentHex = '#C89D66',
}: {
  active: boolean;
  progressLabel?: string;
  accentHex?: string;
}) {
  if (!active) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="mb-5 flex items-center justify-between gap-3 rounded-[8px] border border-[#C89D66]/40 bg-[#14141B]/95 px-4 py-2.5 text-xs"
    >
      <div className="flex items-center gap-2.5">
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
          style={{ borderTopColor: accentHex }}
          className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#C89D66]/25"
        />
        <span className="font-medium text-[#F5F2EB]">{progressLabel}</span>
      </div>
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ repeat: Infinity, duration: 0.75, ease: 'easeInOut' }}
          style={{ backgroundColor: accentHex }}
          className="h-full w-1/2 rounded-full"
        />
      </div>
    </motion.div>
  );
}

export function MotionCardItem({
  children,
  index = 0,
  intensity = 'expressive',
  className = '',
}: {
  children: ReactNode;
  index?: number;
  intensity?: 'subtle' | 'expressive';
  className?: string;
}) {
  const delay = intensity === 'expressive' ? Math.min(index * 0.045, 0.35) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: intensity === 'expressive' ? 14 : 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: CINEMA_EASE }}
      whileHover={
        intensity === 'expressive'
          ? { y: -3, transition: { duration: 0.2, ease: SHUTTER_EASE } }
          : undefined
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}