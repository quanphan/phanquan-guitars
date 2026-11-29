import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import {
  Box3,
  ClampToEdgeWrapping,
  Color,
  LinearSRGBColorSpace,
  MeshPhysicalMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
} from "three";
import {
  GUITAR_3D_SLOTS,
  GUITAR_PREVIEW_STUDIO,
  assignMeshesToSlots,
  frameGuitarCamera,
  guitar3dMaterialSignature,
} from "../../data/wizardGuitar3d.js";

const WOOD_SLOTS = new Set(["body", "top", "neck", "fretboard", "headstock"]);
const COLOR_MAPS = new Set(["map"]);

function applyFramedCamera(camera, controls, object, side, viewport) {
  const box = new Box3().setFromObject(object);
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const framed = frameGuitarCamera({
    width: viewport.width,
    height: viewport.height,
    fovDeg: camera.fov,
    size,
    side,
  });
  camera.position.set(
    center.x + framed.direction[0] * framed.distance,
    center.y + framed.direction[1] * framed.distance,
    center.z + framed.direction[2] * framed.distance,
  );
  camera.near = Math.max(framed.distance / 80, 0.05);
  camera.far = framed.distance * 10;
  camera.updateProjectionMatrix();
  if (controls) {
    controls.target.copy(center);
    controls.minDistance = framed.minDistance;
    controls.maxDistance = framed.maxDistance;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.84;
    controls.update();
  } else {
    camera.lookAt(center);
  }
}

function useTextureMap(urls) {
  const [textures, setTextures] = useState({});
  const key = JSON.stringify(urls || {});
  useEffect(() => {
    let cancelled = false;
    const loader = new TextureLoader();
    const next = {};
    const pending = [];
    const entries = Object.entries(urls || {}).filter(([, url]) => Boolean(url));
    for (const [slotKey, url] of entries) {
      pending.push(
        new Promise((resolve) => {
          loader.load(
            url,
            (texture) => {
              texture.wrapS = ClampToEdgeWrapping;
              texture.wrapT = ClampToEdgeWrapping;
              texture.colorSpace = COLOR_MAPS.has(slotKey) ? SRGBColorSpace : LinearSRGBColorSpace;
              texture.anisotropy = 4;
              next[slotKey] = texture;
              resolve();
            },
            undefined,
            () => resolve(),
          );
        }),
      );
    }
    Promise.all(pending).then(() => {
      if (!cancelled) setTextures(next);
    });
    return () => {
      cancelled = true;
      for (const texture of Object.values(next)) {
        texture.dispose?.();
      }
    };
  }, [key]);
  return textures;
}

function collectMapUrls(materials) {
  const urls = {};
  for (const slot of GUITAR_3D_SLOTS) {
    const maps = materials?.[slot]?.maps;
    if (!maps) continue;
    for (const [mapKey, url] of Object.entries(maps)) {
      if (url) urls[`${slot}:${mapKey}`] = url;
    }
  }
  return urls;
}

function toPhysical(source) {
  const mat = new MeshPhysicalMaterial();
  if (!source) return mat;
  if (source.color) mat.color.copy(source.color);
  mat.map = source.map || null;
  mat.normalMap = source.normalMap || null;
  mat.roughnessMap = source.roughnessMap || null;
  mat.metalnessMap = source.metalnessMap || null;
  mat.aoMap = source.aoMap || null;
  mat.metalness = typeof source.metalness === "number" ? source.metalness : 0;
  mat.roughness = typeof source.roughness === "number" ? source.roughness : 0.45;
  mat.envMapIntensity = source.envMapIntensity ?? 0.85;
  return mat;
}

