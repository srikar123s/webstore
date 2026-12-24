import { useEffect, useRef, useState } from 'react';
import '@google/model-viewer';
import {
  Maximize2,
  Minimize2,
  HelpCircle,
  Info,
  RotateCw,
  Box,
  AlertTriangle,
  X,
  Camera,
  Sun,
  Ruler,
  Palette,
} from 'lucide-react';
import { calculate3DDistance } from '../utils/format';

const LIGHTING_PRESETS = [
  {
    id: 'studio',
    label: 'Studio',
    exposure: '1',
    shadowIntensity: '1',
    shadowSoftness: '0.8',
    bgClass: 'bg-slate-100 dark:bg-slate-900',
  },
  {
    id: 'warm',
    label: 'Warm Room',
    exposure: '1.15',
    shadowIntensity: '1.25',
    shadowSoftness: '1',
    bgClass: 'bg-amber-50 dark:bg-stone-900',
  },
  {
    id: 'daylight',
    label: 'Daylight',
    exposure: '1.3',
    shadowIntensity: '0.7',
    shadowSoftness: '0.45',
    bgClass: 'bg-sky-50 dark:bg-slate-900',
  },
];

const MATERIAL_TINTS = [
  { id: 'original', label: 'Original', hex: null, swatch: 'linear-gradient(135deg,#cbd5e1,#64748b)' },
  { id: 'walnut', label: 'Walnut', hex: '#7c4a2d', swatch: '#7c4a2d' },
  { id: 'slate', label: 'Slate', hex: '#475569', swatch: '#475569' },
  { id: 'terracotta', label: 'Terracotta', hex: '#c2593f', swatch: '#c2593f' },
  { id: 'sage', label: 'Sage', hex: '#5f7d68', swatch: '#5f7d68' },
  { id: 'pearl', label: 'Pearl', hex: '#e7e5e4', swatch: '#e7e5e4' },
];

function hexToRgbaArray(hex) {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b, 1];
}

