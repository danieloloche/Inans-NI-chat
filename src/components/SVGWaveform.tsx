import React, { useEffect, useRef, useState, useMemo } from 'react';

export interface SVGWaveformProps {
  volume: number;
  resonance: number;
  active: boolean;
  isSpeaking?: boolean;
  frequencyData?: number[] | Uint8Array;
  size?: number;
  className?: string;
  children?: React.ReactNode;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  maxLife: number;
  life: number;
  color: string;
  shape: 'circle' | 'star' | 'streak' | 'ring';
  rotation: number;
  rotationSpeed: number;
  band: 'bass' | 'mid' | 'high';
}

interface Shockwave {
  id: number;
  r: number;
  maxR: number;
  opacity: number;
  color: string;
  strokeWidth: number;
}

export function SVGWaveform({
  volume = 0,
  resonance = 0,
  active = false,
  isSpeaking = false,
  frequencyData,
  size = 280,
  className = '',
  children
}: SVGWaveformProps) {
  const [time, setTime] = useState(0);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [shockwaves, setShockwaves] = useState<Shockwave[]>([]);
  const prevVolumeRef = useRef(volume);
  const particleIdCounter = useRef(1);
  const shockwaveIdCounter = useRef(1);
  const animFrameRef = useRef<number | null>(null);

  // Derive frequency bands (Bass, Mid, High)
  const bands = useMemo(() => {
    if (!frequencyData || frequencyData.length === 0) {
      // Synthesize dynamic harmonic bands based on volume if no raw FFT is supplied
      const base = active || isSpeaking ? volume : 0;
      return {
        bass: Math.min(1, base * 1.3 + Math.sin(time * 3) * 0.15 * base),
        mid: Math.min(1, base * 1.1 + Math.cos(time * 5) * 0.2 * base),
        high: Math.min(1, base * 0.9 + Math.sin(time * 9) * 0.25 * base),
        spectrum: Array.from({ length: 16 }, (_, i) => 
          Math.max(0, Math.min(1, base * (0.6 + 0.4 * Math.sin(time * 4 + i * 0.5))))
        )
      };
    }

    const arr = Array.from(frequencyData);
    const count = arr.length;
    const norm = (v: number) => (v > 1 ? v / 255 : v);

    const bassSlice = arr.slice(0, Math.max(1, Math.floor(count * 0.2)));
    const midSlice = arr.slice(Math.floor(count * 0.2), Math.floor(count * 0.65));
    const highSlice = arr.slice(Math.floor(count * 0.65));

    const avg = (s: number[]) => (s.length ? s.reduce((a, b) => a + norm(b), 0) / s.length : 0);

    const bass = avg(bassSlice);
    const mid = avg(midSlice);
    const high = avg(highSlice);

    // 16-bin downsampled normalized spectrum
    const spectrum: number[] = [];
    const step = Math.max(1, Math.floor(count / 16));
    for (let i = 0; i < 16; i++) {
      const idx = Math.min(count - 1, i * step);
      spectrum.push(norm(arr[idx] || 0));
    }

    return { bass, mid, high, spectrum };
  }, [frequencyData, volume, active, isSpeaking, time]);

  // Main Animation and Particle Physics Loop
  useEffect(() => {
    const loop = () => {
      setTime(prev => prev + 0.05 + resonance * 0.04 + volume * 0.08);

      const center = size / 2;
      const effectiveVol = Math.max(volume, isSpeaking ? 0.35 : 0);
      const isVoiceEmitting = active || isSpeaking || effectiveVol > 0.04;

      // 1. Detect Audio Transients & Explosions
      const volDelta = effectiveVol - prevVolumeRef.current;
      const isPeak = volDelta > 0.06 || (effectiveVol > 0.25 && Math.random() < 0.22);
      const isExtremeBurst = volDelta > 0.15 || (effectiveVol > 0.55 && Math.random() < 0.35);

      const newParticles: Particle[] = [];
      const newShockwaves: Shockwave[] = [];

      if (isVoiceEmitting) {
        // A. Peak Explosions
        if (isPeak || isExtremeBurst) {
          const burstCount = isExtremeBurst 
            ? Math.floor(18 + effectiveVol * 28 + bands.high * 15) 
            : Math.floor(8 + effectiveVol * 16 + bands.mid * 10);

          // Add a resonant expanding shockwave ring on strong vocal attacks
          if (effectiveVol > 0.2) {
            newShockwaves.push({
              id: shockwaveIdCounter.current++,
              r: 45 + effectiveVol * 20,
              maxR: 90 + effectiveVol * 70 + bands.bass * 50,
              opacity: 0.75 + effectiveVol * 0.25,
              color: effectiveVol > 0.5 ? 'rgba(251, 146, 60, 0.9)' : 'rgba(254, 215, 170, 0.8)',
              strokeWidth: 2 + effectiveVol * 3
            });
          }

          for (let i = 0; i < burstCount; i++) {
            // Angle distributed radially with frequency jitter
            const baseAngle = (i / burstCount) * Math.PI * 2;
            const angleJitter = (Math.random() - 0.5) * 0.45;
            const angle = baseAngle + angleJitter;

            // Speed scaled by volume and band intensities
            const speed = (2.2 + effectiveVol * 6.5 + Math.random() * 4.5) * (1 + resonance * 0.3);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            // Determine frequency band for particle archetype
            const rand = Math.random();
            let band: 'bass' | 'mid' | 'high' = 'mid';
            let shape: 'circle' | 'star' | 'streak' = 'circle';
            let color = 'rgba(251, 146, 60, 0.9)';
            let particleSize = 2.5 + Math.random() * 3 + effectiveVol * 3;
            let maxLife = 35 + Math.random() * 30 + effectiveVol * 20;

            if (rand < 0.28 || bands.high > 0.4) {
              band = 'high';
              shape = rand < 0.15 ? 'star' : 'streak';
              color = rand < 0.5 ? '#ffffff' : 'rgba(254, 240, 138, 0.95)'; // Radiant gold / pure white
              particleSize = 1.8 + Math.random() * 2.8;
              maxLife = 25 + Math.random() * 25;
            } else if (rand < 0.65 || bands.mid > 0.35) {
              band = 'mid';
              shape = 'circle';
              color = 'rgba(249, 115, 22, 0.9)'; // Vivid inans orange
              particleSize = 2.4 + Math.random() * 3.2;
              maxLife = 35 + Math.random() * 35;
            } else {
              band = 'bass';
              shape = 'circle';
              color = 'rgba(234, 88, 12, 0.75)'; // Deep amber resonance
              particleSize = 3.5 + Math.random() * 4 + bands.bass * 3;
              maxLife = 45 + Math.random() * 30;
            }

            // Spawn radius near the center core
            const spawnRadius = 38 + Math.random() * 12 + effectiveVol * 15;
            const px = center + Math.cos(angle) * spawnRadius;
            const py = center + Math.sin(angle) * spawnRadius;

            newParticles.push({
              id: particleIdCounter.current++,
              x: px,
              y: py,
              vx,
              vy,
              size: particleSize,
              maxLife,
              life: maxLife,
              color,
              shape,
              rotation: Math.random() * 360,
              rotationSpeed: (Math.random() - 0.5) * 12,
              band
            });
          }
        }

        // B. Continuous Ambient Emitter (floating embers while speaking)
        if (Math.random() < 0.4 + effectiveVol * 0.5) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.8 + effectiveVol * 2.2 + Math.random() * 1.5;
          const spawnRadius = 35 + Math.random() * 15;

          newParticles.push({
            id: particleIdCounter.current++,
            x: center + Math.cos(angle) * spawnRadius,
            y: center + Math.sin(angle) * spawnRadius,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.3, // Slight upward drift
            size: 1.5 + Math.random() * 2,
            maxLife: 40 + Math.random() * 30,
            life: 40 + Math.random() * 30,
            color: Math.random() > 0.5 ? 'rgba(253, 186, 116, 0.8)' : 'rgba(255, 237, 213, 0.85)',
            shape: Math.random() > 0.75 ? 'star' : 'circle',
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 6,
            band: 'mid'
          });
        }
      }

      // 2. Update Existing Particles
      setParticles(prev => {
        const updated = prev
          .map(p => {
            const drag = 0.94;
            const newVx = p.vx * drag;
            const newVy = p.vy * drag - (p.band === 'high' ? 0.05 : 0.02); // Buoyancy
            const newX = p.x + newVx;
            const newY = p.y + newVy;
            const newLife = p.life - 1;
            const newRotation = p.rotation + p.rotationSpeed;

            return {
              ...p,
              x: newX,
              y: newY,
              vx: newVx,
              vy: newVy,
              life: newLife,
              rotation: newRotation
            };
          })
          .filter(p => p.life > 0);

        // Cap maximum simultaneous particles for 60fps performance
        const combined = [...updated, ...newParticles];
        return combined.slice(-70);
      });

      // 3. Update Shockwaves
      setShockwaves(prev => {
        const updated = prev
          .map(sw => ({
            ...sw,
            r: sw.r + (sw.maxR - sw.r) * 0.12,
            opacity: sw.opacity * 0.88,
            strokeWidth: Math.max(0.5, sw.strokeWidth * 0.94)
          }))
          .filter(sw => sw.opacity > 0.03 && sw.r < sw.maxR * 0.98);

        return [...updated, ...newShockwaves].slice(-6);
      });

      prevVolumeRef.current = effectiveVol;
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [active, isSpeaking, resonance, size, volume, bands]);

  // Center coordinate
  const center = size / 2;
  const effectiveVol = Math.max(volume, isSpeaking ? 0.35 : 0);

  // SVG Waveform harmonic path generator
  const getWavePath = (offset: number, ampMultiplier: number, freqMultiplier: number) => {
    const points: string[] = [];
    const width = size;
    const midY = size / 2;
    const amp = (effectiveVol * (size * 0.35) + 3) * ampMultiplier * (1 + resonance * 0.3);

    const step = 4;
    for (let x = 0; x <= width; x += step) {
      const radians = (x / width) * Math.PI * 2 * freqMultiplier + time + offset;
      const envelope = Math.sin((x / width) * Math.PI); // Pin to ends
      const y = midY + Math.sin(radians) * amp * envelope;
      points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return `M ${points.join(' L ')}`;
  };

  // Radial Equalizer Spikes based on frequency spectrum
  const radialEqualizerPoints = useMemo(() => {
    const count = 32;
    const baseRadius = 55 + effectiveVol * 15;
    const points: { x1: number; y1: number; x2: number; y2: number; opacity: number; color: string }[] = [];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      const spectrumIdx = i % bands.spectrum.length;
      const freqVal = bands.spectrum[spectrumIdx] || 0;
      
      const spikeHeight = 4 + freqVal * (28 + effectiveVol * 35) + (active || isSpeaking ? Math.sin(time * 6 + i) * 3 : 0);
      
      const x1 = center + Math.cos(angle) * baseRadius;
      const y1 = center + Math.sin(angle) * baseRadius;
      const x2 = center + Math.cos(angle) * (baseRadius + spikeHeight);
      const y2 = center + Math.sin(angle) * (baseRadius + spikeHeight);

      const opacity = 0.2 + freqVal * 0.7 + (isSpeaking ? 0.2 : 0);
      const color = freqVal > 0.6 
        ? 'rgb(249, 115, 22)' 
        : freqVal > 0.3 
        ? 'rgb(251, 146, 60)' 
        : 'rgb(253, 186, 116)';

      points.push({ x1, y1, x2, y2, opacity, color });
    }
    return points;
  }, [bands.spectrum, center, effectiveVol, isSpeaking, active, time]);

  return (
    <div 
      className={`relative flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 overflow-visible pointer-events-none z-10"
      >
        <defs>
          {/* Luminous Glow Filter for particles and core */}
          <filter id="waveform-bloom" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Intense Spark Filter */}
          <filter id="spark-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Central Radial Aura Gradient */}
          <radialGradient id="core-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(251, 146, 60, 0.45)" />
            <stop offset="50%" stopColor="rgba(249, 115, 22, 0.18)" />
            <stop offset="100%" stopColor="rgba(249, 115, 22, 0)" />
          </radialGradient>

          {/* Particle Star Path */}
          <g id="star-sparkle">
            <polygon points="0,-4 1.2,-1.2 4,0 1.2,1.2 0,4 -1.2,1.2 -4,0 -1.2,-1.2" />
          </g>
        </defs>

        {/* 1. Background Concentric Reference & Resonance Rings */}
        <circle
          cx={center}
          cy={center}
          r={center * 0.88}
          fill="none"
          stroke="rgba(249, 115, 22, 0.08)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx={center}
          cy={center}
          r={center * 0.68}
          fill="none"
          stroke="rgba(249, 115, 22, 0.06)"
          strokeWidth="1"
        />
        <circle
          cx={center}
          cy={center}
          r={center * 0.48}
          fill="none"
          stroke="rgba(249, 115, 22, 0.05)"
          strokeWidth="1"
        />

        {/* 2. Expanding Audio Shockwaves on vocal attacks */}
        {shockwaves.map(sw => (
          <circle
            key={sw.id}
            cx={center}
            cy={center}
            r={sw.r}
            fill="none"
            stroke={sw.color}
            strokeWidth={sw.strokeWidth}
            opacity={sw.opacity}
            filter="url(#waveform-bloom)"
          />
        ))}

        {/* 3. Central Ambient Pulse Glow */}
        {(active || isSpeaking) && (
          <circle
            cx={center}
            cy={center}
            r={50 + effectiveVol * 35 + resonance * 15}
            fill="url(#core-aura)"
            filter="url(#waveform-bloom)"
          />
        )}

        {/* 4. Radial Equalizer Beams */}
        {(active || isSpeaking) && radialEqualizerPoints.map((pt, idx) => (
          <line
            key={idx}
            x1={pt.x1}
            y1={pt.y1}
            x2={pt.x2}
            y2={pt.y2}
            stroke={pt.color}
            strokeWidth={1.8}
            strokeLinecap="round"
            opacity={pt.opacity}
          />
        ))}

        {/* 5. Fluid SVG Waveforms */}
        {active || isSpeaking ? (
          <g filter="url(#waveform-bloom)">
            {/* Outer Pale Wave */}
            <path
              d={getWavePath(0, 0.45, 1.2)}
              fill="none"
              stroke="rgba(251, 146, 60, 0.25)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Mid Resonant Wave */}
            <path
              d={getWavePath(Math.PI / 3, 0.85, 1.8)}
              fill="none"
              stroke="rgba(251, 146, 60, 0.55)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Core Vocal Energy Wave */}
            <path
              d={getWavePath(Math.PI * 0.75, 1.3, 2.4)}
              fill="none"
              stroke="rgb(249, 115, 22)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <line
            x1={center * 0.3}
            y1={center}
            x2={center * 1.7}
            y2={center}
            stroke="#e7e5e4"
            strokeWidth="3"
            strokeLinecap="round"
            className="animate-pulse"
          />
        )}

        {/* 6. Dynamic Explosive Particles Layer */}
        {particles.map(p => {
          const progress = p.life / p.maxLife; // 1 -> 0
          const opacity = Math.min(1, progress * (0.8 + effectiveVol * 0.3));
          const scale = (0.3 + 0.7 * progress) * (1 + (p.band === 'high' ? 0.2 : 0));

          if (p.shape === 'star') {
            return (
              <g
                key={p.id}
                transform={`translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)}) scale(${scale.toFixed(2)}) rotate(${p.rotation.toFixed(1)})`}
                opacity={opacity}
                filter="url(#spark-glow)"
              >
                <use href="#star-sparkle" fill={p.color} />
              </g>
            );
          }

          if (p.shape === 'streak') {
            const streakLen = (4 + effectiveVol * 8) * scale;
            const angle = Math.atan2(p.vy, p.vx);
            const x2 = p.x - Math.cos(angle) * streakLen;
            const y2 = p.y - Math.sin(angle) * streakLen;

            return (
              <line
                key={p.id}
                x1={p.x.toFixed(1)}
                y1={p.y.toFixed(1)}
                x2={x2.toFixed(1)}
                y2={y2.toFixed(1)}
                stroke={p.color}
                strokeWidth={p.size * 0.8}
                strokeLinecap="round"
                opacity={opacity}
                filter="url(#spark-glow)"
              />
            );
          }

          // Default Circle Spark
          return (
            <circle
              key={p.id}
              cx={p.x.toFixed(1)}
              cy={p.y.toFixed(1)}
              r={(p.size * scale).toFixed(1)}
              fill={p.color}
              opacity={opacity}
              filter={p.band === 'high' ? 'url(#spark-glow)' : undefined}
            />
          );
        })}
      </svg>

      {/* Center Avatar / Content Slot */}
      {children && (
        <div className="relative z-20 flex items-center justify-center pointer-events-auto">
          {children}
        </div>
      )}
    </div>
  );
}

export default SVGWaveform;