function applyIntent(material, slot, materials, textures) {
  const intent = materials?.[slot];
  const finish = materials?.finish;
  if (WOOD_SLOTS.has(slot)) {
    const tint = intent?.tint || "";
    material.vertexColors = false;
    if (intent?.replaceAlbedo) {
      material.map = null;
      if (tint) material.color = new Color(tint);
    } else if (intent?.maps?.map) {
      const tex = textures[`${slot}:map`] || null;
      material.map = tex;
      if (tex) {
        const repeat = Array.isArray(intent.uvRepeat) ? intent.uvRepeat : [1, 1];
        tex.repeat.set(repeat[0] || 1, repeat[1] || 1);
        const wrap = intent.wrap === "repeat" ? RepeatWrapping : ClampToEdgeWrapping;
        tex.wrapS = wrap;
        tex.wrapT = wrap;
        tex.needsUpdate = true;
      }
      material.color = new Color(tint || "#ffffff");
    } else if (tint) {
      material.map = null;
      material.color = new Color(tint);
    }
    if (intent?.maps?.normalMap) {
      material.normalMap = textures[`${slot}:normalMap`] || material.normalMap;
    }
    if (finish?.sheenPreset) {
      material.roughness = finish.sheenPreset.roughness;
      material.clearcoat = finish.sheenPreset.clearcoat;
      material.clearcoatRoughness = finish.sheenPreset.clearcoatRoughness;
      material.metalness = 0;
    }
    if (typeof intent?.metalness === "number") material.metalness = intent.metalness;
    material.needsUpdate = true;
    return;
  }
  if (intent?.applied && intent.maps) {
    if (intent.maps.map) material.map = textures[`${slot}:map`] || material.map;
    if (intent.maps.normalMap) material.normalMap = textures[`${slot}:normalMap`] || material.normalMap;
    if (intent.maps.roughnessMap) {
      material.roughnessMap = textures[`${slot}:roughnessMap`] || material.roughnessMap;
    }
    if (intent.maps.metalnessMap) {
      material.metalnessMap = textures[`${slot}:metalnessMap`] || material.metalnessMap;
    }
    if (intent.maps.aoMap) material.aoMap = textures[`${slot}:aoMap`] || material.aoMap;
  }
  if (intent?.applied) {
    if (intent.color && /^#/i.test(intent.color)) material.color = new Color(intent.color);
    if (typeof intent.metalness === "number") material.metalness = intent.metalness;
    if (typeof intent.roughness === "number") material.roughness = intent.roughness;
  }
  material.needsUpdate = true;
}

function GuitarModel({ model, materials, side, resetNonce, landscape }) {
  const { camera, controls, size, invalidate } = useThree();
  const gltf = useGLTF(model.url);
  const textures = useTextureMap(collectMapUrls(materials));
  const signature = guitar3dMaterialSignature(materials);
  const clone = useMemo(() => gltf.scene.clone(true), [gltf.scene]);

  useLayoutEffect(() => {
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);
    const unscaled = new Box3().setFromObject(clone);
    const meshSize = unscaled.getSize(new Vector3());
    const longest = Math.max(meshSize.x, meshSize.y, meshSize.z, 0.0001);
    clone.scale.setScalar(1.7 / longest);
    clone.rotation.z = landscape ? -Math.PI / 2 : 0;
    clone.updateMatrixWorld(true);
    const framed = new Box3().setFromObject(clone);
    clone.position.sub(framed.getCenter(new Vector3()));
    clone.updateMatrixWorld(true);
    applyFramedCamera(camera, controls, clone, side, size);
    invalidate();
  }, [clone, camera, controls, side, landscape, resetNonce, size.width, size.height, invalidate]);

  useLayoutEffect(() => {
    const names = [];
    clone.traverse((child) => {
      if (child.isMesh) names.push(child.name);
    });
    const assigned = assignMeshesToSlots(names, model.meshes);
    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = false;
      child.receiveShadow = false;
      const slot = GUITAR_3D_SLOTS.find((key) => assigned[key].includes(child.name));
      if (!slot) return;
      const next = toPhysical(Array.isArray(child.material) ? child.material[0] : child.material);
      applyIntent(next, slot, materials, textures);
      child.material = next;
    });
    invalidate();
  }, [clone, model.meshes, materials, textures, signature, invalidate]);

  return <primitive object={clone} />;
}

function StudioLights() {
  return (
    <>
      <hemisphereLight args={["#fff6ea", "#8a8176", 0.85]} />
      <directionalLight position={[2.2, 3.4, 2.4]} intensity={1.15} color="#fff8ee" />
      <directionalLight position={[-2.4, 1.2, 1.1]} intensity={0.42} color="#c9d4e8" />
      <directionalLight position={[0.1, 1.8, -2.2]} intensity={0.38} color="#ffe8c8" />
    </>
  );
}

export default function Guitar3dCanvas({ scene, side, landscape = false, onResetReady }) {
  const controlsRef = useRef(null);
  const [resetNonce, setResetNonce] = useState(0);

  useEffect(() => {
    onResetReady?.(() => setResetNonce((value) => value + 1));
    return () => onResetReady?.(null);
  }, [onResetReady]);

  return (
    <Canvas
      className="absolute inset-0 h-full w-full touch-none"
      dpr={[1, 1.5]}
      frameloop="demand"
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "default",
        failIfMajorPerformanceCaveat: false,
      }}
      camera={{ fov: 32, position: [0.7, 0.2, 3.4], near: 0.05, far: 40 }}
      onCreated={({ gl }) => {
        gl.setClearColor(GUITAR_PREVIEW_STUDIO, 1);
      }}
    >
      <color attach="background" args={[GUITAR_PREVIEW_STUDIO]} />
      <StudioLights />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={0.6}
        maxDistance={12}
        minPolarAngle={Math.PI * 0.16}
        maxPolarAngle={Math.PI * 0.84}
        rotateSpeed={0.72}
        zoomSpeed={0.7}
      />
      <GuitarModel
        key={scene.model.url}
        model={scene.model}
        materials={scene.materials}
        side={side}
        landscape={landscape}
        resetNonce={resetNonce}
      />
    </Canvas>
  );
}
