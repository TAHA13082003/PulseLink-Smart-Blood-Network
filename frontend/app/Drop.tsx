"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
export default function Drop() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; } // CSS drop stays
    box.classList.add("gl");
    renderer.setSize(160, 200);
    box.appendChild(renderer.domElement);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 0.8, 0.1, 10);
    camera.position.z = 4;
    const points = Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI;
      return new THREE.Vector2(0.8 * Math.sin(t) * Math.sin(t / 2), Math.cos(t)); }).reverse();
    const geometry = new THREE.LatheGeometry(points, 48);
    const material = new THREE.MeshStandardMaterial({ color: 0xc4132f, roughness: 0.25 });
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(2, 2, 3);
    scene.add(new THREE.Mesh(geometry, material), light, new THREE.AmbientLight(0xffffff, 1));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const draw = (time: number) => {
      scene.children[0].position.y = still ? 0 : Math.sin(time / 700) * 0.08;
      renderer.render(scene, camera);
      if (!still) frame = requestAnimationFrame(draw);
    };
    draw(0);
    return () => { cancelAnimationFrame(frame); geometry.dispose(); material.dispose(); renderer.dispose(); renderer.domElement.remove(); box.classList.remove("gl"); };
  }, []);
  return <div ref={ref} className="drop" aria-hidden />;
}
