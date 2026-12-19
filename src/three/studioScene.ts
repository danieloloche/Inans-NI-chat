import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PBRMaterialLibrary, FinishConfig, FINISH_PRESETS, MaterialFinishId } from './materials';
import { createContactShadowTexture, createStudioGridTexture } from './proceduralTextures';
import { 
  ProceduralModelResult, 
  ModelPresetId, 
  buildQuantumCore, 
  buildTourbillonChronometer, 
  buildCyberneticDrone, 
  buildArchitecturalPavilion,
  buildSolarHelios,
  buildDnaNanobot
} from './proceduralModels';

export type LightingPresetId = 'studio' | 'sunset' | 'cyber' | 'noir';
export type CameraPresetId = 'perspective' | 'front' | 'top' | 'macro';

export interface StudioSceneOptions {
  container: HTMLDivElement;
  onModelLoaded?: (name: string, partCount: number) => void;
}

export class ThreeStudioScene {
  public container: HTMLDivElement;
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public controls: OrbitControls;
  public isSoftwareGl: boolean;
  
  public materialLib: PBRMaterialLibrary;
  public currentModel: ProceduralModelResult | null = null;
  public currentFinish: FinishConfig;
  public currentModelId: ModelPresetId = 'quantum_core';

  // Lighting Rig
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private contactShadowMesh: THREE.Mesh;
  private gridFloorMesh: THREE.Mesh;

  // Animation & Loop
  private frameId: number = 0;
  private clock: THREE.Clock;
  private isDestroyed: boolean = false;
  private isAutoRotating: boolean = false;
  private isWireframe: boolean = false;

  // Exploded View target & current
  private targetExplode: number = 0;
  private currentExplode: number = 0;

  // Camera Target Interpolation
  private cameraTargetPos: THREE.Vector3 | null = null;