export default function ModelViewerCard({
  item,
  autoRotateDefault = true,
  className = 'h-[420px] sm:h-[500px]',
  autoActivateAr = false,
  compact = false,
}) {
  const viewerRef = useRef(null);
  const containerRef = useRef(null);
  const collisionTimeoutRef = useRef(null);
  const originalColorsRef = useRef(new Map());

  const [isLoaded, setIsLoaded] = useState(false);
  const [arSupported, setArSupported] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showDimensions, setShowDimensions] = useState(false);
  const [showToolbarPanel, setShowToolbarPanel] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(autoRotateDefault);
  const [variants, setVariants] = useState([]);
  const [selectedVariant, setSelectedVariant] = useState('default');
  const [selectedLighting, setSelectedLighting] = useState('studio');
  const [selectedTint, setSelectedTint] = useState('original');
  const [collisionDetected, setCollisionDetected] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [arError, setArError] = useState('');
  const lastArTapRef = useRef(0);

  // Ensure Scene Viewer / Quick Look always receive a full absolute URL
  const absoluteModelUrl =
    typeof window !== 'undefined' && item.modelSrc?.startsWith('/')
      ? `${window.location.origin}${item.modelSrc}`
      : item.modelSrc;
  const absoluteIosUrl =
    typeof window !== 'undefined' && item.iOSSrc?.startsWith('/')
      ? `${window.location.origin}${item.iOSSrc}`
      : item.iOSSrc;

  const lightingPreset =
    LIGHTING_PRESETS.find((p) => p.id === selectedLighting) || LIGHTING_PRESETS[0];

  useEffect(() => {
    setIsLoaded(false);
    setVariants([]);
    setSelectedVariant('default');
    setSelectedTint('original');
    setShowAnnotations(false);
    originalColorsRef.current.clear();
  }, [item.id]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const handleLoad = () => {
      setIsLoaded(true);
      setArSupported(Boolean(viewer.canActivateAR));
      const list = Array.isArray(viewer.availableVariants) ? viewer.availableVariants : [];
      setVariants(list);

      // Snapshot original PBR baseColorFactors so users can restore cleanly
      try {
        const materials = viewer.model?.materials || [];
        originalColorsRef.current.clear();
        materials.forEach((mat, idx) => {
          const factor = mat.pbrMetallicRoughness?.baseColorFactor;
          if (factor) {
            originalColorsRef.current.set(idx, [...factor]);
          }
        });
      } catch {
        // Safe fallback if model API is unavailable
      }

      // Do NOT call viewer.activateAR() automatically inside load:
      // Mobile browsers & Google Lens Custom Tabs crash or block AR without a direct user tap.
      setArError('');
    };

    const parsePosition = (el) => {
      const raw = el.getAttribute('position');
      if (!raw) return null;
      const parts = raw.split(/\s+/).map(Number);
      if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
      return { x: parts[0], y: parts[1], z: parts[2] };
    };

    const handleCollision = () => {
      setCollisionDetected(true);
      if (collisionTimeoutRef.current) clearTimeout(collisionTimeoutRef.current);
      collisionTimeoutRef.current = setTimeout(() => setCollisionDetected(false), 2000);
    };

    const handleTracking = (event) => {
      if (event.detail?.status !== 'tracking') return;
      const myPos = parsePosition(viewer);
      if (!myPos) return;
      const others = document.querySelectorAll('model-viewer[ar]');
      others.forEach((other) => {
        if (other === viewer) return;
        const otherPos = parsePosition(other);
        if (otherPos && calculate3DDistance(myPos, otherPos) < 0.5) {
          handleCollision();
        }
      });
    };

    const handleArStatus = (event) => {
      const status = event.detail?.status;
      if (status === 'session-started') {
        setArError('');
        viewer.addEventListener('ar-tracking', handleTracking);
      } else if (status === 'failed') {
        setArError(
          'AR session could not start. Try opening this page in Chrome or updating Google Play Services for AR.'
        );
      } else if (status === 'not-presenting') {
        viewer.removeEventListener('ar-tracking', handleTracking);
      }
    };

    viewer.addEventListener('load', handleLoad);
    viewer.addEventListener('ar-status', handleArStatus);

    return () => {
      viewer.removeEventListener('load', handleLoad);
      viewer.removeEventListener('ar-status', handleArStatus);
      viewer.removeEventListener('ar-tracking', handleTracking);
      if (collisionTimeoutRef.current) clearTimeout(collisionTimeoutRef.current);
    };
  }, [item.id, autoActivateAr]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Detect when external Google Scene Viewer opens and immediately bounces back (<4s)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && lastArTapRef.current > 0) {
        const elapsed = Date.now() - lastArTapRef.current;
        lastArTapRef.current = 0;
        if (elapsed > 250 && elapsed < 4000) {
          setArError(
            'Google Scene Viewer closed immediately. Update "Google" and "Google Play Services for AR" on the Play Store, or test on your production Vercel URL (make sure Deployment Protection is off on preview links).'
          );
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const handleVariantChange = (e) => {
    const value = e.target.value;
    setSelectedVariant(value);
    if (viewerRef.current) {
      viewerRef.current.variantName = value === 'default' ? null : value;
    }
  };

  const handleApplyTint = (tint) => {
    setSelectedTint(tint.id);
    const viewer = viewerRef.current;
    if (!viewer?.model?.materials) return;

    viewer.model.materials.forEach((mat, idx) => {
      if (!mat.pbrMetallicRoughness?.setBaseColorFactor) return;
      if (!tint.hex) {
        const orig = originalColorsRef.current.get(idx);
        if (orig) mat.pbrMetallicRoughness.setBaseColorFactor(orig);
      } else {
        const orig = originalColorsRef.current.get(idx) || [1, 1, 1, 1];
        const [r, g, b] = hexToRgbaArray(tint.hex);
        // Subtle blend preserves textures and shading depth
        const blended = [
          orig[0] * 0.35 + r * 0.65,
          orig[1] * 0.35 + g * 0.65,
          orig[2] * 0.35 + b * 0.65,
          orig[3] ?? 1,
        ];
        mat.pbrMetallicRoughness.setBaseColorFactor(blended);
      }
    });
  };

  const handleSnapshot = async () => {
    const viewer = viewerRef.current;
    if (!viewer || capturing) return;
    setCapturing(true);
    try {
      const blob = await viewer.toBlob({ mimeType: 'image/png' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.slug || item.name.toLowerCase().replace(/\s+/g, '-')}-3d.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Fallback safely if WebGL snapshot is blocked
    } finally {
      setCapturing(false);
    }
  };

  const handleAnnotationClick = (annotation) => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.cameraOrbit = annotation.orbit;
    viewer.cameraTarget = annotation.target;
  };

  const toggleFullscreen = async () => {
    const target = containerRef.current;
    if (!target) return;
    try {
      if (!document.fullscreenElement) {
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen permission errors
    }
  };

  const handleLaunchAr = () => {
    if (viewerRef.current && arSupported) {
      viewerRef.current.activateAR();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border ${
        collisionDetected
          ? 'border-red-500 ring-2 ring-red-500/40'
          : 'border-slate-200 dark:border-slate-800'
      } ${lightingPreset.bgClass} transition-colors ${className}`}
    >
      {/* Loading Overlay */}
      {!isLoaded && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-100/90 dark:bg-slate-900/90">
          {item.imageSrc && (
            <img
              src={item.imageSrc}
              alt={item.name}
              className="h-32 w-32 object-contain opacity-60 animate-pulse"
            />
          )}
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-blue-600 animate-ping" />
            Loading 3D model...
          </div>
        </div>
      )}

      <model-viewer
        key={item.id}
        ref={viewerRef}
        src={absoluteModelUrl}
        {...(absoluteIosUrl ? { 'ios-src': absoluteIosUrl } : {})}
        poster={item.imageSrc}
        alt={`Interactive 3D model of ${item.name}`}
        ar
        ar-modes="webxr scene-viewer quick-look"
        ar-placement="floor"
        ar-scale="auto"
        camera-controls
        shadow-intensity={lightingPreset.shadowIntensity}
        shadow-softness={lightingPreset.shadowSoftness}
        exposure={lightingPreset.exposure}
        {...(autoRotate ? { 'auto-rotate': '' } : {})}
        touch-action="pan-y"
        loading="eager"
      >
        <button
          slot="ar-button"
          type="button"
          onClick={() => {
            setArError('');
            lastArTapRef.current = Date.now();
          }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-blue-700 active:scale-95 transition-all cursor-pointer"
        >
          <Box className="h-4 w-4" />
          View in your space
        </button>

        {showAnnotations &&
          item.annotations?.map((ann) => (
            <button
              key={ann.slot}
              type="button"
              className="ar-hotspot"
              slot={ann.slot}
              data-position={ann.position}
              data-normal={ann.normal}
              data-orbit={ann.orbit}
              data-target={ann.target}
              data-visibility-attribute="visible"
              onClick={() => handleAnnotationClick(ann)}
            >
              <span className="ar-hotspot-dot" />
              {ann.title}
            </button>
          ))}
      </model-viewer>

      {/* Top badges */}
      {!compact && (
        <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur dark:border-slate-700/80 dark:bg-slate-900/85 dark:text-slate-200">
            3D Interactive
          </span>
          {item.iOSSrc && (
            <span className="rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 backdrop-blur dark:border-emerald-800/80 dark:bg-emerald-950/80 dark:text-emerald-300">
              GLB + USDZ
            </span>
          )}
        </div>
      )}

      {/* Dimensions Overlay Badge */}
      {showDimensions && item.dimensions && (
        <div className="pointer-events-none absolute left-3 bottom-14 z-20 rounded-xl border border-blue-200 bg-white/95 px-3 py-2 text-xs shadow-md backdrop-blur dark:border-blue-800 dark:bg-slate-900/95">
          <p className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-400">
            <Ruler className="h-3.5 w-3.5" />
            Real-World Scale
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-800 dark:text-slate-200">
            {item.dimensions}
          </p>
        </div>
      )}

      {/* Right vertical toolbar */}
      <div className={`absolute right-3 ${compact ? 'top-14' : 'top-3'} z-20 flex flex-col gap-1.5`}>
        {!compact && item.annotations?.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAnnotations((prev) => !prev)}
            title="Toggle product annotations"
            aria-label="Toggle product annotations"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur transition-colors ${
              showAnnotations
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200/80 bg-white/90 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200'
            }`}
          >
            <Info className="h-4 w-4" />
          </button>
        )}

        {!compact && (
          <>
            <button
              type="button"
              onClick={() => setShowToolbarPanel((prev) => !prev)}
              title="Lighting & finish presets"
              aria-label="Lighting and material finish presets"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur transition-colors ${
                showToolbarPanel
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200/80 bg-white/90 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200'
              }`}
            >
              <Palette className="h-4 w-4" />
            </button>

            {item.dimensions && (
              <button
                type="button"
                onClick={() => setShowDimensions((prev) => !prev)}
                title="Show dimensions overlay"
                aria-label="Toggle dimensions overlay"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur transition-colors ${
                  showDimensions
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200/80 bg-white/90 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200'
                }`}
              >
                <Ruler className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleSnapshot}
              disabled={!isLoaded || capturing}
              title="Download PNG snapshot"
              aria-label="Download 3D snapshot"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white/90 text-slate-700 backdrop-blur hover:bg-white disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200 transition-colors"
            >
              <Camera className="h-4 w-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          title={autoRotate ? 'Pause rotation' : 'Resume auto-rotate'}
          aria-label="Toggle auto-rotate"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur transition-colors ${
            autoRotate
              ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
              : 'border-slate-200/80 bg-white/90 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200'
          }`}
        >
          <RotateCw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-label="Toggle fullscreen"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white/90 text-slate-700 backdrop-blur hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200 transition-colors"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => setShowHelp(true)}
          title="Navigation help"
          aria-label="Show orbit navigation help"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white/90 text-slate-700 backdrop-blur hover:bg-white dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200 transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>

      {/* Expandable Lighting & Material Tint Panel */}
      {showToolbarPanel && !compact && (
        <div className="absolute right-14 top-3 z-20 w-60 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <Sun className="h-3 w-3" />
              Lighting
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {LIGHTING_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedLighting(preset.id)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                    selectedLighting === preset.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <Palette className="h-3 w-3" />
              Finish Tint
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {MATERIAL_TINTS.map((tint) => (
                <button
                  key={tint.id}
                  type="button"
                  title={tint.label}
                  aria-label={`Apply ${tint.label} finish tint`}
                  onClick={() => handleApplyTint(tint)}
                  style={{ background: tint.swatch }}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    selectedTint === tint.id
                      ? 'scale-110 border-blue-600 ring-2 ring-blue-500/40'
                      : 'border-slate-300 hover:scale-105 dark:border-slate-600'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Embedded glTF Variant Selector (placed below badges to never overlap AR button) */}
      {!compact && variants.length > 0 && (
        <div className="absolute left-3 top-11 z-20">
          <label className="sr-only" htmlFor={`variant-${item.id}`}>
            Material variant
          </label>
          <select
            id={`variant-${item.id}`}
            value={selectedVariant}
            onChange={handleVariantChange}
            className="rounded-lg border border-slate-300 bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-sm backdrop-blur focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200"
          >
            <option value="default">Default finish</option>
            {variants.map((variant) => (
              <option key={variant} value={variant}>
                {variant}
              </option>
            ))}
          </select>
        </div>
      )}

      {arError && (
        <div className="absolute bottom-16 left-3 right-3 z-30 rounded-xl border border-red-200 bg-red-50/95 px-3 py-2 text-center text-xs font-medium text-red-800 shadow-lg backdrop-blur dark:border-red-900 dark:bg-red-950/95 dark:text-red-200">
          {arError}
        </div>
      )}

      {!arSupported && !compact && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/95 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300">
          {typeof window !== 'undefined' && window.location.protocol !== 'https:'
            ? 'AR requires HTTPS (deploy on Vercel to launch on mobile)'
            : 'Open on an AR-capable iOS or Android device to place in room'}
        </div>
      )}

      {collisionDetected && (
        <div className="absolute bottom-14 left-1/2 z-30 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white shadow-lg">
          <AlertTriangle className="h-3.5 w-3.5" />
          Collision detected (&lt; 0.5m)
        </div>
      )}

      {showHelp && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label="Close help"
              className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <h4 className="font-display text-sm font-bold uppercase tracking-wide text-slate-900 dark:text-white">
              Orbit Navigation
            </h4>
            <dl className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between gap-3">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">Rotate</dt>
                <dd className="text-right">1-finger drag / Left-click drag</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">Pan</dt>
                <dd className="text-right">2-finger drag / Right-click / Shift + drag</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">Zoom</dt>
                <dd className="text-right">Pinch / Scroll wheel / Ctrl + drag</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">Focus / Reset</dt>
                <dd className="text-right">Double-click object or background</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
