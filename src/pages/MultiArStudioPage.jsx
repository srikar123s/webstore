import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ARButton } from 'three/examples/jsm/webxr/ARButton.js';
import {
  ArrowLeft,
  Plus,
  Trash2,
  RotateCcw,
  AlertTriangle,
  Box,
  Move,
  Loader2,
  Camera,
  Share2,
  Save,
  Ruler,
} from 'lucide-react';
import { productItems } from '../../shared/products';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { encodeSceneLayout, decodeSceneLayout } from '../utils/sceneSerializer';

const COLLISION_THRESHOLD_METERS = 0.5;
const SAVED_SCENE_KEY = 'ar-webstore-saved-scene';

export default function MultiArStudioPage() {
  const [searchParams] = useSearchParams();
  const { wishlist } = useWishlist();
  const { showToast } = useToast();

  const canvasWrapRef = useRef(null);
  const arOverlayRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const templatesRef = useRef(new Map());
  const placedRef = useRef([]);
  const selectedRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const floorPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const loaderRef = useRef(null);
  const initializedSceneRef = useRef(false);
  const showBoundsRef = useRef(false);

  const [xrSupported, setXrSupported] = useState(false);
  const [loadingModelId, setLoadingModelId] = useState(null);
  const [placedSummary, setPlacedSummary] = useState([]);
  const [selectedUid, setSelectedUid] = useState(null);
  const [collisionDetected, setCollisionDetected] = useState(false);
  const [selectedScale, setSelectedScale] = useState(1);
  const [selectedRotationDeg, setSelectedRotationDeg] = useState(0);
  const [showBounds, setShowBounds] = useState(false);

  const activeCatalog = useMemo(() => {
    const idsParam = searchParams.get('ids');
    if (idsParam) {
      const ids = idsParam
        .split(',')
        .map((id) => Number.parseInt(id, 10))
        .filter(Number.isInteger);
      const matched = ids
        .map((id) => productItems.find((item) => item.id === id))
        .filter(Boolean);
      if (matched.length > 0) return matched;
    }
    if (wishlist.length > 0) return wishlist;
    return productItems;
  }, [searchParams, wishlist]);

  const checkCollisions = useCallback(() => {
    const objs = placedRef.current;
    let found = false;
    for (let i = 0; i < objs.length; i++) {
      for (let j = i + 1; j < objs.length; j++) {
        const dist = objs[i].position.distanceTo(objs[j].position);
        if (dist < COLLISION_THRESHOLD_METERS) {
          found = true;
          break;
        }
      }
      if (found) break;
    }
    setCollisionDetected(found);
  }, []);

  const syncSummary = useCallback(() => {
    setPlacedSummary(
      placedRef.current.map((obj) => ({
        uid: obj.userData.uid,
        productId: obj.userData.productId,
        name: obj.userData.name,
      }))
    );
    checkCollisions();
  }, [checkCollisions]);

  const selectObject = useCallback((obj) => {
    if (selectedRef.current?.userData?.ring) {
      selectedRef.current.userData.ring.visible = false;
    }
    selectedRef.current = obj || null;
    if (obj) {
      if (obj.userData.ring) obj.userData.ring.visible = true;
      setSelectedUid(obj.userData.uid);
      setSelectedScale(Number((obj.userData.scaleMultiplier || 1).toFixed(2)));
      setSelectedRotationDeg(Math.round(THREE.MathUtils.radToDeg(obj.rotation.y) % 360));
    } else {
      setSelectedUid(null);
    }
  }, []);

  const placeModelOnScene = useCallback(
    async (item, options = {}) => {
      const { position = null, scaleMultiplier = 1, rotDeg = 0, silent = false, isCancelled = null } = options;
      const scene = sceneRef.current;
      if (!scene) return;

      const instantiate = (gltfScene) => {
        if (isCancelled?.() || sceneRef.current !== scene) return;
        const wrapper = new THREE.Group();
        const model = gltfScene.clone(true);

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const baseScale = (item.scale || 0.85) / maxDim;
        model.scale.setScalar(baseScale * scaleMultiplier);

        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= scaledBox.min.y;

        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        wrapper.add(model);

        // Bounding box helper for real-world scale overlay
        const boundsHelper = new THREE.BoxHelper(model, 0x3498db);
        boundsHelper.visible = showBoundsRef.current;
        wrapper.add(boundsHelper);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.5, 48).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x3498db, side: THREE.DoubleSide })
        );
        ring.position.y = 0.005;
        ring.visible = false;
        wrapper.add(ring);

        if (position) {
          wrapper.position.copy(position);
        } else {
          const idx = placedRef.current.length;
          const offsetX = ((idx % 3) - 1) * 1.15;
          const offsetZ = Math.floor(idx / 3) * -1.1;
          wrapper.position.set(offsetX, 0, offsetZ);
        }

        wrapper.rotation.y = THREE.MathUtils.degToRad(rotDeg);

        const uid = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        wrapper.userData = {
          uid,
          productId: item.id,
          name: item.name,
          modelGroup: model,
          baseScale,
          scaleMultiplier,
          ring,
          boundsHelper,
        };

        scene.add(wrapper);
        placedRef.current.push(wrapper);
        selectObject(wrapper);
        syncSummary();
      };

      if (templatesRef.current.has(item.id)) {
        instantiate(templatesRef.current.get(item.id));
        return;
      }

      setLoadingModelId(item.id);
      try {
        const loader = loaderRef.current || new GLTFLoader();
        loaderRef.current = loader;
        const gltf = await loader.loadAsync(item.modelSrc);
        templatesRef.current.set(item.id, gltf.scene);
        instantiate(gltf.scene);
        if (!silent) showToast(`Placed ${item.name}`, 'success', 2000);
      } catch (err) {
        console.error('Failed to load GLB model:', err);
        showToast(`Could not load ${item.name} 3D model`, 'error');
      } finally {
        setLoadingModelId(null);
      }
    },
    [selectObject, showToast, syncSummary]
  );

  // Sync bounding box helper visibility across all placed models
  useEffect(() => {
    showBoundsRef.current = showBounds;
    placedRef.current.forEach((obj) => {
      if (obj.userData.boundsHelper) {
        obj.userData.boundsHelper.visible = showBounds;
        if (showBounds) obj.userData.boundsHelper.update();
      }
    });
  }, [showBounds]);

  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe3e8ed);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.05, 40);
    camera.position.set(2.8, 2.2, 3.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.xr.enabled = true;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 1.2;
    controls.maxDistance = 10;
    controls.target.set(0, 0.4, 0);
    controls.update();
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.15));

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(4, 7, 5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    scene.add(dirLight);

    const grid = new THREE.GridHelper(10, 20, 0xcbd5e1, 0xe2e8f0);
    scene.add(grid);

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.19, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x3498db })
    );
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);

    let hitTestSource = null;
    let hitTestSourceRequested = false;
    let arButtonEl = null;

    if (navigator.xr?.isSessionSupported) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((supported) => {
          setXrSupported(supported);
          if (supported && arOverlayRef.current) {
            arButtonEl = ARButton.createButton(renderer, {
              requiredFeatures: ['hit-test'],
              optionalFeatures: ['dom-overlay'],
              domOverlay: { root: arOverlayRef.current },
            });
            arButtonEl.style.position = 'static';
            arButtonEl.style.margin = '0';
            arOverlayRef.current.appendChild(arButtonEl);
          }
        })
        .catch(() => setXrSupported(false));
    }

    const controller = renderer.xr.getController(0);
    const onXrSelect = () => {
      if (reticle.visible && activeCatalog.length > 0) {
        const pos = new THREE.Vector3();
        reticle.matrix.decompose(pos, new THREE.Quaternion(), new THREE.Vector3());
        placeModelOnScene(activeCatalog[0], { position: pos });
      }
    };
    controller.addEventListener('select', onXrSelect);
    scene.add(controller);

    const onSessionStart = () => {
      grid.visible = false;
      scene.background = null;
    };
    const onSessionEnd = () => {
      grid.visible = true;
      scene.background = new THREE.Color(0xe3e8ed);
      hitTestSourceRequested = false;
      hitTestSource = null;
      reticle.visible = false;
    };
    renderer.xr.addEventListener('sessionstart', onSessionStart);
    renderer.xr.addEventListener('sessionend', onSessionEnd);

    let dragging = false;
    let initialTouchDist = 0;
    let initialTouchAngle = 0;
    let initialScaleMult = 1;
    let initialRotY = 0;

    const getPointerNdc = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      return new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };

    const onPointerDown = (e) => {
      if (renderer.xr.isPresenting || e.button !== 0) return;
      const raycaster = raycasterRef.current;
      raycaster.setFromCamera(getPointerNdc(e), camera);
      const intersects = raycaster.intersectObjects(placedRef.current, true);
      if (intersects.length > 0) {
        let target = intersects[0].object;
        while (target.parent && !placedRef.current.includes(target)) {
          target = target.parent;
        }
        if (placedRef.current.includes(target)) {
          selectObject(target);
          dragging = true;
          controls.enabled = false;
        }
      }
    };

    const onPointerMove = (e) => {
      if (!dragging || !selectedRef.current) return;
      const raycaster = raycasterRef.current;
      raycaster.setFromCamera(getPointerNdc(e), camera);
      const intersection = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlaneRef.current, intersection)) {
        selectedRef.current.position.x = THREE.MathUtils.clamp(intersection.x, -4.5, 4.5);
        selectedRef.current.position.z = THREE.MathUtils.clamp(intersection.z, -4.5, 4.5);
        if (selectedRef.current.userData.boundsHelper?.visible) {
          selectedRef.current.userData.boundsHelper.update();
        }
        checkCollisions();
      }
    };

    const onPointerUp = () => {
      if (dragging) {
        dragging = false;
        controls.enabled = true;
      }
    };

    const getTouchDistance = (t1, t2) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const getTouchAngle = (t1, t2) =>
      Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX);

    const onTouchStart = (e) => {
      if (e.touches.length === 2 && selectedRef.current) {
        initialTouchDist = getTouchDistance(e.touches[0], e.touches[1]);
        initialTouchAngle = getTouchAngle(e.touches[0], e.touches[1]);
        initialScaleMult = selectedRef.current.userData.scaleMultiplier || 1;
        initialRotY = selectedRef.current.rotation.y;
      }
    };

    const onTouchMove = (e) => {
      if (e.touches.length === 2 && selectedRef.current && initialTouchDist > 0) {
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        const angle = getTouchAngle(e.touches[0], e.touches[1]);
        const nextScale = THREE.MathUtils.clamp(
          initialScaleMult * (dist / initialTouchDist),
          0.4,
          2.0
        );
        const obj = selectedRef.current;
        obj.userData.scaleMultiplier = nextScale;
        obj.userData.modelGroup.scale.setScalar(obj.userData.baseScale * nextScale);
        obj.rotation.y = initialRotY + (angle - initialTouchAngle);
        if (obj.userData.boundsHelper?.visible) obj.userData.boundsHelper.update();
        setSelectedScale(Number(nextScale.toFixed(2)));
        setSelectedRotationDeg(Math.round(THREE.MathUtils.radToDeg(obj.rotation.y) % 360));
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('resize', onResize);

    renderer.setAnimationLoop((_timestamp, frame) => {
      if (frame) {
        const referenceSpace = renderer.xr.getReferenceSpace();
        const session = renderer.xr.getSession();
        if (session && !hitTestSourceRequested) {
          session.requestReferenceSpace('viewer').then((refSpace) => {
            session.requestHitTestSource({ space: refSpace }).then((source) => {
              hitTestSource = source;
            });
          });
          hitTestSourceRequested = true;
        }
        if (hitTestSource && referenceSpace) {
          const hits = frame.getHitTestResults(hitTestSource);
          if (hits.length > 0) {
            reticle.visible = true;
            reticle.matrix.fromArray(hits[0].getPose(referenceSpace).transform.matrix);
          } else {
            reticle.visible = false;
          }
        }
      }
      controls.update();
      renderer.render(scene, camera);
    });

    let disposed = false;

    // Hydrate from shared ?scene=... URL, saved localStorage layout, or first item
    if (!initializedSceneRef.current) {
      initializedSceneRef.current = true;
      const sceneParam = searchParams.get('scene');
      const savedEncoded = (() => {
        try {
          return localStorage.getItem(SAVED_SCENE_KEY);
        } catch {
          return null;
        }
      })();
      const entries = decodeSceneLayout(sceneParam || savedEncoded || '');
      if (entries.length > 0) {
        entries.forEach((entry) => {
          const prod = productItems.find((p) => p.id === entry.productId);
          if (prod) {
            placeModelOnScene(prod, {
              position: new THREE.Vector3(entry.x, 0, entry.z),
              scaleMultiplier: entry.scale,
              rotDeg: entry.rotDeg,
              silent: true,
              isCancelled: () => disposed,
            });
          }
        });
      } else if (activeCatalog.length > 0) {
        placeModelOnScene(activeCatalog[0], {
          position: new THREE.Vector3(0, 0, 0),
          silent: true,
          isCancelled: () => disposed,
        });
      }
    }

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      controller.removeEventListener('select', onXrSelect);
      renderer.xr.removeEventListener('sessionstart', onSessionStart);
      renderer.xr.removeEventListener('sessionend', onSessionEnd);
      if (arButtonEl && arButtonEl.parentElement) {
        arButtonEl.parentElement.removeChild(arButtonEl);
      }
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      placedRef.current = [];
      selectedRef.current = null;
      initializedSceneRef.current = false;
    };
  }, [activeCatalog, checkCollisions, placeModelOnScene, searchParams, selectObject]);

  const serializeCurrentScene = () =>
    encodeSceneLayout(
      placedRef.current.map((obj) => ({
        productId: obj.userData.productId,
        x: obj.position.x,
        z: obj.position.z,
        scale: obj.userData.scaleMultiplier || 1,
        rotDeg: THREE.MathUtils.radToDeg(obj.rotation.y),
      }))
    );

  const handleSaveLayout = () => {
    const encoded = serializeCurrentScene();
    try {
      if (encoded) {
        localStorage.setItem(SAVED_SCENE_KEY, encoded);
        showToast('Room layout saved locally', 'success');
      } else {
        localStorage.removeItem(SAVED_SCENE_KEY);
        showToast('Cleared saved room layout', 'info');
      }
    } catch {
      showToast('Could not save layout', 'error');
    }
  };

  const handleShareLayout = async () => {
    const encoded = serializeCurrentScene();
    if (!encoded) {
      showToast('Place at least one item before sharing', 'info');
      return;
    }
    const shareUrl = `${window.location.origin}/multi-ar-mobile?scene=${encodeURIComponent(encoded)}`;
    window.history.replaceState({}, '', `/multi-ar-mobile?scene=${encodeURIComponent(encoded)}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable room link copied!', 'success');
    } catch {
      showToast('Link updated in address bar', 'info');
    }
  };

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    try {
      renderer.render(sceneRef.current, cameraRef.current);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `ar-room-layout-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Room snapshot downloaded', 'success');
    } catch {
      showToast('Could not capture snapshot', 'error');
    }
  };

  const handleScaleChange = (val) => {
    const num = Number(val);
    setSelectedScale(num);
    const obj = selectedRef.current;
    if (obj) {
      obj.userData.scaleMultiplier = num;
      obj.userData.modelGroup.scale.setScalar(obj.userData.baseScale * num);
      if (obj.userData.boundsHelper?.visible) obj.userData.boundsHelper.update();
      checkCollisions();
    }
  };

  const handleRotationChange = (val) => {
    const deg = Number(val);
    setSelectedRotationDeg(deg);
    const obj = selectedRef.current;
    if (obj) {
      obj.rotation.y = THREE.MathUtils.degToRad(deg);
      if (obj.userData.boundsHelper?.visible) obj.userData.boundsHelper.update();
    }
  };

  const handleDeleteSelected = () => {
    const obj = selectedRef.current;
    const scene = sceneRef.current;
    if (!obj || !scene) return;
    scene.remove(obj);
    placedRef.current = placedRef.current.filter((p) => p !== obj);
    selectObject(placedRef.current[placedRef.current.length - 1] || null);
    syncSummary();
  };

  const handleClearAll = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    placedRef.current.forEach((obj) => scene.remove(obj));
    placedRef.current = [];
    selectObject(null);
    try {
      localStorage.removeItem(SAVED_SCENE_KEY);
    } catch {
      // ignore
    }
    window.history.replaceState({}, '', '/multi-ar-mobile');
    syncSummary();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Catalog
          </Link>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            3D Room &amp; Multi-AR Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Arrange multiple products, toggle scale boxes, capture PNG snapshots, or share a live room link.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" ref={arOverlayRef}>
          <button
            type="button"
            onClick={() => setShowBounds((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              showBounds
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            Bounds
          </button>
          <button
            type="button"
            onClick={handleSnapshot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Camera className="h-3.5 w-3.5" />
            Snapshot
          </button>
          <button
            type="button"
            onClick={handleSaveLayout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={handleShareLayout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Room
          </button>
          {placedSummary.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-9 space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm dark:border-slate-800">
            <div ref={canvasWrapRef} className="h-[520px] sm:h-[580px] w-full cursor-grab active:cursor-grabbing" />

            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur">
                <Box className="h-3.5 w-3.5 text-blue-600" />
                {xrSupported ? 'WebXR AR Ready' : 'Interactive 3D Floor Preview'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur">
                <Move className="h-3.5 w-3.5" />
                Drag objects to move · Orbit empty space
              </span>
            </div>

            {loadingModelId && (
              <div className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-slate-700 shadow">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                Loading 3D model...
              </div>
            )}

            {collisionDetected && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg">
                <AlertTriangle className="h-3.5 w-3.5" />
                Objects are closer than 0.5m — adjust spacing
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Add Item to Room
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
              {activeCatalog.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={loadingModelId === item.id}
                  onClick={() => placeModelOnScene(item)}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-2 text-left hover:border-blue-400 hover:bg-blue-50/40 disabled:opacity-60 dark:border-slate-800 dark:hover:border-blue-700 dark:hover:bg-blue-950/30 transition-colors"
                >
                  <img
                    src={item.imageSrc}
                    alt={item.name}
                    className="h-10 w-10 rounded-lg bg-slate-100 object-contain p-1 dark:bg-slate-800"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.category}</p>
                  </div>
                  <Plus className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Selected Object
              </h2>
              {selectedUid && (
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              )}
            </div>

            {selectedUid ? (
              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1 text-slate-600 dark:text-slate-400">
                    <label htmlFor="studio-scale">Scale</label>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedScale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="studio-scale"
                    type="range"
                    min="0.4"
                    max="2"
                    step="0.05"
                    value={selectedScale}
                    onChange={(e) => handleScaleChange(e.target.value)}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-slate-600 dark:text-slate-400">
                    <label htmlFor="studio-rotate">Rotation</label>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedRotationDeg}°
                    </span>
                  </div>
                  <input
                    id="studio-rotate"
                    type="range"
                    min="-180"
                    max="180"
                    step="5"
                    value={selectedRotationDeg}
                    onChange={(e) => handleRotationChange(e.target.value)}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Click any placed object in the scene to move, scale, rotate, or remove it.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              In Scene ({placedSummary.length})
            </h2>
            {placedSummary.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                No items placed yet. Tap any product above.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {placedSummary.map((p) => (
                  <li key={p.uid}>
                    <button
                      type="button"
                      onClick={() => {
                        const obj = placedRef.current.find((o) => o.userData.uid === p.uid);
                        if (obj) selectObject(obj);
                      }}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left font-medium transition-colors ${
                        selectedUid === p.uid
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {p.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
