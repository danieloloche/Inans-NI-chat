import * as THREE from 'three';

/**
 * Procedural Texture Generator
 * Creates realistic PBR surface textures completely in memory using HTML5 2D Canvas.
 * Zero external network or asset dependencies (zero 404s).
 */

/**
 * Soft radial gaussian contact shadow texture for grounding 3D models flush on the floor.
 */
export function createContactShadowTexture(size: number = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const center = size / 2;
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, center * 0.95);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.75)');
    gradient.addColorStop(0.25, 'rgba(0, 0, 0, 0.45)');
    gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.18)');
    gradient.addColorStop(0.8, 'rgba(0, 0, 0, 0.05)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural brushed anisotropic metal normal/roughness map
 */
export function createBrushedMetalTexture(size: number = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Fine directional micro-scratches
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    for (let i = 0; i < 600; i++) {
      const y = Math.random() * size;
      const height = 0.5 + Math.random() * 1.5;
      const length = 20 + Math.random() * 80;
      const x = Math.random() * size;
      ctx.fillRect(x, y, length, height);
      if (x + length > size) {
        ctx.fillRect(0, y, (x + length) - size, height);
      }
    }

    // Subtle darker grain
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let i = 0; i < 500; i++) {
      const y = Math.random() * size;
      const height = 0.5 + Math.random() * 1.2;
      const length = 15 + Math.random() * 60;
      const x = Math.random() * size;
      ctx.fillRect(x, y, length, height);
      if (x + length > size) {
        ctx.fillRect(0, y, (x + length) - size, height);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

/**
 * Procedural carbon-fiber weave pattern
 */
export function createCarbonFiberTexture(size: number = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#151515';
    ctx.fillRect(0, 0, size, size);

    const step = 8;
    for (let x = 0; x < size; x += step) {
      for (let y = 0; y < size; y += step) {
        const isAlternate = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = isAlternate ? '#242424' : '#0d0d0d';
        ctx.fillRect(x, y, step, step);

        // Highlight line across weave
        ctx.fillStyle = isAlternate ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(x + 1, y + 1, step - 2, 1);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural radial chronometer / horology dial markings
 */
export function createDialMarkingsTexture(size: number = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const center = size / 2;
    const radius = size * 0.44;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;

    // Draw 60 minute / second ticks
    for (let i = 0; i < 60; i++) {
      const angle = (i * Math.PI * 2) / 60;
      const isHour = i % 5 === 0;
      const innerR = isHour ? radius - 14 : radius - 7;
      
      const x1 = center + Math.cos(angle) * radius;
      const y1 = center + Math.sin(angle) * radius;
      const x2 = center + Math.cos(angle) * innerR;
      const y2 = center + Math.sin(angle) * innerR;

      ctx.lineWidth = isHour ? 3 : 1.2;
      ctx.strokeStyle = isHour ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Outer concentric calibration track
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(center, center, radius - 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Procedural grid floor texture for architectural studio context
 */
export function createStudioGridTexture(size: number = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#f5f4ef';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(180, 170, 155, 0.35)';
    ctx.lineWidth = 1;

    const divisions = 16;
    const step = size / divisions;

    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Major grid line accent
    ctx.strokeStyle = 'rgba(220, 110, 40, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 10);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