  constructor(options: StudioSceneOptions) {
    this.container = options.container;

    // 1. Detect software WebGL from GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    // 2. Initialize Three.js WebGLRenderer compliant with Three.js Skill
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.container.appendChild(this.renderer.domElement);

    // 3. Scene & Camera Setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xfcfbf8);
    this.scene.fog = new THREE.FogExp2(0xfcfbf8, 0.04);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.set(4.5, 3.2, 5.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02; // Prevent camera sinking under floor
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 18;
    this.controls.target.set(0, 1.2, 0);
    this.controls.update();

    // 4. Mandatory Procedural Studio Environment Reflection (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 5. Materials Library
    this.materialLib = new PBRMaterialLibrary(this.isSoftwareGl);
    this.currentFinish = FINISH_PRESETS[0];

    // 6. 3-Point Studio Lighting Rig
    this.fillLight = new THREE.HemisphereLight(0xfff6ea, 0x9099a8, 1.2);
    this.scene.add(this.fillLight);

    this.keyLight = new THREE.DirectionalLight(0xffeedd, 2.4);
    this.keyLight.position.set(5, 7, 5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    if (this.keyLight.shadow) {
      this.keyLight.shadow.mapSize.width = 2048;
      this.keyLight.shadow.mapSize.height = 2048;
      this.keyLight.shadow.camera.near = 0.5;
      this.keyLight.shadow.camera.far = 25;
      const d = 4.5;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xcceeff, 1.5);
    this.rimLight.position.set(-5, 4, -4);
    this.scene.add(this.rimLight);

    // 7. Contact Shadow Grounding & Floor Grid
    const shadowTex = createContactShadowTexture(256);
    const shadowGeo = new THREE.PlaneGeometry(6, 6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    this.contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadowMesh.position.y = 0.005;
    this.scene.add(this.contactShadowMesh);

    const gridTex = createStudioGridTexture(512);
    const gridGeo = new THREE.PlaneGeometry(36, 36);
    gridGeo.rotateX(-Math.PI / 2);
    const gridMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.85,
      metalness: 0.05
    });
    this.gridFloorMesh = new THREE.Mesh(gridGeo, gridMat);
    this.gridFloorMesh.position.y = 0;
    this.gridFloorMesh.receiveShadow = !this.isSoftwareGl;
    this.scene.add(this.gridFloorMesh);

    // 8. Load Initial Procedural Model
    this.loadModel('quantum_core');

    // 9. Resize Listener
    window.addEventListener('resize', this.handleResize);

    // 10. Start Clock & Render Loop
    this.clock = new THREE.Clock();
    this.startLoop();
  }

  public loadModel(modelId: ModelPresetId) {
    if (this.currentModel) {
      this.scene.remove(this.currentModel.root);
    }
    this.currentModelId = modelId;

    switch (modelId) {
      case 'quantum_core':
        this.currentModel = buildQuantumCore(this.currentFinish, this.materialLib);
        this.controls.target.set(0, 1.4, 0);
        break;
      case 'tourbillon':
        this.currentModel = buildTourbillonChronometer(this.currentFinish, this.materialLib);
        this.controls.target.set(0, 0.6, 0);
        break;
      case 'drone':
        this.currentModel = buildCyberneticDrone(this.currentFinish, this.materialLib);
        this.controls.target.set(0, 1.1, 0);
        break;
      case 'pavilion':
        this.currentModel = buildArchitecturalPavilion(this.currentFinish, this.materialLib);
        this.controls.target.set(0, 1.0, 0);
        break;
      case 'helios':
        this.currentModel = buildSolarHelios(this.currentFinish, this.materialLib);
        this.controls.target.set(0, 1.3, 0);
        break;
      case 'dna_helix':
        this.currentModel = buildDnaNanobot(this.currentFinish, this.materialLib);
        this.controls.target.set(0, 1.3, 0);
        break;
    }

    if (this.currentModel) {
      this.scene.add(this.currentModel.root);
      this.currentExplode = 0;
      this.targetExplode = 0;
      this.currentModel.updateExplode(0);
      if (this.isWireframe) {
        this.applyWireframe(true);
      }
    }
  }

  public takeSnapshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public getSceneStats() {
    let vertexCount = 0;
    if (this.currentModel) {
      this.currentModel.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const geom = (obj as THREE.Mesh).geometry;
          if (geom && geom.attributes && geom.attributes.position) {
            vertexCount += geom.attributes.position.count;
          }
        }
      });
    }
    return {
      modelName: this.currentModel?.name || 'Inans 3D Model',
      category: this.currentModel?.category || 'Computational Geometry',
      partCount: this.currentModel?.partCount || 0,
      vertexCount
    };
  }

  public setFinish(finishId: MaterialFinishId) {
    const found = FINISH_PRESETS.find(f => f.id === finishId);
    if (!found) return;
    this.currentFinish = found;
    if (this.currentModel) {
      this.currentModel.updateFinish(found, this.materialLib);
    }
  }

  public setExplodedFactor(factor: number) {
    this.targetExplode = Math.max(0, Math.min(1, factor));
  }

  public setLightingPreset(presetId: LightingPresetId) {
    switch (presetId) {
      case 'studio':
        this.scene.background = new THREE.Color(0xfcfbf8);
        this.scene.fog = new THREE.FogExp2(0xfcfbf8, 0.04);
        this.keyLight.color.set(0xffeedd);
        this.keyLight.intensity = 2.4;
        this.fillLight.color.set(0xfff6ea);
        this.fillLight.groundColor.set(0x9099a8);
        this.fillLight.intensity = 1.2;
        this.rimLight.color.set(0xcceeff);
        this.rimLight.intensity = 1.5;
        break;
      case 'sunset':
        this.scene.background = new THREE.Color(0x2a1a1f);
        this.scene.fog = new THREE.FogExp2(0x2a1a1f, 0.05);
        this.keyLight.color.set(0xff7733);
        this.keyLight.intensity = 3.2;
        this.fillLight.color.set(0xff9966);
        this.fillLight.groundColor.set(0x331122);
        this.fillLight.intensity = 1.4;
        this.rimLight.color.set(0xffccaa);
        this.rimLight.intensity = 2.0;
        break;
      case 'cyber':
        this.scene.background = new THREE.Color(0x0a0c14);
        this.scene.fog = new THREE.FogExp2(0x0a0c14, 0.05);
        this.keyLight.color.set(0x38bdf8);
        this.keyLight.intensity = 2.8;
        this.fillLight.color.set(0xa855f7);
        this.fillLight.groundColor.set(0x064e3b);
        this.fillLight.intensity = 1.6;
        this.rimLight.color.set(0xf43f5e);
        this.rimLight.intensity = 2.6;
        break;
      case 'noir':
        this.scene.background = new THREE.Color(0x111111);
        this.scene.fog = new THREE.FogExp2(0x111111, 0.05);
        this.keyLight.color.set(0xffffff);
        this.keyLight.intensity = 3.6;
        this.fillLight.color.set(0x222222);
        this.fillLight.groundColor.set(0x050505);
        this.fillLight.intensity = 0.5;
        this.rimLight.color.set(0xffffff);
        this.rimLight.intensity = 2.5;
        break;
    }
  }

  public setCameraPreset(preset: CameraPresetId) {
    const targetLook = this.controls.target.clone();
    let pos = new THREE.Vector3();

    switch (preset) {
      case 'perspective':
        pos.set(4.5, 3.2, 5.2);
        break;
      case 'front':
        pos.set(0, targetLook.y + 0.2, 5.5);
        break;
      case 'top':
        pos.set(0, 6.8, 0.1);
        break;
      case 'macro':
        pos.set(targetLook.x + 1.2, targetLook.y + 0.4, targetLook.z + 1.8);
        break;
    }

    this.cameraTargetPos = pos;
  }

  public toggleAutoRotate() {
    this.isAutoRotating = !this.isAutoRotating;
  }

  public toggleWireframe() {
    this.isWireframe = !this.isWireframe;
    this.applyWireframe(this.isWireframe);
  }

  private applyWireframe(wire: boolean) {
    if (!this.currentModel) return;
    this.currentModel.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material;
        if (Array.isArray(m)) {
          m.forEach((mat) => {
            if (mat && 'wireframe' in mat) {
              (mat as THREE.MeshStandardMaterial).wireframe = wire;
            }
          });
        } else if (m && 'wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = wire;
        }
      }
    });
  }

  private handleResize = () => {
    if (this.isDestroyed || !this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.isDestroyed) return;
      const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync && gl.deleteSync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.isDestroyed) return;
      const delta = Math.min(this.clock.getDelta(), 0.1);
      const elapsedTime = this.clock.getElapsedTime();

      // 1. Smoothly damp exploded view separation
      this.currentExplode = THREE.MathUtils.damp(this.currentExplode, this.targetExplode, 8, delta);
      if (this.currentModel) {
        this.currentModel.updateExplode(this.currentExplode);
        this.currentModel.updateAnimation(elapsedTime, delta);
      }

      // 2. Smoothly damp camera presets
      if (this.cameraTargetPos) {
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.cameraTargetPos.x, 6, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.cameraTargetPos.y, 6, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.cameraTargetPos.z, 6, delta);

        if (this.camera.position.distanceTo(this.cameraTargetPos) < 0.05) {
          this.cameraTargetPos = null;
        }
      }

      // 3. Auto rotation
      if (this.isAutoRotating) {
        this.controls.autoRotate = true;
        this.controls.autoRotateSpeed = 1.2;
      } else {
        this.controls.autoRotate = false;
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);

      // Software WebGL pacing guard
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.isDestroyed = true;
    window.removeEventListener('resize', this.handleResize);
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.controls.dispose();
    this.materialLib.dispose();

    // Traverse and dispose geometries and textures
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach(m => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
