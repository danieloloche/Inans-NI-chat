import React, { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Sparkles } from 'lucide-react';
import inansProfile from '../assets/images/inans_profile_1783881234753.jpg';

interface InansLogo3DProps {
  size?: 'sm' | 'md' | 'lg' | 'hero';
  interactive?: boolean;
  showAura?: boolean;
  showSparkles?: boolean;
  showSheen?: boolean;
  onClick?: () => void;
  className?: string;
}

export function InansLogo3D({
  size = 'hero',
  interactive = true,
  showAura = true,
  showSparkles = true,
  showSheen = true,
  onClick,
  className = '',
}: InansLogo3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Dimension scaling map
  const sizeConfig = {
    sm: {
      container: 'w-10 h-10',
      inner: 'rounded-xl',
      badgeSize: 'w-3.5 h-3.5',
      badgeIcon: 'w-2 h-2',
      aura: 'w-16 h-16',
      ringOuter: 'w-16 h-16',
      ringInner: 'w-12 h-12',
    },
    md: {
      container: 'w-20 h-20 sm:w-24 sm:h-24',
      inner: 'rounded-2xl',
      badgeSize: 'w-6 h-6',
      badgeIcon: 'w-3.5 h-3.5',
      aura: 'w-36 h-36',
      ringOuter: 'w-36 h-36',
      ringInner: 'w-28 h-28',
    },
    lg: {
      container: 'w-28 h-28 sm:w-32 sm:h-32',
      inner: 'rounded-3xl',
      badgeSize: 'w-7 h-7',
      badgeIcon: 'w-4 h-4',
      aura: 'w-48 h-48',
      ringOuter: 'w-48 h-48',
      ringInner: 'w-40 h-40',
    },
    hero: {
      container: 'w-32 h-32 sm:w-44 sm:h-44',
      inner: 'rounded-[24px] sm:rounded-[28px]',
      badgeSize: 'w-8 h-8 sm:w-9 sm:h-9',
      badgeIcon: 'w-4.5 h-4.5 sm:w-5 sm:h-5',
      aura: 'w-56 h-56 sm:w-64 sm:h-64',
      ringOuter: 'w-56 h-56 sm:w-64 sm:h-64',
      ringInner: 'w-44 h-44 sm:w-52 sm:h-52',
    },
  }[size];

  // Motion values for smooth interactive 3D physics tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Springs for silky smooth damping
  const springConfig = { damping: 20, stiffness: 260, mass: 0.6 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [18, -18]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-22, 22]), springConfig);
  const sheenX = useSpring(useTransform(mouseX, [-0.5, 0.5], ['-40%', '140%']), springConfig);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    if (!interactive) return;
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  // Device orientation / gyro support for mobile 3D tilt
  useEffect(() => {
    if (!interactive) return;
    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        // Gamma is left/right (-90 to 90), Beta is front/back (-180 to 180)
        const clampX = Math.max(-1, Math.min(1, e.gamma / 28));
        const clampY = Math.max(-1, Math.min(1, (e.beta - 40) / 28));
        mouseX.set(clampX * 0.4);
        mouseY.set(clampY * 0.4);
      }
    };

    window.addEventListener('deviceorientation', handleDeviceOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
    };
  }, [interactive]);

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      style={{ perspective: 1200 }}
      className={`relative inline-flex items-center justify-center select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Layer 1: Ambient 3D Volumetric Aura and Orbital Rings */}
      {showAura && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {/* Outer Cosmic Orbital Ring (Dashed with Golden Light) */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
            style={{
              transform: 'rotateX(62deg)',
            }}
            className={`absolute ${sizeConfig.ringOuter} rounded-full border border-orange-400/35 border-dashed pointer-events-none shadow-[0_0_25px_rgba(249,115,22,0.2)]`}
          />

          {/* Inner Counter-Rotating Orbital Ring (Dotted Amber) */}
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            style={{
              transform: 'rotateX(54deg) rotateY(15deg)',
            }}
            className={`absolute ${sizeConfig.ringInner} rounded-full border border-amber-300/40 border-dotted pointer-events-none`}
          />

          {/* Orbiting Golden Satellite Particle Beacon */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            className={`absolute ${sizeConfig.ringOuter} flex items-start justify-center pointer-events-none`}
          >
            <div className="w-2.5 h-2.5 -mt-1 rounded-full bg-gradient-to-tr from-amber-400 to-orange-500 shadow-[0_0_12px_#f97316] ring-2 ring-white/90" />
          </motion.div>

          {/* Counter-Orbiting Mending Heart Rose Satellite Beacon */}
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className={`absolute ${sizeConfig.ringInner} flex items-end justify-center pointer-events-none`}
          >
            <div className="w-2 h-2 -mb-1 rounded-full bg-gradient-to-tr from-rose-400 to-pink-500 shadow-[0_0_10px_#f43f5e] ring-2 ring-white/90" />
          </motion.div>

          {/* Radiant Harmonic Breathing Bloom */}
          <motion.div
            animate={{
              scale: [0.92, 1.16, 0.92],
              opacity: [0.45, 0.85, 0.45],
            }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute ${sizeConfig.aura} rounded-full bg-gradient-to-tr from-orange-500/35 via-amber-400/30 to-rose-400/30 blur-2xl pointer-events-none`}
          />
        </div>
      )}

      {/* Layer 2: 3D Tilting Core Emblem Canvas */}
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        animate={
          !isHovered
            ? {
                y: [-6, 6, -6],
                rotateZ: [-1.5, 1.5, -1.5],
              }
            : { y: 0 }
        }
        transition={
          !isHovered
            ? {
                duration: 4.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : { duration: 0.2 }
        }
        className={`relative z-10 ${sizeConfig.container} p-1 rounded-[30px] flex items-center justify-center`}
      >
        {/* Layer 2.1: 3D Chamfered Glass Chassis & Multi-Stop Metallic Rim */}
        <div
          style={{
            transform: 'translateZ(0px)',
            boxShadow: `
              0 24px 48px -12px rgba(234, 88, 12, 0.38),
              0 12px 24px -8px rgba(0, 0, 0, 0.12),
              0 0 0 1.5px rgba(255, 255, 255, 0.85),
              inset 0 2px 4px rgba(255, 255, 255, 0.95),
              inset 0 -3px 8px rgba(234, 88, 12, 0.25)
            `,
          }}
          className={`w-full h-full p-1 bg-gradient-to-b from-white via-orange-50/90 to-amber-100/80 rounded-[26px] relative overflow-hidden backdrop-blur-md`}
        >
          {/* Layer 2.2: Floating inans Portrait Core (elevated 26px in 3D space) */}
          <div
            style={{
              transform: 'translateZ(26px)',
              transformStyle: 'preserve-3d',
            }}
            className={`w-full h-full ${sizeConfig.inner} overflow-hidden bg-stone-900 relative flex items-center justify-center shadow-inner border border-orange-200/60`}
          >
            <img
              src={inansProfile}
              alt="inans 3D logo"
              className="w-full h-full object-cover select-none pointer-events-none"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/icon-192.png';
              }}
              referrerPolicy="no-referrer"
            />

            {/* Dynamic Glass Specular Light Sheen sweep (elevated 34px) */}
            {showSheen && (
              <motion.div
                style={{
                  left: sheenX,
                  transform: 'translateZ(34px) rotate(25deg)',
                }}
                className="absolute -inset-full w-24 bg-gradient-to-r from-transparent via-white/70 to-transparent pointer-events-none blur-[1px] opacity-75"
              />
            )}

            {/* Vignette & Soft Gradient Depth Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-orange-950/25 via-transparent to-white/20 pointer-events-none" />
          </div>

          {/* Ambient Rim Reflection */}
          <div className="absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/70 pointer-events-none" />
        </div>

        {/* Layer 3: Protruding 3D "NI" Badge & Sparkle (Elevated 52px out in front) */}
        {showSparkles && (
          <motion.div
            style={{
              transform: 'translateZ(52px)',
              transformStyle: 'preserve-3d',
            }}
            animate={{
              scale: [1, 1.12, 1],
              rotate: [0, 6, 0],
            }}
            transition={{
              duration: 3.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`absolute -bottom-2 -right-2 ${sizeConfig.badgeSize} rounded-2xl bg-gradient-to-tr from-orange-600 via-orange-500 to-amber-400 text-white shadow-[0_8px_16px_rgba(249,115,22,0.45)] border-2 border-white flex items-center justify-center z-20`}
            title="Natural Intelligence (NI)"
          >
            <Sparkles className={`${sizeConfig.badgeIcon} text-white drop-shadow-sm`} />
          </motion.div>
        )}

        {/* Layer 4: Floating Top-Left Micro Sparkle (Elevated 40px) */}
        {showSparkles && size === 'hero' && (
          <motion.div
            style={{
              transform: 'translateZ(40px)',
            }}
            animate={{
              opacity: [0.4, 1, 0.4],
              scale: [0.85, 1.25, 0.85],
            }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.6,
            }}
            className="absolute -top-1.5 -left-1.5 p-1 rounded-xl bg-white/90 shadow-md border border-orange-200/80 text-orange-600 z-20 pointer-events-none"
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
