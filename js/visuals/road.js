// Ohm Sweet Ohm — route défilante : la voiture reste au centre du studio, la chaussée passe dessous.
// 2026-12-01 ≈22:05 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Deux objets seulement (2 appels de rendu) : un plan dont le shader dessine la chaussée, la ligne
// centrale discontinue et les lignes de rive ; et, pendant la mission du col, quelques jalons à neige
// instanciés. Le marquage défile à la vitesse réelle de la voiture (2 unités de scène = 1 mètre) :
// c’est le repère de vitesse. Aucune texture, aucun fichier.
import * as THREE from 'three';

export const ROAD = Object.freeze({
  unitsPerMeter: 2,
  length: 96,            // unités de scène, centrée sur la voiture
  laneWidth: 7,          // 3,5 m
  // La voiture roule à droite : la ligne centrale passe à sa gauche (+Z), la rive droite à sa droite (−Z).
  centerZ: 3.5, rightEdgeZ: -3.5, leftEdgeZ: 10.5,
  dashPeriod: 24, dashLength: 6,   // 3 m de trait, 9 m de vide
  poleSpacing: 40, poles: 4,
});

/** Position longitudinale d’un jalon (index, décalage accumulé) ramenée dans la fenêtre visible. */
export function polePosition(index, offset, { poleSpacing = ROAD.poleSpacing, poles = ROAD.poles } = {}) {
  const span = poles * poleSpacing;
  const x = ((index * poleSpacing + offset) % span + span) % span - span / 2;
  return { x, span };
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** Le décalage boucle sur un multiple commun du marquage et des jalons : aucun saut à la reprise. */
export const ROAD_WRAP = (() => { const span = ROAD.poles * ROAD.poleSpacing; return ROAD.dashPeriod * span / gcd(ROAD.dashPeriod, span); })();

export function createRoad() {
  const group = new THREE.Group(); group.name = 'Route défilante';
  const width = ROAD.leftEdgeZ - ROAD.rightEdgeZ + 3;
  const middle = (ROAD.leftEdgeZ + ROAD.rightEdgeZ) / 2;
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: {
      uOffset: { value: 0 }, uVis: { value: 0 }, uDark: { value: 0 }, uResolution: { value: new THREE.Vector2(1, 1) },
      uHalfLength: { value: ROAD.length / 2 }, uMiddle: { value: middle },
      uCenter: { value: ROAD.centerZ }, uRight: { value: ROAD.rightEdgeZ }, uLeft: { value: ROAD.leftEdgeZ },
      uPeriod: { value: ROAD.dashPeriod }, uDash: { value: ROAD.dashLength },
    },
    vertexShader: /* glsl */`
      uniform float uMiddle; varying vec2 vRoad;
      void main() {
        // Repère de la route : x le long de la chaussée, y = position latérale (Z de la scène).
        vRoad = vec2(position.x, uMiddle - position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uOffset, uVis, uDark, uHalfLength, uCenter, uRight, uLeft, uPeriod, uDash;
      uniform vec2 uResolution;
      varying vec2 vRoad;
      float line(float z, float at, float halfWidth) { return 1.0 - smoothstep(halfWidth, halfWidth + 0.06, abs(z - at)); }
      void main() {
        float x = vRoad.x, z = vRoad.y;
        // Fondu doux aux deux extrémités et sur les accotements : la route n’a pas de bord net.
        float along = 1.0 - smoothstep(uHalfLength * 0.45, uHalfLength, abs(x));
        // … ni de coupure au bord du cadre : elle s’efface avant d’atteindre les limites de l’image.
        vec2 screen = gl_FragCoord.xy / uResolution;
        along *= smoothstep(0.0, 0.16, screen.x) * (1.0 - smoothstep(0.84, 1.0, screen.x)) * smoothstep(0.0, 0.1, screen.y) * (1.0 - smoothstep(0.9, 1.0, screen.y));
        float across = smoothstep(uRight - 1.3, uRight - 0.5, z) * (1.0 - smoothstep(uLeft + 0.5, uLeft + 1.3, z));
        float dash = step(mod(x - uOffset, uPeriod), uDash) * line(z, uCenter, 0.085);
        float edges = max(line(z, uRight, 0.075), line(z, uLeft, 0.075));
        // Studio clair : chaussée et marquage plus sombres que le sol. Studio sombre : marquage clair.
        vec3 surface = mix(vec3(0.16, 0.20, 0.19), vec3(0.55, 0.68, 0.78), uDark);
        vec3 paint = mix(vec3(0.20, 0.25, 0.23), vec3(0.90, 0.96, 1.0), uDark);
        float surfaceAlpha = mix(0.055, 0.075, uDark) * across;
        float paintAlpha = max(dash * mix(0.30, 0.62, uDark), edges * mix(0.16, 0.36, uDark)) * across;
        float alpha = (surfaceAlpha + paintAlpha * (1.0 - surfaceAlpha)) * along * uVis;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(mix(surface, paint, paintAlpha / max(surfaceAlpha + paintAlpha, 0.0001)), alpha);
      }`,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(ROAD.length, width), material);
  surface.name = 'Chaussée et marquage';
  surface.rotation.x = -Math.PI / 2; surface.position.set(0, 0.0045, middle);
  surface.renderOrder = 1; surface.frustumCulled = false;
  surface.userData = { illustrativeAnnotation: true, description: 'Route schématique : elle défile à la vitesse simulée de la voiture.' };
  group.add(surface);

  // Jalons à neige des routes de col : orange, bandeau noir au sommet. Une seule géométrie instanciée,
  // plantée sur la rive droite (côté opposé à la caméra par défaut).
  const poleGeometry = new THREE.CylinderGeometry(0.055, 0.055, 2.6, 6, 4);
  poleGeometry.translate(0, 1.3, 0);
  const colors = new Float32Array(poleGeometry.attributes.position.count * 3), tint = new THREE.Color();
  for (let i = 0; i < poleGeometry.attributes.position.count; i++) {
    const y = poleGeometry.attributes.position.getY(i);
    tint.setHex(y > 2.2 || (y > 1.2 && y < 1.5) ? 0x1b1f1d : 0xff7a2f).toArray(colors, i * 3);
  }
  poleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const poleMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, toneMapped: false });
  const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, ROAD.poles);
  poles.name = 'Jalons à neige'; poles.frustumCulled = false; poles.visible = false; poles.castShadow = false;
  poles.userData = { illustrativeAnnotation: true };
  group.add(poles);
  group.visible = false;

  const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), rotation = new THREE.Quaternion(), eye = new THREE.Vector3();
  let offset = 0;
  return {
    group, surface, poles, metrics: { drawCalls: 2, poles: ROAD.poles },
    get offset() { return offset; },
    /** speed en m/s ; visibility et poleVisibility de 0 à 1 ; dark : 0 studio clair, 1 studio sombre. */
    update({ dt = 0, speed = 0, running = true, visibility = 0, poleVisibility = 0, dark = 0, renderer = null, camera = null } = {}) {
      group.visible = visibility > 0.01;
      if (!group.visible) return;
      // La voiture avance vers −X : la route défile vers +X.
      if (running && dt > 0) offset = (offset + speed * ROAD.unitsPerMeter * dt) % ROAD_WRAP;
      material.uniforms.uOffset.value = offset;
      material.uniforms.uVis.value = visibility;
      material.uniforms.uDark.value = dark;
      renderer?.getDrawingBufferSize(material.uniforms.uResolution.value);
      poles.visible = poleVisibility > 0.01;
      if (!poles.visible) return;
      poleMaterial.opacity = visibility * poleVisibility;
      if (camera) group.worldToLocal(eye.copy(camera.position));
      for (let i = 0; i < ROAD.poles; i++) {
        const { x, span } = polePosition(i, offset);
        // Les jalons grandissent en entrant dans le cadre et rétrécissent en sortant : aucun saut visible.
        let grow = THREE.MathUtils.smoothstep(ROAD.length / 2 - Math.abs(x), 0, 14);
        position.set(x, 0, ROAD.rightEdgeZ - 0.9);
        // Jamais de jalon géant au premier plan : il s’efface quand la caméra s’en approche.
        if (camera) grow *= THREE.MathUtils.smoothstep(eye.distanceTo(position), 5, 9);
        scale.set(1, Math.max(grow, 0.001), 1);
        poles.setMatrixAt(i, matrix.compose(position, rotation, scale));
      }
      poles.instanceMatrix.needsUpdate = true;
    },
    dispose() { surface.geometry.dispose(); material.dispose(); poleGeometry.dispose(); poleMaterial.dispose(); },
  };
}
