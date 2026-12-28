import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Subtle ambient WebGL champagne-gold dust & architectural depth plane.
 * Respects prefers-reduced-motion and cleans up all GPU resources on unmount.
 */
export function HeroAtmosphereCanvas() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let disposed = false;

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.z = 8;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      container.appendChild(renderer.domElement);

      // Minimal champagne-gold dust field catching architectural light
      const count = 110;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const material = new THREE.PointsMaterial({
        color: 0xc7a875,
        size: 0.045,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      // Thin wireframe architectural monolith frame
      const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.6, 3.8, 0.6));
      const frameMat = new THREE.LineBasicMaterial({
        color: 0xc7a875,
        transparent: true,
        opacity: 0.09,
      });
      const frameMesh = new THREE.LineSegments(frameGeo, frameMat);
      frameMesh.position.z = -1.5;
      scene.add(frameMesh);

      let targetX = 0;
      let targetY = 0;
      const onPointerMove = (e: PointerEvent) => {
        targetX = ((e.clientX / window.innerWidth) - 0.5) * 0.45;
        targetY = ((e.clientY / window.innerHeight) - 0.5) * 0.25;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      const render = () => {
        if (disposed || !renderer) return;
        const t = clock.getElapsedTime();
        points.rotation.y = t * 0.018 + targetX * 0.4;
        points.rotation.x = Math.sin(t * 0.04) * 0.04 + targetY * 0.3;
        frameMesh.rotation.y = THREE.MathUtils.lerp(frameMesh.rotation.y, targetX * 0.35 + Math.sin(t * 0.1) * 0.08, 0.04);
        frameMesh.rotation.x = THREE.MathUtils.lerp(frameMesh.rotation.x, targetY * 0.2, 0.04);
        renderer.render(scene, camera);
        frameId = requestAnimationFrame(render);
      };
      render();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        geometry.dispose();
        material.dispose();
        frameGeo.dispose();
        frameMat.dispose();
        renderer?.dispose();
        if (renderer?.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return undefined;
    }
  }, []);

  return <div ref={mountRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden="true" />;
}
