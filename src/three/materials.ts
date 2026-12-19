import * as THREE from 'three';
import { createBrushedMetalTexture, createCarbonFiberTexture } from './proceduralTextures';

export type MaterialFinishId = 'titanium' | 'rosegold' | 'cyberpunk' | 'sapphire' | 'stealth';

export interface FinishConfig {
  id: MaterialFinishId;
  name: string;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  transmission: number;
  ior: number;
  description: string;
}

export const FINISH_PRESETS: FinishConfig[] = [
  {
    id: 'titanium',
    name: 'Brushed Aerospace Titanium',
    primaryColor: 0xd8dbe0,
    secondaryColor: 0x90949c,
    accentColor: 0xe0702b, // Inans warm orange accent
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.35,
    transmission: 0,
    ior: 1.5,
    description: 'Precision grade 5 titanium with directional brush grain and warm copper accents.'
  },
  {
    id: 'rosegold',
    name: '18K Rose Gold & Platinum',
    primaryColor: 0xe6b8a2,
    secondaryColor: 0xf4d3c2,
    accentColor: 0xd9534f, // Ruby gem accent
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.6,
    transmission: 0,
    ior: 1.55,
    description: 'Mirror-polished 18-karat rose gold alloy with deep specular warmth.'
  },
  {
    id: 'cyberpunk',
    name: 'Obsidian & Neon Violet',
    primaryColor: 0x181a20,
    secondaryColor: 0x242836,
    accentColor: 0xa855f7, // Vibrant purple accent
    metalness: 0.88,
    roughness: 0.12,
    clearcoat: 0.8,
    transmission: 0,
    ior: 1.6,
    description: 'High-gloss volcanic obsidian with holographic quantum violet luminance.'
  },
  {
    id: 'sapphire',
    name: 'Optical Sapphire & Crystal',
    primaryColor: 0xe8f4f8,
    secondaryColor: 0xa5c9eb,
    accentColor: 0x38bdf8,
    metalness: 0.1,
    roughness: 0.05,
    clearcoat: 1.0,
    transmission: 0.92,
    ior: 1.77,
    description: 'Ultra-pure refractive synthetic corundum crystal with optical dispersion.'
  },
  {
    id: 'stealth',
    name: 'Forged Carbon Stealth',
    primaryColor: 0x1a1a1a,
    secondaryColor: 0x333333,
    accentColor: 0x10b981, // Emerald laser accent
    metalness: 0.45,
    roughness: 0.38,
    clearcoat: 0.4,
    transmission: 0,
    ior: 1.5,
    description: 'Matte carbon matrix with aerodynamic micro-texture and laser guidance.'
  }
];

export class PBRMaterialLibrary {
  public brushedTexture: THREE.CanvasTexture;
  public carbonTexture: THREE.CanvasTexture;
  public isSoftwareGl: boolean;

  constructor(isSoftwareGl: boolean = false) {
    this.isSoftwareGl = isSoftwareGl;
    this.brushedTexture = createBrushedMetalTexture();
    this.carbonTexture = createCarbonFiberTexture();
  }

  /**
   * Generates primary chassis PBR material based on finish selection
   */
  createChassisMaterial(finish: FinishConfig): THREE.MeshPhysicalMaterial {
    const isTransmissive = finish.transmission > 0.5 && !this.isSoftwareGl;
    
    return new THREE.MeshPhysicalMaterial({
      color: finish.primaryColor,
      metalness: isTransmissive ? 0.05 : finish.metalness,
      roughness: isTransmissive ? 0.05 : finish.roughness,
      clearcoat: finish.clearcoat,
      clearcoatRoughness: 0.1,
      roughnessMap: this.brushedTexture,
      transmission: isTransmissive ? finish.transmission : 0,
      opacity: isTransmissive ? (this.isSoftwareGl ? 0.35 : 1) : 1,
      transparent: isTransmissive,
      ior: finish.ior,
      thickness: isTransmissive ? 1.4 : 0,
      reflectivity: 0.9,
      envMapIntensity: 1.2
    });
  }

  /**
   * Generates secondary mechanical components (gears, linkages, brackets)
   */
  createMechanicalMaterial(finish: FinishConfig): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: finish.secondaryColor,
      metalness: 0.92,
      roughness: 0.28,
      envMapIntensity: 1.0
    });
  }

  /**
   * Generates accent hardware (fasteners, laser rings, emissive cores)
   */
  createAccentMaterial(finish: FinishConfig, isEmissive: boolean = false): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({
      color: finish.accentColor,
      emissive: isEmissive ? finish.accentColor : 0x000000,
      emissiveIntensity: isEmissive ? 2.2 : 0,
      metalness: 0.85,
      roughness: 0.18,
      envMapIntensity: 1.4
    });
  }

  /**
   * Optical Glass dome / containment shell
   */
  createGlassMaterial(): THREE.MeshPhysicalMaterial {
    const useTransmission = !this.isSoftwareGl;

    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.05,
      roughness: 0.04,
      transmission: useTransmission ? 0.95 : 0,
      opacity: useTransmission ? 1 : 0.32,
      transparent: true,
      ior: 1.52,
      thickness: 1.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false, // Prevents z-buffer occlusion of interior parts
      envMapIntensity: 1.5
    });
  }

  /**
   * Synthetic Ruby Horological Jewel Bearing
   */
  createRubyJewelMaterial(): THREE.MeshPhysicalMaterial {
    return new THREE.MeshPhysicalMaterial({
      color: 0xd91e48,
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
      transmission: this.isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: 0.95,
      ior: 1.77,
      envMapIntensity: 1.8
    });
  }

  dispose() {
    this.brushedTexture.dispose();
    this.carbonTexture.dispose();
  }
}
