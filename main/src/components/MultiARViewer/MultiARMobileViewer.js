import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import * as THREE from 'three';
import { ARButton } from 'three/examples/jsm/webxr/ARButton';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import './MultiARViewer.css';
import productItems from '../../data/ProductItems';

const MultiARMobileViewer = () => {
  const canvasRef = useRef(null);
  const location = useLocation();
  const itemSelectedIndex = useRef(0);
  
  const searchParams = new URLSearchParams(location.search);
  const idsParam = searchParams.get('ids');
  const wishlistIds = idsParam ? idsParam.split(',').map(id => parseInt(id, 10)) : [];
  const wishlist = wishlistIds.map(id => productItems.find(item => item.id === id)).filter(Boolean);

  useEffect(() => {
    if (wishlist.length === 0) return;

    let reticle, hitTestSource = null, hitTestSourceRequested = false;
    let scene, camera, renderer;
    
    const models = wishlist.map(item => item.modelSrc);
    const modelScaleFactor = wishlist.map(item => item.scale || 0.5);

    const items = [];
    const placedObjects = [];
    let selectedObject = null;

    let isDragging = false;
    let previousPointerPos = new THREE.Vector2();

    let initialTouchDistance = 0;
    let initialTouchAngle = 0;
    let initialScale = new THREE.Vector3();
    let initialRotationY = 0;

    let controller;

    const onWindowResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    };

    const init = () => {
      const canvas = canvasRef.current;
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(
        70,
        canvas.clientWidth / canvas.clientHeight,
        0.01,
        20
      );

      const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
      directionalLight.position.set(1, 1, 1).normalize();
      scene.add(directionalLight);

      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true
      });
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      renderer.xr.enabled = true;

      const arButton = ARButton.createButton(renderer, {
        requiredFeatures: ["hit-test"],
        optionalFeatures: ["dom-overlay"],
        domOverlay: { root: document.querySelector("#ar-overlay") }
      });
      document.body.appendChild(arButton);

      models.forEach((modelURL, index) => {
        const loader = new GLTFLoader();
        loader.load(modelURL, (glb) => {
          let model = glb.scene;
          model.visible = false;
          items[index] = model;
        });
      });

      controller = renderer.xr.getController(0);
      controller.addEventListener("select", onSelect);
      scene.add(controller);

      reticle = new THREE.Mesh(
        new THREE.RingGeometry(0.15, 0.2, 32).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      reticle.matrixAutoUpdate = false;
      reticle.visible = false;
      scene.add(reticle);

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("pointermove", onPointerMove);
      renderer.domElement.addEventListener("pointerup", onPointerUp);
      renderer.domElement.addEventListener("touchstart", onTouchStart, false);
      renderer.domElement.addEventListener("touchmove", onTouchMove, false);
      renderer.domElement.addEventListener("touchend", onTouchEnd, false);
      window.addEventListener("resize", onWindowResize);
    };

    const onSelect = () => {
      if (reticle.visible && items[itemSelectedIndex.current]) {
        const newModel = items[itemSelectedIndex.current].clone();
        newModel.visible = true;
        reticle.matrix.decompose(newModel.position, newModel.quaternion, newModel.scale);
        const scaleFactor = modelScaleFactor[itemSelectedIndex.current];
        newModel.scale.set(scaleFactor, scaleFactor, scaleFactor);
        scene.add(newModel);
        placedObjects.push(newModel);
        selectedObject = newModel;
      }
    };

    const onPointerDown = (event) => {
      event.preventDefault();
      const pointer = new THREE.Vector2();
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(placedObjects, true);

      if (intersects.length > 0) {
        let hit = intersects[0].object;
        // Traverse up to find the parent object that is in our placedObjects array
        while (hit.parent && !placedObjects.includes(hit)) {
          hit = hit.parent;
        }
        if (placedObjects.includes(hit)) {
            selectedObject = hit;
            isDragging = true;
            previousPointerPos.set(event.clientX, event.clientY);
        }
      } else {
        selectedObject = null;
        isDragging = false;
      }
    };

    const onPointerMove = (event) => {
      if (!isDragging || !selectedObject) return;
      const dx = event.clientX - previousPointerPos.x;
      const dy = event.clientY - previousPointerPos.y;
      selectedObject.position.x += dx * 0.001;
      selectedObject.position.z += dy * 0.001;
      previousPointerPos.set(event.clientX, event.clientY);
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onTouchStart = (event) => {
      if (event.touches.length === 2 && selectedObject) {
        initialTouchDistance = getDistance(event.touches[0], event.touches[1]);
        initialTouchAngle = getAngle(event.touches[0], event.touches[1]);
        initialScale.copy(selectedObject.scale);
        initialRotationY = selectedObject.rotation.y;
      }
    };

    const onTouchMove = (event) => {
      if (event.touches.length === 2 && selectedObject && initialTouchDistance) {
        const currentDistance = getDistance(event.touches[0], event.touches[1]);
        const currentAngle = getAngle(event.touches[0], event.touches[1]);
        const scaleFactor = currentDistance / initialTouchDistance;
        selectedObject.scale.set(
          initialScale.x * scaleFactor,
          initialScale.y * scaleFactor,
          initialScale.z * scaleFactor
        );
        const angleDiff = currentAngle - initialTouchAngle;
        selectedObject.rotation.y = initialRotationY + angleDiff;
      }
    };

    const onTouchEnd = (event) => {
      if (event.touches.length < 2) {
        initialTouchDistance = 0;
        initialTouchAngle = 0;
      }
    };

    const getDistance = (touch1, touch2) => {
      const dx = touch1.clientX - touch2.clientX;
      const dy = touch1.clientY - touch2.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const getAngle = (touch1, touch2) => {
      return Math.atan2(
        touch2.clientY - touch1.clientY,
        touch2.clientX - touch1.clientX
      );
    };

    const setupFurnitureSelection = () => {
      const furnitureSelection = document.getElementById('furnitureSelection');
      if (!furnitureSelection) return;
      furnitureSelection.innerHTML = ''; // Clear previous items
      models.forEach((model, index) => {
        const mv = document.createElement('model-viewer');
        mv.src = model;
        mv.id = `item${index}`;
        mv.setAttribute('alt', `Furniture item ${index}`);
        mv.setAttribute('camera-controls', '');
        mv.setAttribute('auto-rotate', '');
        mv.setAttribute('ar', '');
        mv.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
        mv.setAttribute('disable-zoom', '');

        mv.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          itemSelectedIndex.current = index;
          document.querySelectorAll('#furnitureSelection model-viewer').forEach(el => el.classList.remove('clicked'));
          e.target.classList.add("clicked");
        });
        furnitureSelection.appendChild(mv);
      });
    };

    const animate = () => {
      renderer.setAnimationLoop(render);
    };

    const render = (timestamp, frame) => {
      if (frame) {
        const referenceSpace = renderer.xr.getReferenceSpace();
        const session = renderer.xr.getSession();
        if (!hitTestSourceRequested) {
          session
            .requestReferenceSpace("viewer")
            .then((refSpace) => {
              session.requestHitTestSource({ space: refSpace })
              .then((source) => {
                hitTestSource = source;
              });
            });
          session.addEventListener("end", () => {
            hitTestSourceRequested = false;
            hitTestSource = null;
          });
          hitTestSourceRequested = true;
        }

        if (hitTestSource) {
          const hitTestResults = frame.getHitTestResults(hitTestSource);
          if (hitTestResults.length) {
            const hit = hitTestResults[0];
            reticle.visible = true;
            reticle.matrix.fromArray(hit.getPose(referenceSpace).transform.matrix);
          } else {
            reticle.visible = false;
          }
        }
      }
      renderer.render(scene, camera);
    };

    init();
    animate();

    return () => {
      // Cleanup logic here
      window.removeEventListener("resize", onWindowResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("touchstart", onTouchStart);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("touchend", onTouchEnd);
      if (controller) {
        controller.removeEventListener("select", onSelect);
      }
      const arButton = document.querySelector('#ar-overlay button');
      if (arButton && arButton.parentElement) {
        arButton.parentElement.removeChild(arButton);
      }
    };
  }, [location, wishlist]);

  useEffect(() => {
    if (wishlist.length > 0) {
        const nextButton = document.getElementById('next-model-button');
        const onNextModelClick = () => {
            itemSelectedIndex.current = (itemSelectedIndex.current + 1) % wishlist.length;
            const modelName = wishlist[itemSelectedIndex.current].name;
            nextButton.innerText = `Place: ${modelName}`;
        };

        if (nextButton) {
            nextButton.addEventListener('click', onNextModelClick);
            nextButton.innerText = `Place: ${wishlist[0].name}`;
        }

        return () => {
            if (nextButton) {
                nextButton.removeEventListener('click', onNextModelClick);
            }
        };
    }
  }, [wishlist]);

  return (
    <>
      <div id="ar-overlay">
        <button id="next-model-button" className="next-model-button">Next Model</button>
      </div>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100vh' }}></canvas>
    </>
  );
};

export default MultiARMobileViewer;
