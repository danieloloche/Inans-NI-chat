import type { MasterDirectoryPart } from './masterKnowledgeDirectory';

export const MASTER_DIRECTORY_PARTS_11_TO_17: MasterDirectoryPart[] = [
  {
    partNumber: 11,
    title: '3D Design & Digital Modelling',
    pillar: 'CREATIVITY',
    summary:
      'Polygonal, NURBS/CAD, procedural, and sculpted 3D asset creation, PBR texturing/materials, physically accurate lighting, character/product/architectural rendering, motion capture integration, and real-time GPU rendering.',
    entries: [
      {
        id: '3d-modelling',
        name: '3D Modelling',
        coreMechanics:
          'Constructing manifold three-dimensional surface and solid geometry using vertices, edges, quads, subdivision surfaces, and topological edge flow tuned for silhouettes and deformation.',
        keyArchitectures:
          'Box/poly modelling, Catmull-Clark Sub-D with support loops, hard-surface bevel/Boolean cleanup, NURBS patching, and LOD proxy pipelines.',
        tradeOffsAndPitfalls:
          'Pinching poles and N-gons on curved reflective surfaces, non-manifold edges breaking 3D printing/shading, and wasted polygon density on flat hidden faces.',
        keywords: ['3d modelling', '3d modeling', 'polygon mesh', 'subdivision surface', 'topology', 'retopology', 'blender'],
      },
      {
        id: '3d-sculpting',
        name: '3D Sculpting',
        coreMechanics:
          'Shaping high-density digital clay through dynamic subdivision, voxel remeshing, brush falloff profiles, and layered primary-secondary-tertiary anatomical or surface forms.',
        keyArchitectures:
          'Multi-resolution subdivision hierarchies, voxel/DynTopo sculpting (ZBrush/Blender), alpha-stamp pore/wear passes, and high-to-low normal/displacement baking.',
        tradeOffsAndPitfalls:
          'Chasing tiny surface micro-detail before primary silhouette proportions read cleanly, or attempting to rig raw multi-million-triangle sculpts without retopology.',
        keywords: ['3d sculpting', 'zbrush', 'voxel remesh', 'high-poly sculpt', 'normal baking', 'displacement map'],
      },
      {
        id: '3d-rendering',
        name: '3D Rendering',
        coreMechanics:
          'Evaluating the rendering equation ($L_o = L_e + \\int f_r L_i \\cos\\theta\\,d\\omega$) to project geometry, materials, and multi-bounce light transport into clean 2D imagery or AOV passes.',
        keyArchitectures:
          'Unbiased path tracing (Cycles/Arnold/Octane), bidirectional/MIS sampling, AI/adaptive denoising, ACES/AgX color management, and linear EXR multi-pass AOVs.',
        tradeOffsAndPitfalls:
          'Excessive fireflies from tiny un-clamped glossy emitters, sRGB-clipping bright highlights instead of filmic AgX/ACES, and blurry over-denoised micro-textures.',
        keywords: ['3d rendering', 'path tracing', 'ray tracing', 'cycles', 'arnold', 'octane', 'global illumination', 'acescg'],
      },
      {
        id: '3d-animation',
        name: '3D Animation',
        coreMechanics:
          'Transforming rigged 3D hierarchies, blendshapes, and cameras over time using spline-interpolated F-curves, Euler/quaternion rotations, timing, spacing, and physical weight.',
        keyArchitectures:
          'FK/IK switching rigs, Graph Editor Bezier/stepped tangents, non-linear animation (NLA) clip blending, constraints, and Alembic/USD geometry caches.',
        tradeOffsAndPitfalls:
          'Quaternion/Euler gimbal lock flips on rapid limb rotations, floaty linear spline easing lacking acceleration, and foot sliding on uneven terrain.',
        keywords: ['3d animation', 'keyframe spline', 'f-curve', 'gimbal lock', 'quaternion', 'alembic', 'maya animation'],
      },
      {
        id: '3d-character-design',
        name: '3D Character Design',
        coreMechanics:
          'Balancing iconic silhouette readability, anatomical proportions, functional costume engineering, and clean concentric deformation topology around joints and facial landmarks.',
        keyArchitectures:
          'Orthographic T/A-pose turnarounds, UDIM texture tile layouts, groomed hair cards or strand systems, subsurface-scattering skin shaders, and blendshape-ready heads.',
        tradeOffsAndPitfalls:
          'Rigid overlapping armor that clips during basic arm raises, lifeless "uncanny valley" eye shading/wetness, and muddy ungrouped costume value contrast.',
        keywords: ['3d character', 'character modeling', 'turnaround sheet', 'udim', 'grooming', 't-pose', 'a-pose'],
      },
      {
        id: '3d-logo-design',
        name: '3D Logo Design',
        coreMechanics:
          'Extruding and sculpting vector brand marks with engineered edge bevels, optical thickness, controlled specular rim highlights, and restrained perspective distortion.',
        keyArchitectures:
          'Clean SVG-to-mesh conversion, quad-remeshed front caps, anisotropic brushed metal/glass/matte PBR shaders, studio softbox HDRIs, and transparent RGBA turntable passes.',
        tradeOffsAndPitfalls:
          'Razor-sharp zero-bevel edges that never catch light realistically, extreme wide-angle lens warping distorting brand geometry, and heavy bevels choking thin counters.',
        keywords: ['3d logo', 'extruded logo', 'beveled mark', 'metallic logo', '3d emblem', '3d brand mark'],
      },
      {
        id: '3d-typography',
        name: '3D Typography',
        coreMechanics:
          'Translating letterforms into physical volume while preserving optical legibility, kerning balance in depth, extrusion thickness ratios, and crisp material separation.',
        keyArchitectures:
          'Procedural curve-to-mesh bevel profiles, inflatable/cloth-simulated soft type, refractive glass/chrome dispersion shaders, and isometric/telephoto camera framing.',
        tradeOffsAndPitfalls:
          'Self-intersecting inner bevel geometry on tight serif/script corners, dense depth shadows obscuring counters, and unkerned flat spacing collapsing under angled cameras.',
        keywords: ['3d typography', '3d lettering', '3d text', 'inflated type', 'kinetic 3d type', 'extruded font'],
      },
      {
        id: '3d-product-rendering',
        name: '3D Product Rendering',
        coreMechanics:
          'Showcasing physical merchandise with millimeter-accurate CAD proportions, tactile micro-surface realism, controlled gradient reflection cards, and believable contact shadows.',
        keyArchitectures:
          'CAD-to-mesh tessellation (STEP/IGES), studio cyclorama sweeps, negative-fill flags + softbox gradient cards, crisp UV label wraps, and exploded-view/cutaway rigs.',
        tradeOffsAndPitfalls:
          'Sterile "CG-plastic" perfection lacking subtle surface roughness breakup, stretched foil/bottle label UVs, and floating products disconnected from grounded shadows.',
        keywords: ['3d product render', 'product rendering', 'packshot', 'studio cyclorama', 'exploded view', 'cg mockup'],
      },
      {
        id: '3d-texturing',
        name: '3D Texturing',
        coreMechanics:
          'Mapping calibrated 2D/3D raster and procedural image channels onto unwrapped UV coordinates with consistent texel density, linear color spaces, and physically grounded storytelling.',
        keyArchitectures:
          'Seam-hidden UV unwrapping + UDIM tiling, metallic-roughness PBR maps (albedo, roughness, metallic, normal, AO, height), triplanar projection, and Substance layer stacks.',
        tradeOffsAndPitfalls:
          'Loading roughness/normal maps as sRGB instead of Non-Color/Linear data, baking harsh directional shadows into albedo maps, and obvious UV stretching or seam bleeding.',
        keywords: ['3d texturing', 'uv unwrapping', 'texel density', 'substance painter', 'pbr maps', 'triplanar', 'normal map'],
      },
      {
        id: '3d-lighting',
        name: '3D Lighting',
        coreMechanics:
          'Sculpting form, depth, mood, and focal hierarchy via physically scaled inverse-square luminance, key-to-fill contrast ratios, color-temperature contrast, and atmospheric scattering.',
        keyArchitectures:
          'Three-point and Rembrandt/chiaroscuro rigs, high-dynamic-range IBL/HDRI skies, area/gobo/IES photometric profiles, light linking, and subtle volumetric haze.',
        tradeOffsAndPitfalls:
          'Flat over-lit scenes where equal fill destroys three-dimensional modeling, mismatched HDRI sun direction versus key light shadows, and uncalibrated exposure values.',
        keywords: ['3d lighting', 'hdri lighting', 'ies profile', 'three-point lighting', 'volumetric fog', 'rim light', 'ibl'],
      },
      {
        id: '3d-materials',
        name: '3D Materials',
        coreMechanics:
          'Modeling microfacet light-surface interaction using energy-conserving BRDF/BSDF equations, Fresnel reflectance curves, calibrated IOR, subsurface scattering, and transmission.',
        keyArchitectures:
          'OpenPBR / Principled BSDF, GGX microfacet specular lobes, dielectric vs conductor reflectance tables, clearcoat/sheen/anisotropy layers, and MaterialX portability.',
        tradeOffsAndPitfalls:
          'Pure `#FFFFFF` albedo (albedo > 0.85) violating energy conservation and washing out bounces, partial metallic values (`0.5`) on bare dielectrics, and inverted roughness/gloss maps.',
        keywords: ['3d materials', 'pbr shader', 'brdf', 'bsdf', 'subsurface scattering', 'fresnel', 'materialx', 'ior'],
      },
      {
        id: '3d-environment-design',
        name: '3D Environment Design',
        coreMechanics:
          'Composing cohesive believable worlds through modular kitbashing, foreground-midground-background depth layering, aerial perspective, terrain erosion, and environmental storytelling.',
        keyArchitectures:
          'Grid-snapped modular kits, trim sheets & vertex-blended terrain shaders, GPU foliage instancing/scattering, heightfield erosion, and world-partition streaming.',
        tradeOffsAndPitfalls:
          'Repetitive tiling patterns without macro-variation masks, uniform synthetic scale lacking human-reference props, and frame-rate collapse from un-instanced foliage overdraw.',
        keywords: ['3d environment', 'level art', 'modular kit', 'trim sheet', 'terrain generation', 'world building'],
      },
      {
        id: '3d-architecture',
        name: '3D Architecture',
        coreMechanics:
          'Translating real-world architectural plans, structural grids, elevation sections, and solar angles into scale-accurate spatial visualization models.',
        keyArchitectures:
          'BIM/CAD import pipelines (IFC/Revit/Rhino/SketchUp), true-north physical sun-sky systems, two-point architectural tilt-shift verticals, and section-cutaway diagrams.',
        tradeOffsAndPitfalls:
          'Un-leveled converging vertical lines making buildings look tipped, missing structural reveal gaps/flashing/mullions, and impossible non-standard door/stair dimensions.',
        keywords: ['3d architecture', 'archviz', 'bim model', 'revit', 'tilt-shift', 'architectural rendering', 'rhino 3d'],
      },
      {
        id: '3d-interior-design',
        name: '3D Interior Design',
        coreMechanics:
          'Orchestrating natural daylight portals, layered artificial fixture temperatures, ergonomic furniture clearance, and richly varied soft/hard material finishes inside enclosed rooms.',
        keyArchitectures:
          'Window light portals, layered ambient/task/accent IES fixtures (2700K–4000K), high-res fabric sheen/weave shaders, eye-level ~1.4m framing, and subtle lived-in styling.',
        tradeOffsAndPitfalls:
          'Extreme ultra-wide lenses (`<18mm`) exaggerating room size distortively, blown-out pure-white window plates without exterior depth, and cramped unwalkable circulation.',
        keywords: ['3d interior', 'interior rendering', 'interior visualization', 'room render', 'light portal', 'furniture staging'],
      },
      {
        id: '3d-exterior-design',
        name: '3D Exterior Design',
        coreMechanics:
          'Framing facades and outdoor spaces against convincing landscape grading, botanical diversity, sky mood, water reflections, and contextual neighborhood cues.',
        keyArchitectures:
          'Golden-hour/blue-hour dusk exterior rigs (warm interior glow vs cool sky), varied multi-species botanical scattering, wet-pavement roughness variation, and matte-painted horizons.',
        tradeOffsAndPitfalls:
          'Harsh flat midday noon lighting removing facade relief, empty flat green grass planes instead of layered turf/curbs, and dead opaque dark glass lacking interior parallax.',
        keywords: ['3d exterior', 'facade rendering', 'exterior archviz', 'dusk render', 'landscape visualization', 'golden hour'],
      },
      {
        id: 'cad-modelling',
        name: 'CAD Modelling',
        coreMechanics:
          'Defining exact mathematically watertight B-Rep solids driven by parametric sketches, geometric constraints, dimensional tolerances, and design-for-manufacturing rules.',
        keyArchitectures:
          'Feature-history parametric trees (SolidWorks/Fusion/FreeCAD/Onshape), GD&T tolerance stacks, assembly mates/BOMs, and neutral exchange formats (STEP, IGES, Parasolid, STL/3MF).',
        tradeOffsAndPitfalls:
          'Under-constrained floating sketches causing cascading rebuild explosions, missing mold draft angles or fillet radii, and ignoring 3D-print/CNC clearance tolerances.',
        keywords: ['cad modelling', 'cad modeling', 'solidworks', 'fusion 360', 'freecad', 'onshape', 'parametric cad', 'step file', 'b-rep'],
      },
      {
        id: 'digital-sculpting',
        name: 'Digital Sculpting',
        coreMechanics:
          'Expressing organic gesture, anatomical rhythm, cloth tension folds, and stylized or hyper-real surface character directly in spatial sculpting tools with pressure-sensitive control.',
        keyArchitectures:
          'Blockout primitive sculpting -> silhouette check -> boolean/remesh union -> polypaint/vertex color concepts -> stylized crease/planar sculpting or realistic skin pores.',
        tradeOffsAndPitfalls:
          'Symmetry-locked robotic stiffness without subtle asymmetric breakups, lumpy "melted wax" transitions lacking crisp planar anchors, and unreadable figure gesture.',
        keywords: ['digital sculpting', 'organic sculpt', 'anatomy sculpt', 'cloth folds', 'clay brush', 'creature sculpt'],
      },
      {
        id: 'procedural-modelling',
        name: 'Procedural Modelling',
        coreMechanics:
          'Generating complex adaptable geometry via deterministic node graphs, attribute manipulation, L-systems, signed distance fields, and rule-based parametric variations.',
        keyArchitectures:
          'Houdini SOPs/VEX, Blender Geometry Nodes, wave-function collapse, Voronoi fracture, Poisson-disk scattering, and OpenVDB volumetric conversions.',
        tradeOffsAndPitfalls:
          'Over-engineering a fragile procedural graph for a one-off hero asset faster to model manually, and unreadable tangled node spaghetti lacking exposed user parameters.',
        keywords: ['procedural modelling', 'procedural modeling', 'geometry nodes', 'houdini', 'parametric geometry', 'l-system', 'sdf'],
      },
      {
        id: 'motion-capture',
        name: 'Motion Capture',
        coreMechanics:
          'Recording real-world 3D marker or inertial joint trajectories over time, solving raw sensor streams onto canonical skeletal rigs, and cleaning noise while preserving human nuance.',
        keyArchitectures:
          'Optical passive/active systems (Vicon/OptiTrack), IMU suits, markerless monocular/multi-view vision capture, IK retargeting rigs, and FBX/BVH/USD skeletal transfer.',
        tradeOffsAndPitfalls:
          'Optical marker occlusion causing sudden joint pops, uncompensated limb-length ratios during retargeting producing skating feet, and over-smoothing killing crisp impacts.',
        keywords: ['motion capture', 'mocap', 'optical tracking', 'imu suit', 'bvh', 'fbx retargeting', 'skeleton solve'],
      },
      {
        id: 'real-time-rendering',
        name: 'Real-Time Rendering',
        coreMechanics:
          'Delivering visually compelling frames within tight millisecond GPU budgets (16.6ms at 60fps, 8.3ms at 120fps) via rasterization pipelines, culling, batching, and approximated GI.',
        keyArchitectures:
          'WebGL/WebGPU/Three.js, Unreal/Unity PBR deferred/forward+ pipelines, shadow cascades (CSM), frustum/occlusion culling, glTF 2.0 + Draco/KTX2 compression, and draw-call instancing.',
        tradeOffsAndPitfalls:
          'Excessive unbatched draw calls stalling the CPU, bloated uncompressed 4K PNG textures blowing mobile VRAM, and transparent overdraw crashing fill rate.',
        keywords: ['real-time rendering', 'realtime 3d', 'three.js', 'webgl', 'webgpu', 'gltf', 'unreal engine', 'draw calls', 'shader'],
      },
    ],
  },
  {
    partNumber: 12,
    title: 'Video Production & Cinematography',
    pillar: 'CREATIVITY',
    summary:
      'Generative video workflows (text/image/video-to-video), AI editing/restoration/upscaling, cinematography, narrative/documentary/commercial production, storyboarding, virtual production, VFX, grading, tracking, and codec compression.',
    entries: [
      {
        id: 'text-to-video',
        name: 'Text-to-Video',
        coreMechanics:
          'Synthesizing temporally coherent motion sequences from structured language conditioning specifying subject, action trajectory, camera movement, lens, lighting, and pacing.',
        keyArchitectures:
          'Spatiotemporal latent diffusion transformers (DiT), 3D causal video VAEs, synchronized native audio-video conditioning, and multi-shot prompt continuity sheets.',
        tradeOffsAndPitfalls:
          'Overstuffing one short clip with five conflicting plot beats, temporal identity morphing across rapid occlusions, and physics/text drift on fine hands or signage.',
        keywords: ['text-to-video', 'text to video', 'ai video generation', 'video prompt', 'veo', 'video diffusion'],
      },
      {
        id: 'image-to-video',
        name: 'Image-to-Video',
        coreMechanics:
          'Animating a locked reference start frame (and optional end frame) into smooth motion while preserving the anchor image’s exact composition, identity, palette, and lighting.',
        keyArchitectures:
          'First/last-frame conditioned video diffusion, optical-flow/camera-trajectory guidance, motion-bucket amplitude control, and consistent hero-frame art direction.',
        tradeOffsAndPitfalls:
          'Demanding extreme 180° camera orbits without unseen-side reference (causing hallucinated geometry), or starting from a cluttered low-res frame with artifacts.',
        keywords: ['image-to-video', 'image to video', 'animate still image', 'keyframe to video', 'first last frame'],
      },
      {
        id: 'video-to-video',
        name: 'Video-to-Video',
        coreMechanics:
          'Transforming an existing video clip’s visual style, environment, lighting, or subject appearance while anchoring structural timing, pose, depth, and motion vectors.',
        keyArchitectures:
          'Depth/pose/canny-conditioned diffusion transfer, optical-flow warping consistency, denoising-strength blending, and masked rotoscoped region restyling.',
        tradeOffsAndPitfalls:
          'High-frequency frame-to-frame temporal flickering when denoising strength is too aggressive, and smearing motion-blurred fast foreground limbs.',
        keywords: ['video-to-video', 'video to video', 'video style transfer', 'vid2vid', 'restyle video', 'temporal consistency'],
      },
      {
        id: 'ai-video-editing',
        name: 'AI Video Editing',
        coreMechanics:
          'Accelerating assembly cuts, transcript-driven edits, silence/filler removal, smart reframing, scene-cut detection, captioning, and rough-to-fine narrative pacing.',
        keyArchitectures:
          'Word-level timestamped ASR + NLE timeline sync, active-speaker 16:9-to-9:16 saliency reframing, semantic B-roll matching, and EDL/XML/OTIO interchange.',
        tradeOffsAndPitfalls:
          'Chopping natural emotional breathing room until dialogue feels breathless and robotic, and publishing unproofread auto-captions with mangled names/terms.',
        keywords: ['ai video editing', 'auto edit', 'transcript editing', 'auto captions', 'smart reframe', 'jump cut'],
      },
      {
        id: 'video-restoration',
        name: 'Video Restoration',
        coreMechanics:
          'Recovering degraded archival, VHS, or film footage by removing deinterlacing combs, dust/scratches, gate weave flicker, compression blocks, and color fading safely.',
        keyArchitectures:
          'Motion-compensated temporal denoising, inverse telecine (IVTC) / deinterlacing (QTGMC), optical-flow stabilization, frame-drop interpolation, and subtle film-grain rebuild.',
        tradeOffsAndPitfalls:
          'Destructive plastic over-smoothing ("wax museum faces"), blending interlaced fields instead of recovering progressive cadence, and ghosting halos on rapid motion.',
        keywords: ['video restoration', 'vhs restoration', 'deinterlace', 'film restoration', 'deflicker', 'scratch removal'],
      },
      {
        id: 'video-upscaling',
        name: 'Video Upscaling',
        coreMechanics:
          'Increasing spatial resolution across consecutive frames by aggregating sub-pixel temporal detail across neighbors rather than hallucinating each frame independently.',
        keyArchitectures:
          'Multi-frame temporal super-resolution, Lanczos/spline deterministic resizing (for clean graphics), edge-aware de-ringing/de-halo, and calibrated high-bitrate re-encoding.',
        tradeOffsAndPitfalls:
          'Upscaling heavily compressed low-bitrate video amplifies macroblocking and shimmering textures; AI hallucinated fine patterns boiling across moving fabrics or faces.',
        keywords: ['video upscaling', 'video super resolution', 'upscale to 4k', 'temporal upscaling', 'enhance video'],
      },
      {
        id: 'cinematography',
        name: 'Cinematography',
        coreMechanics:
          'Translating story subtext into visual emotion via focal-length psychology, depth of field, motivated lighting contrast, blocking geometry, shutter angle, and camera movement.',
        keyArchitectures:
          '180-degree shutter rule (`1/48s` at 24fps), 180-degree spatial axis rule, shot-size progression (EWS -> WS -> MS -> CU -> ECU), log capture, and LUT show monitoring.',
        tradeOffsAndPitfalls:
          'Unmotivated sweeping gimbal moves distracting from dialogue emotion, crossing the 180-degree eyeline axis unexpectedly, and shooting shallow `f/1.2` out of critical focus.',
        keywords: ['cinematography', 'director of photography', 'focal length', 'depth of field', 'shutter angle', 'camera movement', 'bokeh'],
      },
      {
        id: 'documentary-production',
        name: 'Documentary Production',
        coreMechanics:
          'Constructing truthful, compelling non-fiction narratives from observational verité footage, candid interviews, archival evidence, natural soundscapes, and ethical framing.',
        keyArchitectures:
          'Paper edits from synced transcripts, A-roll/B-roll/nat-sound layering, L-cuts and J-cuts, dual-system redundant audio recording, and fact-checked clearance logs.',
        tradeOffsAndPitfalls:
          'Manipulative out-of-context frankenbiting undermining integrity, over-relying on flat talking heads without visual evidence, and missing signed releases or clean room tone.',
        keywords: ['documentary production', 'documentary film', 'paper edit', 'verite', 'b-roll', 'interview lighting', 'non-fiction film'],
      },
      {
        id: 'film-production',
        name: 'Film Production',
        coreMechanics:
          'Orchestrating narrative filmmaking from development and screenplay through pre-production breakdown, principal photography, post-production finishing, and distribution mastering.',
        keyArchitectures:
          'Three-act/scene-beat breakdowns, stripboard shooting schedules grouped by location/lighting, call sheets, DIT checksum media offload (3-2-1), and DCP/master delivery.',
        tradeOffsAndPitfalls:
          'Under-scheduling company moves and lighting resets, skipping on-set checksum verification causing catastrophic card loss, and "fix it in post" negligence on sound/continuity.',
        keywords: ['film production', 'filmmaking', 'pre-production', 'shot list', 'call sheet', 'screenplay', 'post-production'],
      },
      {
        id: 'music-video-production',
        name: 'Music Video Production',
        coreMechanics:
          'Synchronizing visual storytelling, choreography, set design, lighting cues, and editing rhythm tightly to musical tempo, phrasing, dynamic drops, and artist identity.',
        keyArchitectures:
          'Timecoded playback tracks, double-speed/half-speed frame-rate playback for slow-mo lip sync, beat-mapped treatment decks, and color/set arcs matching verse-chorus-bridge.',
        tradeOffsAndPitfalls:
          'Editing strictly on every single snare hit until it feels mechanical, drifting playback sync on set, and disjointed flashy effects divorced from the song’s emotional tone.',
        keywords: ['music video', 'music video treatment', 'beat-synced edit', 'performance shoot', 'choreography camera'],
      },
      {
        id: 'advertisement-production',
        name: 'Advertisement Production',
        coreMechanics:
          'Compressing brand promise, viewer tension, clear product demonstration, emotional payoff, and unmistakable call-to-action into disciplined 6s, 15s, 30s, or 60s spots.',
        keyArchitectures:
          'Thumb-stop 0–3s visual hook, problem -> hero reveal -> proof -> CTA packshot, modular cutdown master shooting (16:9 / 9:16 / 1:1 safe zones), and script-to-frame timing tables.',
        tradeOffsAndPitfalls:
          'Burying the brand and value proposition until second 28 of a skippable ad, cramming five messages into 15 seconds, and ignoring silent-autoplay caption readability.',
        keywords: ['advertisement production', 'commercial video', 'video ad', 'tv spot', 'product commercial', 'promo video'],
      },
      {
        id: 'storyboarding',
        name: 'Storyboarding',
        coreMechanics:
          'Pre-visualizing a sequence shot-by-shot as sequential frames showing framing, staging, eyelines, subject/camera arrows, dialogue cues, and rough duration before shooting.',
        keyArchitectures:
          'Numbered shot panels + aspect-ratio matte, action/camera directional arrows, timed animatics with scratch voiceover/temp music, and linked shot-list metadata.',
        tradeOffsAndPitfalls:
          'Over-polishing one illustration while leaving spatial continuity broken, omitting transition pacing/timing durations, and forgetting reverse-angle coverage for editing.',
        keywords: ['storyboarding', 'storyboard', 'animatic', 'shot panel', 'pre-visualization', 'previs', 'blocking diagram'],
      },
      {
        id: 'scene-composition',
        name: 'Scene Composition',
        coreMechanics:
          'Arranging visual mass, leading lines, headroom, look room, negative space, symmetry, and foreground framing layers to steer the viewer’s eye instantaneously across cuts.',
        keyArchitectures:
          'Rule of thirds, golden-ratio spirals, centered symmetry, triangular staging depth, eye-trace continuity across cuts, and clean figure-ground tonal separation.',
        tradeOffsAndPitfalls:
          'Tangent distractions (poles/trees growing behind a speaker’s head), short-siding actors without deliberate psychological tension, and busy bright backgrounds stealing focus.',
        keywords: ['scene composition', 'framing', 'leading lines', 'rule of thirds', 'eye trace', 'headroom', 'blocking'],
      },
      {
        id: 'camera-simulation',
        name: 'Camera Simulation',
        coreMechanics:
          'Reproducing authentic optical and physical camera behavior in CG/AI pipelines: sensor size crop factor, focal length FOV, circle of confusion, breathing, distortion, and handheld inertia.',
        keyArchitectures:
          'Thin-lens aperture/f-stop depth formulas, full-frame/Super35/anamorphic squeeze emulation, calibrated lens-distortion grids, subtle chromatic aberration, and motion-blur shutters.',
        tradeOffsAndPitfalls:
          'Slapping heavy fake lens flares, excessive vignette, and frantic Perlin-noise camera shake onto every shot instead of disciplined motivated camera physics.',
        keywords: ['camera simulation', 'virtual camera', 'lens distortion', 'anamorphic', 'sensor size', 'field of view', 'camera shake'],
      },
      {
        id: 'virtual-production',
        name: 'Virtual Production',
        coreMechanics:
          'Merging real-time 3D rendered environments with live-action cameras on set via camera-frustum tracking, LED volumes (ICVFX), or synchronized green-screen pre-visualization.',
        keyArchitectures:
          'Genlock/timecode sync, inner-frustum camera tracking (Mo-Sys/Stype), Unreal nDisplay LED wall arrays, OpenColorIO (OCIO) calibration, and real-time in-camera parallax.',
        tradeOffsAndPitfalls:
          'Moiré interference patterns when the LED pitch is too sharp in focus, tracking latency breaking parallax on whip pans, and mismatched LED spectral peaks on skin tones.',
        keywords: ['virtual production', 'icvfx', 'led volume', 'camera tracking', 'ndisplay', 'in-camera vfx'],
      },
      {
        id: 'visual-effects',
        name: 'Visual Effects',
        coreMechanics:
          'Integrating seamless synthetic elements, environments, clean plates, and simulations into live-action footage while matching black levels, grain, lens blur, and light wrap.',
        keyArchitectures:
          'Node-based linear compositing (Nuke/Fusion/After Effects), chroma keying + spill suppression, rotoscoping, 3D matte painting/projections, set extensions, and CG match-moving.',
        tradeOffsAndPitfalls:
          'Crushed or lifted mismatched black levels ("floaty CG"), razor-sharp CG edges lacking defocus/motion blur, and ignoring matching sensor noise/grain over inserted plates.',
        keywords: ['visual effects', 'vfx', 'compositing', 'chroma key', 'green screen', 'rotoscoping', 'matte painting', 'clean plate'],
      },
      {
        id: 'motion-graphics',
        name: 'Motion Graphics',
        coreMechanics:
          'Communicating information and brand identity inside video through animated graphic design—lower thirds, title sequences, callouts, maps, charts, and transitions.',
        keyArchitectures:
          'Vector shape-layer rigs, MOGRT/essential-graphics templates, audio-reactive timing, speed-graph easing curves, matte reveals, and broadcast title-safe margins.',
        tradeOffsAndPitfalls:
          'Leaving text on screen too briefly to read twice comfortably, cluttered simultaneous animations competing for attention, and jarring mismatched transition styles.',
        keywords: ['motion graphics', 'mograph', 'lower thirds', 'title sequence', 'broadcast graphics', 'after effects'],
      },
      {
        id: 'video-colour-grading',
        name: 'Video Colour Grading',
        coreMechanics:
          'Shaping tonal contrast, exposure balance, shot-to-shot continuity, and stylized color harmony across log/RAW cinema footage within scene-referred color-managed pipelines.',
        keyArchitectures:
          'DaVinci Resolve Wide Gamut / ACES pipelines, primary balance -> secondary qualifiers/power windows -> creative look -> output transform, waveform/vectorscope/parade scopes.',
        tradeOffsAndPitfalls:
          'Grading solely by eye on an uncalibrated screen instead of reading scopes/skin-tone line, slapping destructive creative LUTs onto un-normalized log clips, and pushing 8-bit footage into banding.',
        keywords: ['video colour grading', 'video color grading', 'color grading', 'davinci resolve', 'vectorscope', 'lut', 'log footage'],
      },
      {
        id: 'motion-tracking',
        name: 'Motion Tracking',
        coreMechanics:
          'Estimating 2D point displacement, 2D planar perspective homography, or full 3D camera solve trajectories across video frames so graphics and CG stay locked to real surfaces.',
        keyArchitectures:
          'Point trackers, planar tracking (Mocha), Structure-from-Motion 3D camera match-moving, object/mesh surface tracking, and lens-distortion undistort/redistort workflows.',
        tradeOffsAndPitfalls:
          'Tracking specular reflections or repetitive blank walls lacking contrast parallax, failing to solve lens distortion before 3D tracking, and ignoring high-pixel reprojection drift.',
        keywords: ['motion tracking', 'match moving', 'planar tracking', '3d camera track', 'screen replacement', 'mocha tracking'],
      },
      {
        id: 'video-compression',
        name: 'Video Compression',
        coreMechanics:
          'Reducing raw video data rates by exploiting spatial intra-frame redundancy, temporal inter-frame motion estimation (I/P/B frames), chroma subsampling, and psychovisual masking.',
        keyArchitectures:
          'Delivery codecs (H.264/AVC, H.265/HEVC, AV1, VP9), mezzanine edit codecs (ProRes, DNxHR), CRF vs 2-pass VBR rate control, GOP alignment, and HLS/DASH adaptive streaming ladders.',
        tradeOffsAndPitfalls:
          'Repeated lossy generation re-encoding destroying fidelity, tiny GOP/bitrate starving dark gradients into ugly banding, and mismatched color matrix tags (Rec.709/1-1-1) causing gamma shifts.',
        keywords: ['video compression', 'video codec', 'ffmpeg', 'h.264', 'hevc', 'av1', 'prores', 'bitrate', 'crf encoding'],
      },
    ],
  },
  {
    partNumber: 13,
    title: 'Animation & Motion Design',
    pillar: 'CREATIVITY',
    summary:
      '2D and 3D animation craft, expressive character/facial performance, lip synchronisation, cartoon/anime styles, logo/text/explainer/particle animation, motion design principles, skeletal rigging, motion capture cleanup, and VFX animation.',
    entries: [
      {
        id: '2d-animation',
        name: '2D Animation',
        coreMechanics:
          'Creating the illusion of life on flat planes through the 12 classic principles—squash and stretch, anticipation, staging, arcs, spacing, follow-through, and appeal.',
        keyArchitectures:
          'Frame-by-frame traditional/digital cel (on 1s, 2s, or 3s), vector cutout/bone rigs (Spine/Rive/Toon Boom), onion-skinning, smear frames, and parallax multiplane cameras.',
        tradeOffsAndPitfalls:
          'Volume loss when squashing/stretching without conserving area, "twinned" symmetric silhouettes, and overly even spacing making every motion look mechanical.',
        keywords: ['2d animation', 'frame by frame', 'cel animation', 'onion skin', '12 principles', 'smear frame', 'toon boom'],
      },
      {
        id: '3d-animation-motion',
        name: '3D Animation',
        coreMechanics:
          'Executing expressive dimensional performance from stepped pose-to-pose blocking through spline polishing, balancing clean 3D arcs, silhouette checks from camera, and micro-overlap.',
        keyArchitectures:
          'Reference-video breakdown -> stepped blocking -> blocking-plus -> spline pass -> polish/texture pass; motion trails, animation layers, and space-switching constraints.',
        tradeOffsAndPitfalls:
          'Splining too early before golden poses and timing read cleanly in stepped mode, dead frozen "moving holds", and neglecting secondary inertia on cloth/hair/props.',
        keywords: ['3d character animation', 'blocking pass', 'spline polish', 'pose to pose', 'straight ahead', 'motion trail'],
      },
      {
        id: 'character-animation',
        name: 'Character Animation',
        coreMechanics:
          'Revealing inner thought, emotion, intent, and physical mass through body mechanics, center-of-gravity shifts, line of action, weight transfer, and subtext-driven acting beats.',
        keyArchitectures:
          'Walk/run/idle cycle arcs (contact-down-passing-up), contrapposto staging, leading-with-the-eyes beats, offset overlapping limb phases, and thumbnail acting sheets.',
        tradeOffsAndPitfalls:
          'Over-acting/mugging every single spoken word ("textbook pantomime"), floating hips lacking downward impact weight, and simultaneous stop-start limbs.',
        keywords: ['character animation', 'walk cycle', 'body mechanics', 'line of action', 'weight shift', 'acting beat', 'anticipation'],
      },
      {
        id: 'facial-animation',
        name: 'Facial Animation',
        coreMechanics:
          'Conveying subtle authentic emotion via coordinated FACS muscle action units, eye saccades, asymmetrical expressions, brow-cheek coupling, and blink-motivated head turns.',
        keyArchitectures:
          'FACS-based blendshapes/morph targets, corrective combo shapes, joint-driven eyelid/lip ribbons, ARKit 52-shape live performance retargeting, and eye-dart pacing.',
        tradeOffsAndPitfalls:
          'Dead unblinking stares or perfectly metronomic blinks, mouth-only "puppet smiles" that skip cheek squint (Duchenne smile), and uncanny symmetric facial pulls.',
        keywords: ['facial animation', 'blendshapes', 'facs', 'morph targets', 'eye saccades', 'expression rig', 'arkit'],
      },
      {
        id: 'lip-synchronisation',
        name: 'Lip Synchronisation',
        coreMechanics:
          'Matching jaw opening, lip closures, and tongue shapes to phonetic syllables and emotional emphasis rather than literal spelling, anticipating audio slightly by 1–2 frames.',
        keyArchitectures:
          'Preston Blair / phoneme-to-viseme charts (M/B/P bilabial closures, F/V tuck, O/OO round, A/E wide), forced-alignment audio scrubbing, and jaw-accent syllable grouping.',
        tradeOffsAndPitfalls:
          'Hitting every single fast letter ("chattering typewriter mouth"), skipping hard M/B/P lip-seal frames (visually feels out of sync immediately), and lagging behind audio.',
        keywords: ['lip synchronisation', 'lip synchronization', 'lip sync', 'viseme', 'phoneme', 'dialogue animation', 'mouth shapes'],
      },
      {
        id: 'cartoon-animation',
        name: 'Cartoon Animation',
        coreMechanics:
          'Pushing physics beyond realism through snappy timing, bold exaggeration, elastic squash-and-stretch, graphic multiples/smears, and unmistakable comedic silhouettes.',
        keyArchitectures:
          'Snappy ease-out + crisp settle overshoot, stretchable limb rigs, stylized rubber-hose or limited UPA/TV vector pipelines, impact frames, and zip-pan blurs.',
        tradeOffsAndPitfalls:
          'Combining sluggish realistic timing with goofy exaggerated designs (feels rubbery and soft), or breaking visual clarity during chaotic fast action smears.',
        keywords: ['cartoon animation', 'rubber hose', 'squash and stretch', 'snappy timing', 'comedy animation', 'limited animation'],
      },
      {
        id: 'anime-animation',
        name: 'Anime Animation',
        coreMechanics:
          'Maximizing dramatic impact via intentional limited animation cadence (held frames paired with explosive *sakuga* on 1s/2s), dynamic foreshortening, impact frames, and expressive framing.',
        keyArchitectures:
          'Genga (key) / douga (in-between) exposure sheets (x-sheets), cel-shaded stepped NPR lighting + crisp ink lines, Yutapon debris cubes, speed lines, and bloom/halation compositing.',
        tradeOffsAndPitfalls:
          'Blindly AI-interpolating anime from 2s (12fps) to 60fps (destroys intentional snappy artistic timing and melts smears), and muddy smooth 3D gradients breaking cel appeal.',
        keywords: ['anime animation', 'sakuga', 'genga', 'cel shading', 'impact frame', 'limited animation', 'x-sheet'],
      },
      {
        id: 'logo-animation',
        name: 'Logo Animation',
        coreMechanics:
          'Distilling a brand’s personality into a crisp 1.5–4 second motion signature using disciplined reveals, geometric morphing, balanced pacing, and an iconic resolved final lockup.',
        keyArchitectures:
          'SVG stroke trim-path reveals, shape-morph interpolation, staggered wordmark/tagline settles, custom cubic-bezier easing, and optional Lottie/Rive/CSS lightweight exports.',
        tradeOffsAndPitfalls:
          'Dragging a 12-second sluggish intro past viewer patience, chaotic bouncy physics mismatched to a serious luxury/finance brand, and ending on an unbalanced resting frame.',
        keywords: ['logo animation', 'animated logo', 'motion logo', 'brand sting', 'lottie logo', 'svg reveal'],
      },
      {
        id: 'text-animation',
        name: 'Text Animation',
        coreMechanics:
          'Bringing typography to life with kinetic hierarchy, masked line/word/character reveals, rhythm synced to voice or beat, and effortless legibility throughout motion.',
        keyArchitectures:
          'Overflow-masked baseline slide-ups, per-character/word stagger offsets (20–50ms), variable-font axis interpolation, kinetic typography lockups, and CSS/GSAP/AE animators.',
        tradeOffsAndPitfalls:
          'Distracting letter-by-letter spinning/fading that hurts reading speed, inconsistent stagger directions, and ignoring `prefers-reduced-motion` accessibility preferences.',
        keywords: ['text animation', 'kinetic typography', 'animated text', 'type reveal', 'stagger animation', 'variable font motion'],
      },
      {
        id: 'explainer-animation',
        name: 'Explainer Animation',
        coreMechanics:
          'Simplifying complex products, ideas, or processes into intuitive 60–120 second narrative arcs pairing tight voiceover scripts (~140 wpm) with seamless visual metaphors and transitions.',
        keyArchitectures:
          'Hook -> Pain -> Solution -> How It Works -> CTA script; match-cut morph transitions keeping the viewer’s eye continuous; crisp vector/UI/isometric design language.',
        tradeOffsAndPitfalls:
          'Showing literal boring bullet lists matching the narrator word-for-word instead of visual metaphors, overcrowded screens, and frantic unpaused narration.',
        keywords: ['explainer animation', 'explainer video', 'saas explainer', 'educational animation', 'match cut', 'whiteboard animation'],
      },
      {
        id: 'particle-animation',
        name: 'Particle Animation',
        coreMechanics:
          'Simulating thousands of lightweight autonomous elements governed by emitter rules, velocity/force fields (gravity, curl noise, turbulence, attractors), lifetime curves, and alpha blending.',
        keyArchitectures:
          'CPU/GPU particle systems (Canvas 2D, Three.js Points/GPGPU, Houdini POPs, Niagara), sprite sheets/flipbooks, additive glow blending, and object-pooled fixed-timestep loops.',
        tradeOffsAndPitfalls:
          'Per-frame garbage collection spikes allocating fresh particle objects, uniform predictable emission lacking randomized lifetime/scale/velocity, and blinding additive white-out.',
        keywords: ['particle animation', 'particle system', 'particle emitter', 'curl noise', 'sparks', 'confetti', 'canvas particles'],
      },
      {
        id: 'motion-design',
        name: 'Motion Design',
        coreMechanics:
          'Engineering purposeful temporal choreography across interfaces, media, and brands—defining motion tokens (duration, easing curves, springs), spatial continuity, and feedback clarity.',
        keyArchitectures:
          'Physics-based springs (stiffness/damping/mass), asymmetric cubic-bezier ease-out/ease-in, shared-element FLIP transitions, Lottie/Rive state machines, and GSAP/Motion timelines.',
        tradeOffsAndPitfalls:
          'Animating layout-thrashing CSS properties (`width`/`top`) instead of GPU-composited `transform`/`opacity`, sluggish 800ms micro-interactions, and gratuitous decorative bounce.',
        keywords: ['motion design', 'easing curve', 'spring physics', 'cubic-bezier', 'lottie', 'rive', 'choreography', 'flip transition'],
      },
      {
        id: 'rigging',
        name: 'Rigging',
        coreMechanics:
          'Building intuitive, fast, animator-friendly skeletal and deformer control systems (joints, IK/FK solvers, skin weights, constraints, and driven helpers) that deform meshes cleanly.',
        keyArchitectures:
          'Hierarchical bone chains, dual-quaternion/linear-blend skinning with smooth weight painting, pole vectors, corrective PSD blendshapes, twist joints, and zeroed animator controls.',
        tradeOffsAndPitfalls:
          'Cyclic dependency graphs slowing playback/causing jitter, candy-wrapper wrist collapse without forearm twist bones, and exposing messy raw deform joints to animators.',
        keywords: ['rigging', 'character rig', 'weight painting', 'inverse kinematics', 'forward kinematics', 'skinning', 'skeleton rig'],
      },
      {
        id: 'motion-capture-animation',
        name: 'Motion Capture',
        coreMechanics:
          'Directing, editing, blending, and art-directing captured human performance into expressive final animation—layering keyframed exaggeration, finger acting, and exact prop contact.',
        keyArchitectures:
          'Additive animation override layers, IK foot/hand contact pinning, stride-warped clip blending/state machines, keyframe reduction, and stylized pose-pushing passes.',
        tradeOffsAndPitfalls:
          'Shipping raw unedited mocap onto stylized/cartoon proportions (looks stiff and oddly damped), floating hands near props, and snapping seams between blended clips.',
        keywords: ['mocap cleanup', 'mocap editing', 'animation layer', 'foot pinning', 'motion blending', 'performance capture'],
      },
      {
        id: 'visual-effects-animation',
        name: 'Visual Effects Animation',
        coreMechanics:
          'Animating dynamic natural and fantastical phenomena—fire, smoke, water splashes, lightning, explosions, cloth, hair, and magic—grounded in timing, energy decay, and silhouettes.',
        keyArchitectures:
          '2D hand-drawn FX arcs (anticipation -> flash -> dissipation), Eulerian/FLIP fluid and pyro solvers, rigid/soft-body RBD fracture, and stylised ribbon/trail shaders.',
        tradeOffsAndPitfalls:
          'Uniformly fading elements out instead of eroding/breaking apart organically, misjudging scale (huge explosions move slower with denser curls than tiny sparks), and clipping simulation boxes.',
        keywords: ['visual effects animation', 'vfx animation', 'fx animation', 'fire animation', 'fluid simulation', 'magic fx', 'explosion fx'],
      },
    ],
  },
  {
    partNumber: 14,
    title: 'Music & Audio Engineering',
    pillar: 'CREATIVITY',
    summary:
      'AI music generation, songwriting & lyric craft, beat/instrumental production, vocal synthesis/cloning/TTS/ASR, restoration, noise reduction, stem separation, mixing, mastering, sound design/SFX, podcast production, and music transcription.',
    entries: [
      {
        id: 'ai-music-generation',
        name: 'AI Music Generation',
        coreMechanics:
          'Conditioning neural audio/symbolic models on genre, tempo (BPM), key, instrumentation, mood, vocal timbre, and section tags to generate coherent musical arrangements.',
        keyArchitectures:
          'Latent audio diffusion/flow models, autoregressive neural audio codec Transformers, symbolic MIDI generators, and stem-conditioned continuation/inpainting.',
        tradeOffsAndPitfalls:
          'Muddy washed-out cymbal/vocal artifacts from low-bitrate codecs, drifting arrangement energy without structural tags (`[Verse]`/`[Chorus]`/`[Bridge]`), and rights/attribution neglect.',
        keywords: ['ai music', 'music generation', 'generate song', 'lyria', 'symbolic midi', 'neural audio'],
      },
      {
        id: 'songwriting',
        name: 'Songwriting',
        coreMechanics:
          'Crafting memorable songs by balancing melodic contour, harmonic progression tension/release, rhythmic phrasing, structural pacing, and an unmistakable emotional hook.',
        keyArchitectures:
          'Verse–Pre-Chorus–Chorus–Bridge–Outro arcs, diatonic/modal chord progressions (I–V–vi–IV, ii–V–I, borrowed chords), call-and-response motifs, and contrast in range/density.',
        tradeOffsAndPitfalls:
          'Flat chorus failing to lift melodically/rhythmically above the verse, rambling intros delaying the core hook, and predictable cliché harmony without emotional turn.',
        keywords: ['songwriting', 'chord progression', 'melody writing', 'song structure', 'hook writing', 'music theory'],
      },
      {
        id: 'lyric-writing',
        name: 'Lyric Writing',
        coreMechanics:
          'Writing singable, vivid, emotionally honest lyrics with deliberate syllable stress (prosody), sensory imagery, internal/slant rhyme texture, and natural phrasing breath points.',
        keyArchitectures:
          'Object-writing concrete detail, prosodic alignment (stressed syllables on strong beats), unstable-vs-stable line counts/rhyme schemes (ABAB, AABB, ABCB), and tight refrain anchors.',
        tradeOffsAndPitfalls:
          'Forcing awkward archaic inversions just to land an exact rhyme, vague abstract clichés ("broken heart in the dark") lacking specific imagery, and unsingable tongue-twister clusters.',
        keywords: ['lyric writing', 'write lyrics', 'song lyrics', 'rhyme scheme', 'prosody', 'refrain', 'verse chorus'],
      },
      {
        id: 'beat-production',
        name: 'Beat Production',
        coreMechanics:
          'Building infectious rhythmic pockets via drum sound selection, velocity dynamics, subtle micro-timing swing/groove, syncopated kick-bass interplay, and sparse headroom for vocals.',
        keyArchitectures:
          'Drum samplers & step sequencers, 808/sub-bass pitch tuning, sidechain/envelope-shaped kick-vs-bass separation, hi-hat velocity rolls, and 4/8-bar arrangement drops.',
        tradeOffsAndPitfalls:
          'Out-of-key 808 glides clashing with chords, robotic quantized 100%-velocity hits lacking human groove, and over-stuffed loops leaving zero space for a vocalist.',
        keywords: ['beat production', 'make a beat', 'drum pattern', '808 bass', 'afrobeats', 'hip hop beat', 'groove swing', 'bpm'],
      },
      {
        id: 'instrumental-production',
        name: 'Instrumental Production',
        coreMechanics:
          'Arranging acoustic, electro-mechanical, and synthesized instruments across distinct frequency registers and stereo widths so every part supports the song without masking.',
        keyArchitectures:
          'Sub/low/low-mid/high-mid/air frequency allocation, voicing/counter-melody orchestration, dynamic automation swells, layering (attack + body + sheen), and ear-candy transitions.',
        tradeOffsAndPitfalls:
          'Stacking five dense mid-range pads/guitars/pianos in the exact same octave causing mud, and keeping every track playing at full volume from bar 1 to the end.',
        keywords: ['instrumental production', 'music arrangement', 'orchestration', 'synth layering', 'backing track', 'instrumentation'],
      },
      {
        id: 'vocal-generation',
        name: 'Vocal Generation',
        coreMechanics:
          'Synthesizing expressive sung or spoken vocal performances from pitch/MIDI contours, lyrics, vibrato/breathiness controls, and resonant formant timbres.',
        keyArchitectures:
          'Singing-voice synthesis (SVS) diffusion/acoustic-to-vocoder models, F0 pitch-curve + phoneme duration predictors, neural vocoders (HiFi-GAN/BigVGAN), and harmony layering.',
        tradeOffsAndPitfalls:
          'Robotic flat F0 pitch lacking natural scoop/vibrato transitions, buzzy metallic vocoder artifacts on sibilants, and ignoring consent/impersonation ethics.',
        keywords: ['vocal generation', 'ai singing', 'singing synthesis', 'vocal synth', 'formant', 'neural vocoder'],
      },
      {
        id: 'voice-cloning',
        name: 'Voice Cloning',
        coreMechanics:
          'Capturing a target speaker’s unique vocal timbre and prosodic embedding from clean reference audio strictly with explicit consent, while decoupling speaker identity from spoken content.',
        keyArchitectures:
          'Zero-shot speaker-embedding encoders (d-vector/ECAPA-TDNN), few-shot acoustic adaptation, watermarking/provenance safeguards, and cross-lingual prosody transfer.',
        tradeOffsAndPitfalls:
          'Ethical/legal harm from cloning any person’s voice without explicit verified consent; noisy/reverberant reference samples baking room artifacts into every generated line.',
        keywords: ['voice cloning', 'speaker embedding', 'voice synthesis', 'timbre transfer', 'zero-shot voice', 'voice consent'],
      },
      {
        id: 'text-to-speech',
        name: 'Text-to-Speech',
        coreMechanics:
          'Converting normalized written text into natural, intelligible, emotionally paced speech—handling numbers, abbreviations, punctuation pauses, prosody, and low-latency streaming.',
        keyArchitectures:
          'Text normalization + G2P grapheme-to-phoneme front-ends, end-to-end streaming neural TTS (PCM 24kHz/chunked), SSML/style prompting, and pronunciation lexicons.',
        tradeOffsAndPitfalls:
          'Reading raw markdown symbols, URLs, or code punctuation aloud, mispronouncing homographs ("read"/"lead") or names, and flat breathless cadence on long sentences.',
        keywords: ['text-to-speech', 'text to speech', 'speech synthesis', 'voiceover', 'ssml', 'prosody', 'neural tts'],
      },
      {
        id: 'speech-recognition',
        name: 'Speech Recognition',
        coreMechanics:
          'Transcribing acoustic speech streams into accurate punctuated text, timestamps, and speaker turns despite accents, background noise, overlap, and domain jargon.',
        keyArchitectures:
          'Log-Mel spectrograms -> Conformer/Whisper encoder-decoder or CTC/RNN-T streaming models, VAD gating, speaker diarization, and contextual hotword biasing.',
        tradeOffsAndPitfalls:
          'Silent hallucinated phrases during long dead-air segments without VAD, dropped proper nouns/technical acronyms, and high WER when overlapping speakers talk simultaneously.',
        keywords: ['speech recognition', 'speech to text', 'whisper asr', 'transcription', 'speaker diarization', 'word error rate'],
      },
      {
        id: 'audio-restoration',
        name: 'Audio Restoration',
        coreMechanics:
          'Repairing damaged recordings by surgically removing impulse clicks/pops, digital clipping, 50/60Hz mains hum, plosives, mouth clicks, and excessive room reverb.',
        keyArchitectures:
          'Spectral spectrogram editing (iZotope RX-style), harmonic comb/notch hum removal, waveform de-clipping interpolation, linear-phase high-pass filters, and de-reverb separation.',
        tradeOffsAndPitfalls:
          'Over-processing until voices sound hollow, watery, or "underwater" (musical noise), and stripping out genuine warm low-end fundamentals along with rumble.',
        keywords: ['audio restoration', 'de-clip', 'de-reverb', 'remove hum', 'spectral repair', 'click removal', 'izotope rx'],
      },
      {
        id: 'audio-enhancement',
        name: 'Audio Enhancement',
        coreMechanics:
          'Elevating speech or music clarity, presence, tonal balance, and loudness consistency using gentle corrective shaping, dynamic leveling, and bandwidth recovery.',
        keyArchitectures:
          'Subtle high-pass rumble cleanup (60–100Hz), subtractive mud dip (200–400Hz), gentle presence/air lift, de-essing (5–9kHz), vocal riding, and transparent neural speech enhancement.',
        tradeOffsAndPitfalls:
          'Harsh ear-fatiguing sibilance from aggressive 6–10kHz boosts, pumping room noise during pauses from heavy compression, and mismatched volume between speakers.',
        keywords: ['audio enhancement', 'clean up audio', 'voice clarity', 'de-esser', 'speech enhancement', 'broadcast vocal'],
      },
      {
        id: 'noise-reduction',
        name: 'Noise Reduction',
        coreMechanics:
          'Separating desired foreground audio from steady broadband hiss/fan/HVAC noise or transient disturbances while preserving crisp transients and natural room continuity.',
        keyArchitectures:
          'Spectral subtraction with noise-floor profiling, Wiener filtering, real-time RNNoise/neural denoisers, subtle downward expanders/gates, and multi-pass light attenuation.',
        tradeOffsAndPitfalls:
          'Cranking one single noise-reduction pass to 100% causing phasey metallic artifacts, and hard noise gates snapping dead digital silence between words.',
        keywords: ['noise reduction', 'denoise audio', 'remove background noise', 'hiss removal', 'noise gate', 'rnnoise'],
      },
      {
        id: 'vocal-separation',
        name: 'Vocal Separation',
        coreMechanics:
          'Isolating lead/backing vocal signals from full stereo mixed recordings (or creating clean karaoke/instrumental minus-one tracks) via time-frequency source masking.',
        keyArchitectures:
          'Hybrid Transformer/U-Net separators (HTDemucs, Mel-Band RoFormer, MDX-Net), mid-side phase intuition, complex spectrogram ratio masks, and artifact cleanup.',
        tradeOffsAndPitfalls:
          'Bleed from reverb tails, center-panned snares, or vocal-range guitars leaking into the acapella stem, and stereo-phase degradation from naive L−R subtraction.',
        keywords: ['vocal separation', 'vocal remover', 'extract acapella', 'isolate vocals', 'demucs', 'karaoke track'],
      },
      {
        id: 'music-separation',
        name: 'Music Separation',
        coreMechanics:
          'Demixing stereo recordings into independent multi-track stems (vocals, drums, bass, guitar, piano, other) for remixing, transcription, study, and remastering.',
        keyArchitectures:
          'Multi-stem neural separation (4/6-stem Demucs/Band-Split RNN), SDR/SIR separation-quality metrics, phase-consistent waveform + spectrogram fusion, and stem rebalancing.',
        tradeOffsAndPitfalls:
          'Cymbal shimmer leaking into "other" stems, subtle sum-cancellation differences relative to the original master, and remix copyright/licensing obligations.',
        keywords: ['music separation', 'stem splitting', 'stem separation', 'audio demixing', 'isolate drums', 'isolate bass'],
      },
      {
        id: 'audio-mixing',
        name: 'Audio Mixing',
        coreMechanics:
          'Balancing level, stereo panning, frequency spectrum (EQ), dynamic envelope (compression), depth (reverb/delay), and automation so every element translates with impact and clarity.',
        keyArchitectures:
          'Gain staging (`-18 dBFS` RMS / `-6 dBFS` master headroom), subtractive & dynamic EQ, parallel/bus compression, high-passed reverb/delay sends, and mono-compatibility checks.',
        tradeOffsAndPitfalls:
          'Mixing soloed tracks instead of inside the full mix context, drowning clarity in muddy untamed reverb, over-compressing punch flat, and ear fatigue from loud monitoring.',
        keywords: ['audio mixing', 'mix engineer', 'equalization', 'audio compression', 'gain staging', 'sidechain', 'reverb send', 'daw'],
      },
      {
        id: 'audio-mastering',
        name: 'Audio Mastering',
        coreMechanics:
          'Applying final tonal polish, micro-dynamic glue, stereo width discipline, true-peak limiting, loudness calibration (LUFS), sequencing, and format-compliant metadata across a release.',
        keyArchitectures:
          'Mid-side linear/minimum-phase EQ, subtle glue compression/tape saturation, oversampled true-peak limiter (`-1.0 dBTP`), streaming targets (`-14` to `-9 LUFS` integrated), and dithering (24→16-bit).',
        tradeOffsAndPitfalls:
          'Trying to "fix a broken mix" in mastering, crushing dynamic range to `-4 LUFS` causing flat clipped distortion on loudness-normalized platforms, and wide out-of-phase sub-bass.',
        keywords: ['audio mastering', 'lufs', 'true peak limiter', 'mastering chain', 'dithering', 'loudness normalization', 'mid-side eq'],
      },
      {
        id: 'sound-design',
        name: 'Sound Design',
        coreMechanics:
          'Crafting original acoustic textures, synthesis patches, atmospheres, and sonic identities that shape spatial immersion and emotional weight in music, film, games, and UI.',
        keyArchitectures:
          'Subtractive/FM/wavetable/granular synthesis, ADSR envelopes & LFO modulation, convolution reverb spaces, Web Audio API DSP graphs, and foley layering (transient + body + tail).',
        tradeOffsAndPitfalls:
          'Harsh resonant filter spikes, thin single-layer sounds lacking transient/low-end weight, and repetitive identical UI/game audio triggers without subtle pitch/velocity variation.',
        keywords: ['sound design', 'synthesizer', 'web audio api', 'foley', 'granular synthesis', 'fm synthesis', 'adsr envelope'],
      },
      {
        id: 'sound-effects-generation',
        name: 'Sound Effects Generation',
        coreMechanics:
          'Producing targeted, synchronized sound effects (whooshes, impacts, UI clicks, ambiences, foley) matched to on-screen scale, material physics, and acoustic environment.',
        keyArchitectures:
          'Text-to-audio / video-to-audio diffusion models, procedural noise/resonator synthesis, transient alignment, multi-variation pools, and dry-vs-wet spatial placement.',
        tradeOffsAndPitfalls:
          'Baked-in mismatched room reverb clashing with the target scene, loud jarring UI micro-sounds annoying users, and sluggish late transient sync breaking impact feel.',
        keywords: ['sound effects', 'sfx generation', 'text to audio', 'ui sound', 'whoosh', 'impact sound', 'foley sfx'],
      },
      {
        id: 'podcast-production',
        name: 'Podcast Production',
        coreMechanics:
          'Delivering warm, effortless long-form spoken-word shows from mic technique and double-ender recording through narrative editing, loudness leveling, show notes, and RSS publishing.',
        keyArchitectures:
          'Dynamic/cardioid mic discipline + pop filter, multi-track local recording, LUFS leveling (`-16 LUFS` stereo / `-19 LUFS` mono, `-1 dBTP`), chapter markers, ID3 tags, and RSS feeds.',
        tradeOffsAndPitfalls:
          'Recording two speakers onto one mixed track with uneven room bleed, skipping room-tone fills on edits, and exporting inconsistent loudness across episodes.',
        keywords: ['podcast production', 'podcast editing', 'show notes', 'rss feed', 'double-ender', 'spoken word loudness'],
      },
      {
        id: 'music-transcription',
        name: 'Music Transcription',
        coreMechanics:
          'Extracting exact pitches, note onsets/offsets, rhythms, tempo maps, chord symbols, and instrument parts from audio into symbolic notation (MIDI, MusicXML, lead sheets, tabs).',
        keyArchitectures:
          'CQT/harmonic spectrograms, polyphonic pitch-tracking transformers (Basic Pitch / MT3), beat/downbeat tracking, key/chord recognition, and quantized notation cleanup.',
        tradeOffsAndPitfalls:
          'Over-quantizing expressive rubato/swing performances into stiff grids, octave-harmonic pitch errors on overtone-rich instruments, and unreadable uncleaned raw MIDI sheets.',
        keywords: ['music transcription', 'audio to midi', 'sheet music', 'chord detection', 'pitch detection', 'musicxml', 'guitar tab'],
      },
    ],
  },
  {
    partNumber: 15,
    title: 'Website, UI & UX Design',
    pillar: 'TECHNOLOGY',
    summary:
      'End-to-end website design & engineering, visual UI craft, user-centered UX research/flows, wireframing, interactive prototyping, dashboards, landing pages, mobile apps, interaction design, design systems, WCAG accessibility, responsive engineering, and digital product strategy.',
    entries: [
      {
        id: 'website-design',
        name: 'Website Design',
        coreMechanics:
          'Structuring visual identity, editorial hierarchy, grid rhythm, whitespace, typography, and authentic imagery into cohesive, fast-scanning web experiences that embody brand intent.',
        keyArchitectures:
          '12-column responsive fluid grids, restrained 3-role palette systems (surface/ink/accent), expressive display + legible body typography, and viewport-paced above-the-fold framing.',
        tradeOffsAndPitfalls:
          'Generic "template slop" (stacked cards inside cards, glowing gradients, pill-badge spam), oversized unoptimized hero images stalling LCP, and burying primary navigation/CTA.',
        keywords: ['website design', 'web design', 'site layout', 'editorial web', 'homepage design', 'above the fold'],
      },
      {
        id: 'website-development',
        name: 'Website Development',
        coreMechanics:
          'Translating designs into resilient, semantic, fast-loading HTML, CSS, and TypeScript/JavaScript adhering to web standards, Core Web Vitals, SEO metadata, and clean delivery.',
        keyArchitectures:
          'Semantic HTML5 landmarks, modern CSS (Grid, Flexbox, container queries, Tailwind CSS v4), SSR/SSG/Vite pipelines, responsive `srcset` imagery, and OpenGraph/Schema.org metadata.',
        tradeOffsAndPitfalls:
          'Div-soup markup breaking assistive tech and SEO, layout shift (CLS) from unsized media/late fonts, and shipping megabytes of client JS for mostly static content.',
        keywords: ['website development', 'html css', 'semantic html', 'core web vitals', 'lcp cls', 'tailwind css', 'frontend build'],
      },
      {
        id: 'ui-design',
        name: 'UI Design',
        coreMechanics:
          'Crafting crisp, legible, tactile user-interface surfaces using consistent spacing scales, clear visual affordances, interactive state coverage, and disciplined elevation/border hierarchy.',
        keyArchitectures:
          '4px/8px spatial grid, complete component state matrices (default/hover/focus-visible/active/disabled/loading/error/empty), optical icon alignment, and high-contrast light/dark themes.',
        tradeOffsAndPitfalls:
          'Forgetting hover/focus/error/empty states, subtle low-contrast gray placeholder text posing as labels, and heavy nested drop shadows muddying visual hierarchy.',
        keywords: ['ui design', 'user interface', 'interface craft', 'visual hierarchy', 'component states', 'dark mode'],
      },
      {
        id: 'ux-design',
        name: 'UX Design',
        coreMechanics:
          'Minimizing cognitive friction and maximizing user goal completion through discovery research, clear information architecture, mental-model alignment, and iterative usability testing.',
        keyArchitectures:
          'User journey maps, task-flow diagrams, card sorting, progressive disclosure, Jakob’s/Hick’s/Fitts’s laws, heuristic evaluation, and 5-user think-aloud usability tests.',
        tradeOffsAndPitfalls:
          'Designing around internal org charts instead of user tasks, dumping every advanced option onto the first screen, and assuming designer intuition equals real-user behavior.',
        keywords: ['ux design', 'user experience', 'usability testing', 'user journey', 'information architecture', 'progressive disclosure'],
      },
      {
        id: 'interface-prototyping',
        name: 'Interface Prototyping',
        coreMechanics:
          'Validating flows, interaction feel, and edge cases early via interactive clickable or coded prototypes sized to the exact fidelity needed to answer the open design question.',
        keyArchitectures:
          'Low-fidelity flow click-throughs, Figma interactive components/variables, rapid runnable HTML/React/Tailwind live prototypes with real state & mock boundaries.',
        tradeOffsAndPitfalls:
          'Polishing pixel-perfect animations before confirming the core workflow makes sense, or only prototyping the idealized "happy path" with empty/error cases omitted.',
        keywords: ['interface prototyping', 'interactive prototype', 'clickable prototype', 'figma prototype', 'rapid prototyping'],
      },
      {
        id: 'wireframing',
        name: 'Wireframing',
        coreMechanics:
          'Mapping structural layout, content priority, navigation hierarchy, and functional elements in stripped-back monochrome grayscale before spending time on styling or color.',
        keyArchitectures:
          'Low-fi thumbnail sketches, mid-fi annotated structural wireframes, content-first real-copy blocks (avoiding misleading Lorem Ipsum), and viewport-breakpoint wireflows.',
        tradeOffsAndPitfalls:
          'Using fake 2-word Lorem Ipsum titles that break immediately with real 10-word copy, or bikeshedding button colors during a structural wireframe review.',
        keywords: ['wireframing', 'wireframe', 'wireflow', 'low fidelity', 'layout skeleton', 'page blueprint'],
      },
      {
        id: 'dashboard-design',
        name: 'Dashboard Design',
        coreMechanics:
          'Turning complex operational or analytical telemetry into fast, actionable comprehension through sharp KPI hierarchy, scan-friendly charts, comparative context, and clean filtering.',
        keyArchitectures:
          'Inverted-pyramid layout (summary KPIs with deltas/timeframes -> trend charts -> sortable detail tables), `tabular-nums` alignment, calm muted canvas, and cross-filter drill-downs.',
        tradeOffsAndPitfalls:
          'Overloading 18 competing rainbow widgets on one viewport, showing vanity metrics without baseline/target context, and squeezing wide data tables without responsive scroll/stacking.',
        keywords: ['dashboard design', 'analytics ui', 'admin panel', 'kpi card', 'data table ui', 'tabular nums'],
      },
      {
        id: 'landing-page-design',
        name: 'Landing Page Design',
        coreMechanics:
          'Focusing visitor attention on a single high-clarity outcome via an instant value-proposition headline, grounded visual proof, objection handling, scannable flow, and decisive CTA.',
        keyArchitectures:
          'Above-the-fold Hero (headline + subhead + 1 primary CTA + hero visual) -> Credibility/Proof -> Core Capabilities -> How It Works -> Objection FAQ -> Final CTA; fast single-column rhythm.',
        tradeOffsAndPitfalls:
          'Clever vague slogans failing the 5-second "what is this?" test, five competing CTAs splitting clicks, and generic stock-photo clichés undermining product authenticity.',
        keywords: ['landing page', 'conversion page', 'hero section', 'call to action', 'saas homepage', 'sales page'],
      },
      {
        id: 'mobile-app-design',
        name: 'Mobile App Design',
        coreMechanics:
          'Designing ergonomic, touch-first, glanceable experiences tuned for one-handed thumb zones, small viewports, interrupted attention, intermittent connectivity, and platform conventions.',
        keyArchitectures:
          'Minimum `44–48px` touch targets, bottom tab navigation & action sheets, safe-area inset padding (`env(safe-area-inset-*)`), `100dvh` layouts, and iOS HIG / Material 3 idioms.',
        tradeOffsAndPitfalls:
          'Shrinking a cramped desktop UI onto a phone, tiny sub-32px tap icons causing mis-taps, hover-only hidden actions, and iOS keyboard/notch overlapping fixed inputs.',
        keywords: ['mobile app design', 'ios design', 'android ui', 'touch target', 'bottom navigation', 'thumb zone', 'pwa design'],
      },
      {
        id: 'interaction-design',
        name: 'Interaction Design',
        coreMechanics:
          'Choreographing the five dimensions of interactive behavior (words, visuals, space, time, behavior) so every action feels immediate, predictable, reversible, and informative.',
        keyArchitectures:
          'Direct manipulation (drag/swipe/resize), optimistic UI updates with rollback, inline validation, undo toasts instead of nagging modals, and crisp micro-feedback transitions.',
        tradeOffsAndPitfalls:
          'Dead silent buttons with zero pending/pressed feedback (inviting double-submits), aggressive premature form errors while typing the first character, and irreversible deletes without undo/confirm.',
        keywords: ['interaction design', 'ixd', 'micro-interaction', 'optimistic ui', 'affordance', 'drag and drop', 'inline validation'],
      },
      {
        id: 'design-systems',
        name: 'Design Systems',
        coreMechanics:
          'Codifying reusable visual tokens, accessible UI primitives, composition guidelines, and governance so teams ship consistent, maintainable interfaces at scale.',
        keyArchitectures:
          'Tiered design tokens (primitive -> semantic -> component), headless accessible primitives (Radix/React Aria), Storybook documentation, strict variant APIs, and single-source CSS variables.',
        tradeOffsAndPitfalls:
          'Bloated "God components" with 40 conflicting boolean props, drifting Figma-vs-code token names, and overly rigid rules blocking legitimate product innovation.',
        keywords: ['design system', 'design tokens', 'component library', 'storybook', 'style guide', 'ui kit', 'radix'],
      },
      {
        id: 'accessibility-design',
        name: 'Accessibility Design',
        coreMechanics:
          'Ensuring people across visual, motor, auditory, and cognitive differences can perceive, operate, understand, and rely on digital products cleanly by default (POUR principles).',
        keyArchitectures:
          'WCAG 2.2 AA (`4.5:1` body contrast, `3:1` large/UI), full keyboard tab/roving-tabindex/Escape navigation, visible `:focus-visible` rings, semantic landmarks/ARIA, alt text, and `prefers-reduced-motion`.',
        tradeOffsAndPitfalls:
          'Stripping `:focus` outlines (`outline-none`) with no replacement, misusing redundant/broken ARIA roles instead of native `<button>`/`<label>`, and encoding status by color alone.',
        keywords: ['accessibility', 'wcag', 'a11y', 'aria', 'screen reader', 'keyboard navigation', 'color contrast', 'focus ring'],
      },
      {
        id: 'responsive-design',
        name: 'Responsive Design',
        coreMechanics:
          'Adapting layouts, typography, media, and navigation fluidly across every viewport width, pixel density, and input mode (touch/mouse/keyboard) without horizontal overflow or clipping.',
        keyArchitectures:
          'Mobile-first breakpoints, CSS Grid `auto-fit`/`minmax()`, container queries (`@container`), fluid `clamp()` typography, `min-w-0` flex shrink guards, and DPR-aware images.',
        tradeOffsAndPitfalls:
          'Fixed pixel widths breaking narrow `360–390px` phones, missing `min-w-0` causing flex text overflow, and hiding essential user features purely because the screen is narrow.',
        keywords: ['responsive design', 'mobile-first', 'media query', 'container query', 'css grid', 'fluid typography', 'breakpoints'],
      },
      {
        id: 'web-application-development',
        name: 'Web Application Development',
        coreMechanics:
          'Engineering stateful, interactive full-stack web software covering client routing, server-state caching, authentication, real-time sync, error boundaries, and offline resilience.',
        keyArchitectures:
          'React/TypeScript SPAs & SSR/Next.js, typed REST/RPC/WebSocket APIs, optimistic mutations, AbortController cancellation, IndexedDB/PWA caching, and server-side validation/auth.',
        tradeOffsAndPitfalls:
          'Race conditions from stale out-of-order async responses, trusting client-side-only access checks, bloated global state causing full-tree re-renders, and unhandled offline/retry states.',
        keywords: ['web application', 'web app dev', 'full stack app', 'spa', 'react app', 'state management', 'next.js'],
      },
      {
        id: 'digital-product-design',
        name: 'Digital Product Design',
        coreMechanics:
          'Uniting user desirability, business viability, and technical feasibility across the full product lifecycle—problem framing, onboarding, retention loops, prioritization, and outcomes.',
        keyArchitectures:
          'Opportunity solution trees, Jobs-to-be-Done framing, activation/onboarding funnels, MVP scoping vs edge-case quality, and qualitative + quantitative iteration loops.',
        tradeOffsAndPitfalls:
          'Feature-factory bloat adding settings nobody wants instead of fixing core workflow friction, chasing vanity signups over activation/retention, and ignoring engineering complexity.',
        keywords: ['digital product design', 'product design', 'onboarding flow', 'mvp design', 'product strategy', 'jtbd'],
      },
    ],
  },
  {
    partNumber: 16,
    title: 'Automation & Intelligent Workflows',
    pillar: 'AI',
    summary:
      'Deterministic & agentic workflow automation, business/email/document/data-entry/database automation, RPA, automated research & reporting, API integration, website monitoring, scheduled jobs, multi-agent orchestration, and intelligent process management.',
    entries: [
      {
        id: 'workflow-automation',
        name: 'Workflow Automation',
        coreMechanics:
          'Connecting triggers, deterministic transformations, conditional branches, retries, and downstream actions into observable, repeatable pipelines that eliminate manual toil.',
        keyArchitectures:
          'Event-driven DAGs & state machines, webhooks/queues, idempotency keys, exponential backoff + dead-letter queues (DLQ), and structured run audit logs.',
        tradeOffsAndPitfalls:
          'Automating a broken unclear manual process first (amplifies chaos faster), missing idempotency causing duplicate emails/charges on retry, and silent swallowed failures.',
        keywords: ['workflow automation', 'automate workflow', 'zapier', 'n8n', 'trigger action', 'idempotency', 'webhook pipeline'],
      },
      {
        id: 'business-automation',
        name: 'Business Automation',
        coreMechanics:
          'Streamlining cross-functional operations (lead intake, onboarding, invoicing, approvals, CRM sync, support triage) around measurable cycle-time, error-rate, and ROI gains.',
        keyArchitectures:
          'CRM/ERP event buses, human-in-the-loop approval gates for financial/external actions, SLA escalation timers, and source-of-truth canonical record ownership.',
        tradeOffsAndPitfalls:
          'Two-way sync ping-pong loops overwriting fresher fields, automating customer-sensitive edge cases without an escape hatch to a human, and fragile undocumented ownership.',
        keywords: ['business automation', 'operations automation', 'crm sync', 'invoice automation', 'onboarding automation', 'revops'],
      },
      {
        id: 'ai-agent-automation',
        name: 'AI Agent Automation',
        coreMechanics:
          'Pairing deterministic workflow guardrails with LLM/NI reasoning and typed tool calls to handle messy unstructured inputs, adaptive routing, and multi-step decision tasks.',
        keyArchitectures:
          'Bounded ReAct/plan-execute loops, strict JSON schema tool outputs, max-step/cost circuit breakers, confirmation gates for writes, and deterministic fallback handlers.',
        tradeOffsAndPitfalls:
          'Using a stochastic agent where a 5-line regex/SQL script is cheaper and 100% reliable, indirect prompt injection from external web/email text, and unbounded tool loops.',
        keywords: ['ai agent automation', 'agentic workflow', 'autonomous workflow', 'tool calling', 'human in the loop'],
      },
      {
        id: 'robotic-process-automation',
        name: 'Robotic Process Automation',
        coreMechanics:
          'Automating repetitive high-volume rule-based interactions across legacy GUI desktop or browser applications when native APIs do not exist.',
        keyArchitectures:
          'Attended/unattended software bots, semantic accessibility/DOM selectors (Playwright/UI Automation) over brittle pixel coordinates, credential vaults, and exception queues.',
        tradeOffsAndPitfalls:
          'Choosing brittle UI-clicking RPA when a clean REST API or database export exists, minor vendor UI redesigns silently breaking bots, and hardcoded plaintext login passwords.',
        keywords: ['robotic process automation', 'rpa bot', 'uipath', 'browser automation', 'playwright automation', 'ui bot'],
      },
      {
        id: 'email-automation',
        name: 'Email Automation',
        coreMechanics:
          'Automating triage, classification, structured extraction, lifecycle sequences, and follow-up drafting while respecting consent, deliverability, and explicit send approvals.',
        keyArchitectures:
          'Thread-aware IMAP/Gmail API polling or webhooks, intent labeling/routing, draft-with-approval gates, SPF/DKIM/DMARC authentication, suppression/unsubscribe lists, and rate throttling.',
        tradeOffsAndPitfalls:
          'Auto-replying blindly to `no-reply`/mailing-list threads causing infinite mail loops, sending unapproved outward-facing emails on shaky confidence, and tripping spam filters.',
        keywords: ['email automation', 'auto email', 'gmail automation', 'email triage', 'drip sequence', 'email workflow'],
      },
      {
        id: 'document-automation',
        name: 'Document Automation',
        coreMechanics:
          'Ingesting, parsing, classifying, extracting, validating, and generating structured business documents (invoices, contracts, forms, reports, PDFs) end-to-end.',
        keyArchitectures:
          'OCR/layout-aware PDF parsing, schema-constrained field extraction + confidence thresholds, cross-field math checks (subtotal + tax = total), and template-driven generation.',
        tradeOffsAndPitfalls:
          'Trusting extracted invoice totals without arithmetic cross-checks, mangled multi-column/scanned tables, and losing source page/bounding-box provenance for human review.',
        keywords: ['document automation', 'invoice parsing', 'pdf extraction', 'idp', 'document generation', 'contract automation'],
      },
      {
        id: 'data-entry-automation',
        name: 'Data Entry Automation',
        coreMechanics:
          'Eliminating manual copy-pasting across spreadsheets, forms, emails, and databases through validated ingestion pipelines, normalization rules, and duplicate suppression.',
        keyArchitectures:
          'Typed validation schemas (Zod/Pydantic), canonical date/currency/phone normalization, upsert-by-unique-key deduplication, batch staging tables, and quarantine logs for bad rows.',
        tradeOffsAndPitfalls:
          'Silently corrupting date formats (`MM/DD` vs `DD/MM`) or leading-zero IDs, creating duplicate customer rows on slight spelling shifts, and failing an entire batch on one malformed row.',
        keywords: ['data entry automation', 'spreadsheet automation', 'csv import', 'form to database', 'auto populate', 'upsert'],
      },
      {
        id: 'automated-research',
        name: 'Automated Research',
        coreMechanics:
          'Executing repeatable multi-source collection, deduplication, link verification, claim synthesis, and briefing generation on schedules or on-demand topic triggers.',
        keyArchitectures:
          'Query expansion -> primary web/academic/RSS retrieval -> URL HTTP verification -> structured diffing vs prior run -> cited executive digest with confidence tags.',
        tradeOffsAndPitfalls:
          'Scraping fragile single sites without failover, echoing unverified SEO spam or hallucinated citations, and drowning readers in repetitive unchanged summaries.',
        keywords: ['automated research', 'research pipeline', 'news digest', 'competitor monitoring', 'intelligence briefing'],
      },
      {
        id: 'api-integration',
        name: 'API Integration',
        coreMechanics:
          'Bridging heterogeneous external and internal services reliably across authentication, pagination, rate limits, schema mapping, error handling, and webhook signature verification.',
        keyArchitectures:
          'OAuth 2.0/API-key server-side vaults, HMAC webhook verification, cursor pagination, `Retry-After` + jittered backoff, circuit breakers, and typed adapter/DTO boundaries.',
        tradeOffsAndPitfalls:
          'Leaking private API secrets into frontend bundles, skipping HMAC verification on inbound webhooks, ignoring pagination (silently dropping records after page 1), and missing timeouts.',
        keywords: ['api integration', 'connect api', 'webhook', 'rest connector', 'oauth integration', 'third-party api'],
      },
      {
        id: 'database-automation',
        name: 'Database Automation',
        coreMechanics:
          'Automating reliable data lifecycles—migrations, scheduled rollups, TTL archival/pruning, change-data-capture sync, backups, restore drills, and integrity checks.',
        keyArchitectures:
          'Transactional idempotent migrations, CDC streams/triggers, materialized-view refreshes, automated encrypted backups with checksum verification, and read-replica isolation.',
        tradeOffsAndPitfalls:
          'Running massive unbatched `DELETE`/`UPDATE` jobs that lock production tables, untested backups that fail when actually needed, and hidden recursive trigger storms.',
        keywords: ['database automation', 'db backup', 'cdc sync', 'scheduled sql', 'data retention', 'migration automation'],
      },
      {
        id: 'automated-reporting',
        name: 'Automated Reporting',
        coreMechanics:
          'Generating and delivering accurate, anomaly-aware recurring KPI briefs, charts, CSV/PDF exports, and dashboards from verified canonical datasets on schedule.',
        keyArchitectures:
          'Parameterised semantic metric queries, freshness/row-count pre-flight assertions, period-over-period delta & anomaly flags, and multi-channel formatted delivery.',
        tradeOffsAndPitfalls:
          'Mailing stale empty reports when an upstream ETL job is delayed (no freshness gate), conflicting KPI definitions across teams, and raw metric dumps without insight.',
        keywords: ['automated reporting', 'scheduled report', 'kpi digest', 'weekly report', 'export report', 'bi automation'],
      },
      {
        id: 'website-monitoring',
        name: 'Website Monitoring',
        coreMechanics:
          'Continuously tracking endpoint uptime, latency, TLS certificate expiry, HTTP status/content invariants, and visual or structured page changes with low-noise alerting.',
        keyArchitectures:
          'Multi-region synthetic HTTP/browser checks, response-body/DOM hash diffing, `ETag`/`If-Modified-Since` politeness, consecutive-failure debounce, and alert deduplication/escalation.',
        tradeOffsAndPitfalls:
          'Alert fatigue from single transient network blips or dynamic ad/timestamp noise, failing to monitor real end-to-end paths (returning `200 OK` on an error page), and aggressive hammering.',
        keywords: ['website monitoring', 'uptime check', 'page change monitor', 'synthetic check', 'status alert', 'ssl expiry'],
      },
      {
        id: 'scheduled-automation',
        name: 'Scheduled Automation',
        coreMechanics:
          'Running time-triggered recurring tasks accurately across timezones, daylight-saving transitions, restarts, and overlapping long-running executions.',
        keyArchitectures:
          'Cron expressions + explicit IANA timezones, distributed lease/mutex locks (preventing overlap), catch-up/misfire policies (skip vs run-once), and jittered start offsets.',
        tradeOffsAndPitfalls:
          'Naive local-time cron duplicating or skipping jobs during DST transitions, overlapping slow runs exhausting connections, and thundering-herd spikes at `00:00:00 UTC`.',
        keywords: ['scheduled automation', 'cron job', 'scheduler', 'recurring task', 'timed job', 'background worker'],
      },
      {
        id: 'multi-agent-orchestration',
        name: 'Multi-Agent Orchestration',
        coreMechanics:
          'Coordinating specialized autonomous agents (planner, researcher, executor, reviewer) through structured handoff contracts, shared state, parallel fan-out/fan-in, and verification.',
        keyArchitectures:
          'Hierarchical router/supervisor graphs, typed message envelopes, parallel worker fan-out with deterministic aggregation, critique-revise loops, and checkpointed replay.',
        tradeOffsAndPitfalls:
          'Spinning up 6 noisy agents for a single-call prompt (multiplying latency & cost), losing constraints across handoffs, and correlated failure loops without a strict verifier/cap.',
        keywords: ['multi-agent orchestration', 'agent swarm', 'orchestrator', 'supervisor worker', 'fan-out fan-in', 'agent graph'],
      },
      {
        id: 'intelligent-process-management',
        name: 'Intelligent Process Management',
        coreMechanics:
          'Discovering, modeling, executing, observing, and continuously optimizing end-to-end organizational processes using event-log telemetry, bottleneck mining, and SLA governance.',
        keyArchitectures:
          'BPMN 2.0 process models, process mining (happy path vs rework loops), cycle-time/throughput KPIs, exception routing, role-based approvals, and closed-loop simulation.',
        tradeOffsAndPitfalls:
          'Documenting idealized "as-imagined" flowcharts instead of measuring real "as-executed" event logs, and rigid automation choking during legitimate exception handling.',
        keywords: ['intelligent process management', 'ibpm', 'bpmn', 'process mining', 'bottleneck analysis', 'sla management'],
      },
    ],
  },
  {
    partNumber: 17,
    title: 'Robotics & Engineering',
    pillar: 'ENGINEERING',
    summary:
      'Robotics (humanoid, swarm, autonomous) and core physical engineering disciplines—mechanical, electrical, civil, chemical, computer, robotics, embedded, electronics, industrial automation, sensors, mechatronics, structural, materials, aerospace, biomedical, and systems engineering.',
    entries: [
      {
        id: 'robotics',
        name: 'Robotics',
        coreMechanics:
          'Integrating sensing, state estimation, planning, kinematics/dynamics, actuation, and embedded compute into physical machines operating reliably in real environments.',
        keyArchitectures:
          'Sense–Plan–Act & reactive control loops, forward/inverse kinematics (DH parameters/Jacobians), ROS 2 pub/sub middleware, URDF/TF2 transforms, and layered safety E-stops.',
        tradeOffsAndPitfalls:
          'Coordinate-frame sign/handedness bugs (ENU vs NED, radians vs degrees), ignoring actuator torque/backlash limits, and overlooking hardware emergency-stop isolation.',
        keywords: ['robotics', 'robot kinematics', 'inverse kinematics', 'ros 2', 'urdf', 'actuator', 'manipulator'],
      },
      {
        id: 'humanoid-robotics',
        name: 'Humanoid Robotics',
        coreMechanics:
          'Achieving dynamically stable bipedal locomotion, whole-body balance, and dexterous multi-finger manipulation inside environments built around human scale and ergonomics.',
        keyArchitectures:
          'Zero-Moment Point (ZMP) / capture-point / whole-body MPC, RL-trained sim-to-real locomotion policies, quasi-direct-drive (QDD) actuators, tactile hands, and high-power-density batteries.',
        tradeOffsAndPitfalls:
          'Brutal thermal/battery-runtime limits under continuous bipedal torque, brittle fall recovery, and forcing a costly humanoid form factor where a wheeled base excels.',
        keywords: ['humanoid robotics', 'humanoid robot', 'bipedal locomotion', 'dexterous hand', 'whole-body control', 'zmp'],
      },
      {
        id: 'swarm-robotics',
        name: 'Swarm Robotics',
        coreMechanics:
          'Producing resilient, scalable collective behavior across many simple robots using purely local sensing, decentralized coordination rules, and emergent consensus without a single point of failure.',
        keyArchitectures:
          'Reynolds boids/potential fields, distributed consensus & gossip protocols, auction-based task allocation, formation control, and collision-avoidance (ORCA/CBF) envelopes.',
        tradeOffsAndPitfalls:
          'RF communication congestion/packet loss as fleet size grows, deadlocks in narrow bottlenecks, and emergent unwanted oscillations from delayed local feedback.',
        keywords: ['swarm robotics', 'robot swarm', 'multi-robot', 'formation control', 'decentralized robotics', 'drone swarm'],
      },
      {
        id: 'autonomous-robotics',
        name: 'Autonomous Robotics',
        coreMechanics:
          'Enabling self-directed navigation and task execution in unstructured dynamic spaces through localization, mapping, obstacle prediction, path planning, and fault recovery.',
        keyArchitectures:
          'LiDAR/visual-inertial SLAM (EKF/factor graphs), occupancy/costmap grids, global (A*/RRT*) + local (DWA/TEB/MPPI) planners, behavior trees, and watchdog recovery states.',
        tradeOffsAndPitfalls:
          'Sensor degradation in rain/fog/glare/glass walls, GPS-denied drift without loop closure, and brittle planner oscillation ("freezing robot problem") in dense crowds.',
        keywords: ['autonomous robotics', 'autonomous navigation', 'amr', 'slam', 'path planning', 'behavior tree', 'self-driving'],
      },
      {
        id: 'mechanical-engineering',
        name: 'Mechanical Engineering',
        coreMechanics:
          'Applying statics, dynamics, solid mechanics, thermodynamics, fluid mechanics, and heat transfer to design efficient, durable, manufacturable physical mechanisms and machines.',
        keyArchitectures:
          'Free-body diagrams, stress-strain & fatigue safety factors, bearing/gear/linkage/fastener sizing, FEA/CFD verification, thermal budgets, and DFM/DFA (CNC, molding, sheet metal, additive).',
        tradeOffsAndPitfalls:
          'Designing to static yield while ignoring cyclic fatigue/stress concentrations, neglecting thermal expansion & vibration resonance, and skipping hand-calc sanity checks before trusting FEA.',
        keywords: ['mechanical engineering', 'free body diagram', 'thermodynamics', 'fluid mechanics', 'gear train', 'fea', 'heat transfer'],
      },
      {
        id: 'electrical-engineering',
        name: 'Electrical Engineering',
        coreMechanics:
          'Analyzing and designing electric power generation/distribution, electromagnetics, circuits, signals and systems, RF communications, and high-efficiency energy conversion.',
        keyArchitectures:
          'Ohm’s/Kirchhoff’s laws, AC phasor & three-phase power, Laplace/Fourier frequency analysis, transformers/inverters/motor drives (FOC), grounding/protection, and link budgets.',
        tradeOffsAndPitfalls:
          'Confusing real/reactive/apparent power (kW vs kVA), undersized conductor ampacity/voltage drop, ground loops, and neglecting isolation/arc-flash/lockout safety standards.',
        keywords: ['electrical engineering', 'three-phase', 'power electronics', 'motor drive', 'signals and systems', 'electromagnetics', 'circuit analysis'],
      },
      {
        id: 'civil-engineering',
        name: 'Civil Engineering',
        coreMechanics:
          'Planning, designing, and maintaining public infrastructure—foundations, bridges, roads, water/wastewater, drainage, geotechnical stability, and resilient urban systems.',
        keyArchitectures:
          'Geotechnical soil bearing/settlement analysis, hydrology/stormwater runoff modeling, transportation geometry & pavement design, surveying, and lifecycle cost/code compliance.',
        tradeOffsAndPitfalls:
          'Underestimating subsurface soil variability/water table, ignoring extreme-rainfall return periods, and deferring drainage/maintenance until structural deterioration accelerates.',
        keywords: ['civil engineering', 'geotechnical', 'hydrology', 'infrastructure', 'stormwater', 'foundation design', 'transportation engineering'],
      },
      {
        id: 'chemical-engineering',
        name: 'Chemical Engineering',
        coreMechanics:
          'Scaling chemical and physical transformations safely and economically via mass/energy balances, reaction kinetics, thermodynamics, transport phenomena, and separation unit operations.',
        keyArchitectures:
          'PFDs & P&IDs, CSTR/PFR/batch reactor design, distillation/absorption/membrane/extraction units, heat-exchanger networks (pinch analysis), and HAZOP/LOPA process safety.',
        tradeOffsAndPitfalls:
          'Naive linear lab-to-plant scale-up breaking surface-area-to-volume heat removal (thermal runaway risk), unclosed mass balances, and omitting relief/containment safety layers.',
        keywords: ['chemical engineering', 'mass balance', 'reaction kinetics', 'distillation', 'reactor design', 'process engineering', 'hazop'],
      },
      {
        id: 'computer-engineering',
        name: 'Computer Engineering',
        coreMechanics:
          'Bridging digital hardware and low-level software—logic gates, CPU/GPU/SoC microarchitecture, memory hierarchies, ISA design, buses, FPGA logic, and hardware-software co-design.',
        keyArchitectures:
          'RISC-V/ARM/x86 pipelines, L1/L2/L3 cache coherence, branch prediction, RTL/Verilog/SystemVerilog synthesis, DMA/PCIe/AXI interconnects, and timing closure (setup/hold).',
        tradeOffsAndPitfalls:
          'Clock-domain-crossing (CDC) metastability bugs, false sharing wrecking multi-core cache throughput, and optimizing raw ALU throughput when workloads are memory-bandwidth bound.',
        keywords: ['computer engineering', 'cpu architecture', 'fpga', 'verilog', 'risc-v', 'cache coherence', 'digital logic', 'soc'],
      },
      {
        id: 'robotics-engineering',
        name: 'Robotics Engineering',
        coreMechanics:
          'Executing the full engineering lifecycle of robotic products—requirements-driven sizing (payload, reach, speed, precision), power/wiring harnesses, control tuning, testing, and field reliability.',
        keyArchitectures:
          'Actuator torque/gear-ratio/inertia-matching budgets, cascaded position-velocity-current PID/MPC control, CAN/EtherCAT real-time fieldbuses, hardware-in-the-loop (HIL) rigs, and MTBF tracking.',
        tradeOffsAndPitfalls:
          'Cable-harness flex fatigue snapping inside moving joints, underestimating dynamic peak acceleration torque vs static holding load, and flaky loose connectors under vibration.',
        keywords: ['robotics engineering', 'robot design', 'actuator sizing', 'ethercat', 'can bus', 'pid controller', 'hil testing'],
      },
      {
        id: 'embedded-systems',
        name: 'Embedded Systems',
        coreMechanics:
          'Building deterministic, resource-constrained, low-power firmware directly interfacing microcontrollers/SoCs with hardware peripherals, interrupts, timers, and physical sensors.',
        keyArchitectures:
          'Bare-metal & RTOS (FreeRTOS/Zephyr), ARM Cortex-M/ESP32/STM32, SPI/I2C/UART/CAN/PWM peripherals, DMA ring buffers, hardware watchdogs, deep-sleep power modes, and signed OTA updates.',
        tradeOffsAndPitfalls:
          'Blocking delays or dynamic `malloc` inside ISRs, missing `volatile`/atomic synchronization causing subtle race bugs, stack overflow, and bricking field devices with non-rollback OTA.',
        keywords: ['embedded systems', 'microcontroller', 'firmware', 'rtos', 'stm32', 'esp32', 'spi i2c uart', 'freertos', 'zephyr'],
      },
      {
        id: 'electronics-design',
        name: 'Electronics Design',
        coreMechanics:
          'Turning circuit requirements into noise-immune, thermally sound, manufacturable schematics and printed circuit boards across analog, digital, mixed-signal, and power domains.',
        keyArchitectures:
          'Schematic capture & SPICE simulation, multi-layer PCB layout (KiCad/Altium), solid ground reference planes, buck/boost/LDO decoupling, controlled impedance, ESD/TVS & EMC/EMI protection.',
        tradeOffsAndPitfalls:
          'Splitting ground planes beneath high-speed return paths (radiating EMI), placing decoupling caps far from IC pins, missing flyback diodes on inductive loads, and swapped footprint pinouts.',
        keywords: ['electronics design', 'pcb design', 'kicad', 'schematic', 'buck converter', 'spice simulation', 'emc emi', 'op-amp'],
      },
      {
        id: 'industrial-automation',
        name: 'Industrial Automation',
        coreMechanics:
          'Controlling high-uptime factory, manufacturing, and process machinery deterministically using ruggedized controllers, industrial networks, interlocks, and supervisory visibility.',
        keyArchitectures:
          'ISA-95 / Purdue hierarchy, PLC programming (Ladder/Structured Text/IEC 61131-3), SCADA/HMI panels, OPC-UA/Modbus/PROFINET/EtherNet/IP, and SIL/PL-rated safety PLCs (ISO 13849).',
        tradeOffsAndPitfalls:
          'Exposing flat unsegmented OT/PLC networks directly to the internet, implementing personnel safety purely in standard non-safety PLC code, and noisy un-prioritized HMI alarm floods.',
        keywords: ['industrial automation', 'plc programming', 'scada', 'hmi', 'modbus', 'opc-ua', 'profinet', 'ladder logic'],
      },
      {
        id: 'sensor-engineering',
        name: 'Sensor Engineering',
        coreMechanics:
          'Converting physical quantities (force, acceleration, light, temperature, pressure, gas, range) into calibrated, low-noise, drift-compensated digital measurements.',
        keyArchitectures:
          'Wheatstone bridges, instrumentation amplifiers, anti-aliasing filters + SAR/Delta-Sigma ADCs, multi-point temperature calibration, Allan variance characterization, and Kalman sensor fusion.',
        tradeOffsAndPitfalls:
          'Confusing resolution/precision with true accuracy, sampling above Nyquist without anti-aliasing filters, ignoring IMU bias drift/magnetic distortion, and uncompensated thermal sensitivity.',
        keywords: ['sensor engineering', 'sensor fusion', 'kalman filter', 'imu', 'lidar', 'strain gauge', 'adc', 'calibration'],
      },
      {
        id: 'mechatronics',
        name: 'Mechatronics',
        coreMechanics:
          'Co-designing mechanical structure, electrical actuation/power, sensors, control theory, and embedded software simultaneously so hardware and control simplify each other.',
        keyArchitectures:
          'Closed-loop feedback control (PID, lead-lag, state-space LQR/MPC), Bode/Nyquist stability margins, encoder/tachometer feedback, flexure/compliant mechanisms, and digital-twin co-simulation.',
        tradeOffsAndPitfalls:
          'Tossing a finished overly flexible/high-backlash mechanism "over the wall" hoping PID tuning can fix mechanical resonance, and ignoring derivative kick/integrator windup.',
        keywords: ['mechatronics', 'control theory', 'feedback loop', 'lqr', 'bode plot', 'encoder', 'servo motor', 'integrator windup'],
      },
      {
        id: 'structural-engineering',
        name: 'Structural Engineering',
        coreMechanics:
          'Ensuring buildings, bridges, and load-bearing frames safely carry gravity, wind, seismic, thermal, and dynamic loads along continuous load paths within stiffness/deflection limits.',
        keyArchitectures:
          'LRFD/Eurocode ultimate & serviceability limit states, shear/moment diagrams, Euler buckling, axial/bending/torsion/truss members, reinforced concrete/steel/timber connections, and seismic ductility.',
        tradeOffsAndPitfalls:
          'Designing strong members joined by under-designed brittle connections, overlooking slender buckling or lateral-torsional instability, and ignoring serviceability vibration/deflection limits.',
        keywords: ['structural engineering', 'beam bending', 'truss', 'load path', 'buckling', 'reinforced concrete', 'steel design', 'seismic'],
      },
      {
        id: 'materials-engineering',
        name: 'Materials Engineering',
        coreMechanics:
          'Connecting atomic/microstructure and processing to macroscopic performance—strength, stiffness, toughness, corrosion, thermal/electrical conductivity, fatigue, and sustainability.',
        keyArchitectures:
          'Ashby material-selection charts, stress-strain curves ($E, \\sigma_y, \\sigma_u$, elongation), alloys/polymers/ceramics/composites (CFRP), heat treatment, phase diagrams, and surface coatings.',
        tradeOffsAndPitfalls:
          'Confusing stiffness (Young’s modulus) with strength or toughness (brittle ceramics are stiff yet shatter), galvanic corrosion at dissimilar-metal joints, and polymer UV/creep degradation.',
        keywords: ['materials engineering', 'materials science', 'youngs modulus', 'ashby chart', 'metallurgy', 'composites', 'corrosion', 'fatigue'],
      },
      {
        id: 'aerospace-engineering',
        name: 'Aerospace Engineering',
        coreMechanics:
          'Engineering atmospheric and space vehicles under extreme mass, aerodynamic, propulsion, structural, thermal, and guidance-navigation-control (GNC) constraints.',
        keyArchitectures:
          'Lift/drag/Reynolds/Mach aerodynamics, Tsiolkovsky rocket equation ($\\Delta v = I_{sp} g_0 \\ln(m_0/m_f)$), two-body/Keplerian orbital mechanics, 6-DOF GNC, UAV sizing, and redundant avionics.',
        tradeOffsAndPitfalls:
          'Dry-mass growth spiraling exponentially into fuel/thrust penalties, longitudinal CG aft of neutral point causing static instability, and un-analyzed aeroelastic flutter or unit mismatches.',
        keywords: ['aerospace engineering', 'aerodynamics', 'orbital mechanics', 'propulsion', 'rocket equation', 'uav drone', 'avionics', 'gnc'],
      },
      {
        id: 'biomedical-engineering',
        name: 'Biomedical Engineering',
        coreMechanics:
          'Applying engineering principles safely to healthcare—medical devices, biomechanics, biosignal processing, diagnostic imaging, prosthetics, biomaterials, and clinical instrumentation.',
        keyArchitectures:
          'ECG/EEG/EMG/PPG biosignal filtering, biocompatibility (ISO 10993), electrical patient isolation (IEC 60601), design-control/risk management (ISO 14971), and prosthetic kinematics.',
        tradeOffsAndPitfalls:
          'Treating hobbyist electronics as safe for human contact without medical-grade galvanic isolation/leakage limits, ignoring sterilization/biocompatibility, or offering unverified clinical diagnoses.',
        keywords: ['biomedical engineering', 'medical device', 'biomechanics', 'prosthetics', 'ecg eeg', 'biomaterials', 'biosignal'],
      },
      {
        id: 'systems-engineering',
        name: 'Systems Engineering',
        coreMechanics:
          'Integrating complex multidisciplinary systems from stakeholder needs through architecture, requirements, interface control, trade studies, verification/validation (V&V), and risk management.',
        keyArchitectures:
          'V-model lifecycle, SysML/MBSE block & sequence models, Interface Control Documents (ICDs), FMEA/FTA failure-mode analysis, mass/power/latency budgets, and requirement traceability matrices.',
        tradeOffsAndPitfalls:
          'Most catastrophic failures happen at subsystem interfaces rather than inside a single component; untestable vague requirements ("must be fast"), and late-stage integration surprises.',
        keywords: ['systems engineering', 'mbse', 'sysml', 'fmea', 'v-model', 'requirements engineering', 'interface control', 'trade study'],
      },
    ],
  },
];
