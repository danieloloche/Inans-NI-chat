import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  RotateCw, 
  Eye, 
  Maximize2, 
  Minimize2, 
  Sun, 
  Camera, 
  Sparkles, 
  Sliders, 
  Layers, 
  Box, 
  ChevronDown, 
  ChevronUp,
  Cpu,
  Clock,
  Compass,
  Building2,
  Activity
} from 'lucide-react';
import { ThreeStudioScene, LightingPresetId, CameraPresetId } from '../three/studioScene';
import { ModelPresetId } from '../three/proceduralModels';
import { FINISH_PRESETS, MaterialFinishId } from '../three/materials';

interface ThreeStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialModel?: ModelPresetId;
}

const MODEL_ITEMS: { id: ModelPresetId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'quantum_core', label: 'Neural Quantum Core', icon: Cpu },
  { id: 'tourbillon', label: 'Tourbillon Chronometer', icon: Clock },
  { id: 'drone', label: 'Cybernetic Drone', icon: Compass },
  { id: 'pavilion', label: 'Zen Pavilion', icon: Building2 },
  { id: 'helios', label: 'Solar Chrono Helios', icon: Sun },
  { id: 'dna_helix', label: 'DNA Bio-Nanobot', icon: Activity }
];

const LIGHTING_ITEMS: { id: LightingPresetId; label: string }[] = [
  { id: 'studio', label: 'Studio Daylight' },
  { id: 'sunset', label: 'Warm Sunset' },
  { id: 'cyber', label: 'Cyber Neon' },
  { id: 'noir', label: 'Moody Noir' }
];

const CAMERA_ITEMS: { id: CameraPresetId; label: string }[] = [
  { id: 'perspective', label: '3/4 Angle' },
  { id: 'front', label: 'Front' },
  { id: 'top', label: 'Top' },
  { id: 'macro', label: 'Macro' }
];

export function ThreeStudioModal({ isOpen, onClose, initialModel = 'quantum_core' }: ThreeStudioModalProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ThreeStudioScene | null>(null);

  const [selectedModel, setSelectedModel] = useState<ModelPresetId>(initialModel);
  const [selectedFinish, setSelectedFinish] = useState<MaterialFinishId>('titanium');
  const [selectedLighting, setSelectedLighting] = useState<LightingPresetId>('studio');
  const [selectedCamera, setSelectedCamera] = useState<CameraPresetId>('perspective');
  const [explodeValue, setExplodeValue] = useState<number>(0);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(false);
  const [isWireframe, setIsWireframe] = useState<boolean>(false);
  const [isControlsCollapsed, setIsControlsCollapsed] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'models' | 'explode' | 'finishes' | 'lighting' | 'camera'>('models');
  const [webglError, setWebglError] = useState<string | null>(null);

  // Initialize Three.js scene once when modal opens
  useEffect(() => {
    if (!isOpen || !mountRef.current) return;

    let studio: ThreeStudioScene | null = null;
    try {
      setWebglError(null);
      studio = new ThreeStudioScene({
        container: mountRef.current
      });
      sceneRef.current = studio;

      studio.loadModel(selectedModel);
      studio.setFinish(selectedFinish);
      studio.setLightingPreset(selectedLighting);
    } catch (err: any) {
      console.warn('3D Studio WebGL initialization notice:', err);
      setWebglError(err?.message || 'Interactive 3D rendering (WebGL) is unavailable on this browser or device.');
      sceneRef.current = null;
    }

    return () => {
      try {
        studio?.dispose();
      } catch {}
      sceneRef.current = null;
    };
  }, [isOpen]);

  // Synchronize model switch
  const handleModelSelect = useCallback((modelId: ModelPresetId) => {
    setSelectedModel(modelId);
    setExplodeValue(0);
    sceneRef.current?.loadModel(modelId);
    sceneRef.current?.setExplodedFactor(0);
  }, []);

  // Synchronize finish
  const handleFinishSelect = useCallback((finishId: MaterialFinishId) => {
    setSelectedFinish(finishId);
    sceneRef.current?.setFinish(finishId);
  }, []);

  // Synchronize lighting
  const handleLightingSelect = useCallback((lightingId: LightingPresetId) => {
    setSelectedLighting(lightingId);
    sceneRef.current?.setLightingPreset(lightingId);
  }, []);

  // Synchronize camera
  const handleCameraSelect = useCallback((camId: CameraPresetId) => {
    setSelectedCamera(camId);
    sceneRef.current?.setCameraPreset(camId);
  }, []);

  // Synchronize exploded view
  const handleExplodeChange = useCallback((val: number) => {
    setExplodeValue(val);
    sceneRef.current?.setExplodedFactor(val);
  }, []);

  // Auto rotate toggle
  const handleToggleAutoRotate = useCallback(() => {
    setIsAutoRotating(prev => !prev);
    sceneRef.current?.toggleAutoRotate();
  }, []);

  // Wireframe toggle
  const handleToggleWireframe = useCallback(() => {
    setIsWireframe(prev => !prev);
    sceneRef.current?.toggleWireframe();
  }, []);

  // Snapshot export
  const handleSnapshot = useCallback(() => {
    if (!sceneRef.current) return;
    try {
      const dataUrl = sceneRef.current.takeSnapshot();
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `inans-${selectedModel}-snapshot.png`;
      a.click();
    } catch (err) {
      console.error('Failed to capture 3D snapshot:', err);
    }
  }, [selectedModel]);

  // Keyboard shortcut: H for hide/show controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setIsControlsCollapsed(prev => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
      <div className={`relative w-full h-full ${isFullscreen ? 'p-0' : 'p-2 sm:p-4'} flex flex-col items-center justify-center`}>
        
        {/* Main 3D Viewport Container */}
        <div className={`relative w-full h-full bg-[#fcfbf8] dark:bg-[#0d0f14] ${isFullscreen ? 'rounded-none' : 'rounded-3xl border border-stone-200/60 dark:border-stone-800/80 shadow-2xl'} overflow-hidden select-none`}>
          
          {/* Isolated WebGL Mount Canvas Container */}
          <div 
            ref={mountRef} 
            className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
            aria-label="Interactive 3D Viewport"
          />

          {webglError && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-stone-950/90 p-6 text-center">
              <div className="max-w-sm rounded-2xl bg-stone-900 border border-stone-800 p-6 space-y-3 shadow-xl">
                <p className="text-sm font-bold text-stone-100">3D Viewport Unavailable</p>
                <p className="text-xs text-stone-400 leading-relaxed">{webglError}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-all cursor-pointer"
                >
                  Close 3D Studio
                </button>
              </div>
            </div>
          )}

          {/* Top Header: Minimal Title & Essential Actions (Zero Viewport Occlusion) */}
          <div className="absolute top-4 inset-x-4 flex items-center justify-between pointer-events-none z-10">
            {/* Minimal Spec Badge (Top-Left) */}
            <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-stone-900/90 border border-stone-200/80 dark:border-stone-800 shadow-sm backdrop-blur-md">
              <div className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold font-sans text-stone-900 dark:text-stone-100">
                    {MODEL_ITEMS.find(m => m.id === selectedModel)?.label}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 font-semibold">
                    Studio PBR
                  </span>
                </div>
                <p className="text-[10px] text-stone-500 dark:text-stone-400 leading-none">
                  Three.js Engine • Zero-Occlusion Viewport
                </p>
              </div>
            </div>

            {/* Top Right Controls (Snapshot, Fullscreen & Close) */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSnapshot}
                className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white/90 dark:bg-stone-900/90 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200/80 dark:border-stone-800 shadow-sm transition-all cursor-pointer text-xs font-semibold"
                title="Capture 2x Studio Snapshot (PNG)"
              >
                <Camera className="w-3.5 h-3.5 text-orange-600" />
                <span className="hidden sm:inline">Snapshot</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(prev => !prev)}
                className="p-2.5 rounded-2xl bg-white/90 dark:bg-stone-900/90 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200/80 dark:border-stone-800 shadow-sm transition-all cursor-pointer"
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-2xl bg-white/90 dark:bg-stone-900/90 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200/80 dark:border-stone-800 shadow-sm transition-all cursor-pointer"
                title="Close 3D Studio"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unified Collapsible Bottom Dock (Zero Viewport Occlusion) */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[94%] max-w-[920px] pointer-events-auto z-20 flex flex-col items-center">
            
            {/* Collapse / Expand Toggle Button */}
            <button
              type="button"
              onClick={() => setIsControlsCollapsed(prev => !prev)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 dark:bg-stone-900/95 border border-stone-200/80 dark:border-stone-800 text-[11px] font-semibold text-stone-700 dark:text-stone-300 shadow-md hover:bg-stone-50 dark:hover:bg-stone-800 transition-all mb-1.5 cursor-pointer"
              title="Toggle HUD (Hotkey: H)"
            >
              {isControlsCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-orange-600" />
                  <span>Show Controls (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
                  <span>Cinema Mode (H)</span>
                </>
              )}
            </button>

            {/* Sleek Horizontal Glassmorphic Control Dock */}
            <AnimatePresence>
              {!isControlsCollapsed && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full bg-white/95 dark:bg-stone-900/95 border border-stone-200/80 dark:border-stone-800 rounded-3xl p-3 sm:p-4 shadow-xl backdrop-blur-md space-y-3"
                >
                  {/* Category Nav Tabs */}
                  <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar border-b border-stone-100 dark:border-stone-800 pb-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab('models')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'models'
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <Box className="w-3.5 h-3.5" />
                        <span>Models</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('explode')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'explode'
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Exploded View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('finishes')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'finishes'
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>PBR Finishes</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('lighting')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'lighting'
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5" />
                        <span>Lighting</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('camera')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          activeTab === 'camera'
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                        }`}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Camera</span>
                      </button>
                    </div>

                    {/* Quick Toggles (Auto Rotate & Wireframe) */}
                    <div className="flex items-center gap-1 pl-2 border-l border-stone-200 dark:border-stone-800 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleAutoRotate}
                        className={`p-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                          isAutoRotating
                            ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300'
                            : 'border-stone-200 dark:border-stone-800 text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800'
                        }`}
                        title="Toggle continuous auto-rotation"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleWireframe}
                        className={`p-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                          isWireframe
                            ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-300'
                            : 'border-stone-200 dark:border-stone-800 text-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800'
                        }`}
                        title="Toggle wireframe topology"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Tab Body: Clean Horizontal Controls */}
                  <div className="pt-0.5">
                    {/* Models Tab */}
                    {activeTab === 'models' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {MODEL_ITEMS.map((item) => {
                          const Icon = item.icon;
                          const isSelected = selectedModel === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleModelSelect(item.id)}
                              className={`flex items-center gap-2 p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-600 shadow-2xs'
                                  : 'bg-stone-50/60 dark:bg-stone-800/60 border-stone-200/70 dark:border-stone-700 hover:border-stone-300'
                              }`}
                            >
                              <div className={`p-1.5 rounded-xl ${isSelected ? 'bg-orange-500 text-white' : 'bg-stone-200/60 dark:bg-stone-700 text-stone-600 dark:text-stone-300'}`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                                  {item.label}
                                </p>
                                <span className="text-[10px] text-stone-500 dark:text-stone-400">Procedural</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Exploded View Tab */}
                    {activeTab === 'explode' && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 py-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300 shrink-0">
                          <Sliders className="w-4 h-4 text-orange-600" />
                          <span>Component Separation:</span>
                          <span className="font-mono text-orange-600 dark:text-orange-400">
                            {Math.round(explodeValue * 100)}%
                          </span>
                        </div>

                        <div className="flex items-center gap-3 w-full sm:w-auto flex-1 max-w-md">
                          <span className="text-[10px] text-stone-400">Assembled</span>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={explodeValue}
                            onChange={(e) => handleExplodeChange(parseFloat(e.target.value))}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                          <span className="text-[10px] text-stone-400">Exploded</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleExplodeChange(0)}
                            className="px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-stone-800 text-[11px] font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-200 transition-colors cursor-pointer"
                          >
                            Reset
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExplodeChange(1)}
                            className="px-2.5 py-1 rounded-xl bg-orange-100 dark:bg-orange-950 text-[11px] font-semibold text-orange-800 dark:text-orange-200 hover:bg-orange-200 transition-colors cursor-pointer"
                          >
                            Full 100%
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Finishes Tab */}
                    {activeTab === 'finishes' && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {FINISH_PRESETS.map((f) => {
                          const isSelected = selectedFinish === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => handleFinishSelect(f.id)}
                              className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-600 shadow-2xs'
                                  : 'bg-stone-50/60 dark:bg-stone-800/60 border-stone-200/70 dark:border-stone-700 hover:border-stone-300'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 mb-1">
                                <span 
                                  className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0" 
                                  style={{ backgroundColor: `#${f.primaryColor.toString(16).padStart(6, '0')}` }} 
                                />
                                <span className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                                  {f.name.split(' ')[0]}
                                </span>
                              </div>
                              <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                                M: {Math.round(f.metalness * 100)}% • R: {Math.round(f.roughness * 100)}%
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Lighting Tab */}
                    {activeTab === 'lighting' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {LIGHTING_ITEMS.map((item) => {
                          const isSelected = selectedLighting === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleLightingSelect(item.id)}
                              className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-600 shadow-2xs'
                                  : 'bg-stone-50/60 dark:bg-stone-800/60 border-stone-200/70 dark:border-stone-700 hover:border-stone-300'
                              }`}
                            >
                              <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                                {item.label}
                              </p>
                              <span className="text-[10px] text-stone-500 dark:text-stone-400">
                                {item.id === 'studio' ? 'Balanced 3-Point' : item.id === 'sunset' ? 'Golden Rim' : item.id === 'cyber' ? 'Bi-Color Tint' : 'High Contrast'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Camera Tab */}
                    {activeTab === 'camera' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CAMERA_ITEMS.map((item) => {
                          const isSelected = selectedCamera === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleCameraSelect(item.id)}
                              className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-400 dark:border-orange-600 shadow-2xs'
                                  : 'bg-stone-50/60 dark:bg-stone-800/60 border-stone-200/70 dark:border-stone-700 hover:border-stone-300'
                              }`}
                            >
                              <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                                {item.label}
                              </p>
                              <span className="text-[10px] text-stone-500 dark:text-stone-400">
                                {item.id === 'perspective' ? 'Standard Isometric' : item.id === 'front' ? 'Orthogonal' : item.id === 'top' ? 'Plan View' : 'Component Focus'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
