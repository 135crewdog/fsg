// After 135crewdog/wings, src/render/world.js, commit 6d689b7 (milestone 4, pull request 6; until then FSG drew
// Wings 0.0.16's flat test field, which has left the app). Changed for FSG: the sky is up as soon as the page
// opens, and Hawaii and its runways are laid in it once they are on the device (`land`), since FSG's page
// draws the airplane behind the start screen while Hawaii downloads; and the haze's reach is exported for
// the camera (`FAR`), which FSG makes before the world.
//
// What is outside the airplane: the sky, the haze, the light, Hawaii and its
// runways. The sky is 135crewdog/rage's (src/render/world.js): a dome fading
// from a pale horizon to blue overhead, a mid-afternoon sun, and soft
// fair-weather cumulus painted on the dome, infinitely far, so nothing is
// ever flown through. The runways' paint is after 135crewdog/wings-v1.
//
// Not Wings': the light from the sky and the ground is an environment, not a HemisphereLight (#136; milestone
// 6's feel round 1). A full metal has no diffuse colour, so a HemisphereLight, which lights only that, left
// the KC-135R's silver black. The proven way (three.js's own examples, <model-viewer>, Blender's world
// lighting) is an environment map through PMREMGenerator, which lights paint and is mirrored by metal.
//
// What the airplane mirrors is the sky as drawn (#158; milestone 6.5, pull request 3): the environment above is
// Wings' fill light, a white dome as bright as the sun so that shaded sides can be seen, and mirrored it washed
// the paint out. Game engines take an object's light from all round and its reflections from separate places;
// three.js takes both from one environment, so the airplane's materials mirror the drawn sky and keep 0.0.56's
// fill for their own colour, by one line of three.js's shader (`lightAirplane`, below; docs/milestones/6.5.md).
//
// And a second scene under the same sky, with no land, for the menu's Airplane tab (`stage`; milestone 7.1, pull request 4).

import * as THREE from 'three';
import { createTerrain, NOISE_GLSL } from './terrain.js';

const HORIZON = 0xb9c7d6, ZENITH = 0x3f78c8;          // Rage's
const SUN = new THREE.Vector3(-3, 6, 4).normalize();  // the way to the sun: high in the south-west (x east, y up, z south)
const SUN_STRENGTH = 2.4;                               // the sun's light on a surface square to it
const ASPHALT = '#4a4d51';                             // the runways' paint (runwayTexture)
const HAZE = 80000;                                    // m (43 nm): the haze has hidden everything by here; it starts a fifth of the way out
/** How far the camera need see, metres: the haze has hidden everything by here. */
export const FAR = HAZE;

const skyFragment = `
  uniform vec3 horizon, zenith, sun;
  varying vec3 dir;
  ${NOISE_GLSL}
  // four octaves of noise: the cloud field
  float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03 + 7.1) + 0.125 * noise(p * 4.11 + 3.7) + 0.0625 * noise(p * 8.07 + 1.3); }
  #ifdef MIRROR
    uniform vec3 ground;
  #endif
  void main() {
    vec3 d = normalize(dir);
    #ifdef MIRROR
      if (d.y < 0.0) { gl_FragColor = vec4(ground, 1.0); return; }
    #endif
    float t = clamp(d.y * 2.2, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);
    vec3 sky = mix(horizon, zenith, t);
    // the sun: a disc, and a glow that also brightens the sky round it
    float s = max(dot(d, sun), 0.0);
    sky += vec3(1.0, 0.95, 0.85) * (0.35 * pow(s, 24.0) + 0.25 * pow(s, 200.0));
    sky = mix(sky, vec3(1.0, 0.98, 0.92), smoothstep(0.9993, 0.9997, s));
    // cumulus: the dome's direction laid onto a flat deck above, so the field
    // crowds toward the horizon the way a real deck does
    if (d.y > 0.0) {
      float n = fbm(d.xz / (d.y + 0.06) * 2.4);
      float cover = smoothstep(0.52, 0.68, n);                      // broken, mostly clear overhead
      float body = smoothstep(0.52, 0.85, n);                       // thicker where the cloud is deeper
      vec3 colour = mix(vec3(1.0, 0.99, 0.97), vec3(0.78, 0.80, 0.84), body);   // bright edges, shaded cores
      colour += vec3(0.08, 0.06, 0.03) * s * s;                     // warmer toward the sun
      sky = mix(sky, colour, cover * smoothstep(0.015, 0.10, d.y)); // fading into the haze at the horizon
    }
    #ifdef MIRROR
      // As light, not as a screen colour: what the airplane mirrors is the sky as it is drawn.
      sky = mix(sky / 12.92, pow((sky + 0.055) / 1.055, vec3(2.4)), step(0.04045, sky));
    #endif
    gl_FragColor = vec4(sky, 1.0);
  }`;

// The light from all round, as an environment: the same two colours at the same strength as the HemisphereLight
// it replaces (white from above, the ground's green from below, 2.4), so paint is lit as it was. A
// HemisphereLight's light on a surface is its colour times its strength over pi; an environment's is its colour
// times scene.environmentIntensity.
const SKY_LIGHT = 0xffffff, GROUND_LIGHT = 0x8a9a70, AMBIENT = 2.4;
function lightAllRound(scene, renderer) {
  const round = new THREE.Scene();
  round.add(new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { above: { value: new THREE.Color(SKY_LIGHT) }, below: { value: new THREE.Color(GROUND_LIGHT) } },
      vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 above, below; varying vec3 dir; void main() { gl_FragColor = vec4(dir.y > 0.0 ? above : below, 1.0); }',
    }),
  ));
  // Made on the graphics card, so made again if the phone takes the card's memory away and gives it back
  // (as the terrain's layers are, src/render/terrain.js): three.js does not remake it, and with no
  // HemisphereLight the airplane would be lit by the sun alone.
  let made = null;
  const make = () => {
    made?.dispose();
    const maker = new THREE.PMREMGenerator(renderer);
    made = maker.fromScene(round, 0, 1, 100);
    maker.dispose();
    scene.environment = made.texture;
  };
  scene.environmentIntensity = AMBIENT / Math.PI;
  make();
  renderer.domElement.addEventListener('webglcontextrestored', make);
}

// The sky the airplane mirrors: the drawn sky, without its sun, whose glint is the sun's own light; below the
// horizon, a runway as the game lights it (its paint in the sun and the fill). Made on the graphics card, so made
// again when the phone gives the card back, and each airplane material told of the new one.
const skyUniforms = () => ({ horizon: { value: new THREE.Color(HORIZON).convertLinearToSRGB() }, zenith: { value: new THREE.Color(ZENITH) }, sun: { value: SUN } });
function mirroredSky(renderer) {
  const round = new THREE.Scene();
  const lit = (SUN_STRENGTH * SUN.y + AMBIENT) / Math.PI;   // a level surface's light, over its colour
  round.add(new THREE.Mesh(
    new THREE.SphereGeometry(10, 64, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, defines: { MIRROR: '' },
      uniforms: { ...skyUniforms(), sun: { value: new THREE.Vector3(0, -1, 0) }, ground: { value: new THREE.Color(ASPHALT).multiplyScalar(lit) } },
      vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: skyFragment,
    }),
  ));
  const out = { texture: null, materials: new Set() };
  const make = () => {
    out.texture?.dispose();
    const maker = new THREE.PMREMGenerator(renderer);
    out.texture = maker.fromScene(round, 0, 1, 100).texture;
    maker.dispose();
    for (const material of out.materials) material.envMap = out.texture;
  };
  make();
  renderer.domElement.addEventListener('webglcontextrestored', make);
  return out;
}

// The one line of three.js's shader (r187, lights_fragment_maps) that lights a surface from its environment, and
// what an airplane's material has in its place: 0.0.56's HemisphereLight, worked out as three.js works one out
// (white above, the ground's green below, at AMBIENT; getHemisphereLightIrradiance).
export const ENVIRONMENT_LIGHT = 'iblIrradiance += getIBLIrradiance( geometryNormal );';
export const AIRPLANE_LIGHT = 'irradiance += mix( fillBelow, fillAbove, 0.5 * inverseTransformDirection( geometryNormal, viewMatrix ).y + 0.5 );';
// A coated canopy's sheen (the F-35A's; the owner's pick of 1 January 2027, "Living sheen"): the glass is its painted
// colour where a pane faces the eye, `mid` as it turns away and `edge` where it is seen nearly edge-on. Which texels are
// glass is in the model's own roughness and metalness picture: its red, which glTF leaves free there, is 0 on glass and
// 255 elsewhere. The colours are an airplane's settings (`sheen`, src/sim/aircraft/); an airplane without them has none.
export const SHEEN_AFTER = '#include <normal_fragment_maps>';
const SHEEN = `
  float sheenAway = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
  vec3 sheenColor = mix( mix( diffuseColor.rgb, sheenMid, smoothstep( 0.05, 0.4, sheenAway ) ), sheenEdge, smoothstep( 0.4, 0.8, sheenAway ) );
  diffuseColor.rgb = mix( sheenColor, diffuseColor.rgb, texture2D( metalnessMap, vMetalnessMapUv ).r );`;
const airplaneChunk = () => THREE.ShaderChunk.lights_fragment_maps.replace(ENVIRONMENT_LIGHT, AIRPLANE_LIGHT);

function canvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  return [c, c.getContext('2d')];
}

// A runway from above, its first end at the bottom: asphalt, edge lines,
// threshold bars, numbers and a dashed centreline.
function runwayTexture(renderer, runway) {
  const across = 256, along = 4096, [c, g] = canvas(across, along);
  const px = across / runway.width, py = along / runway.length;   // pixels per metre each way
  g.fillStyle = ASPHALT;
  g.fillRect(0, 0, across, along);
  g.fillStyle = '#e8e8e2';
  const edge = 1 * px;
  g.fillRect(2 * px, 0, edge, along);
  g.fillRect(across - 2 * px - edge, 0, edge, along);
  const end = (flip, number) => {
    g.save();
    if (flip) { g.translate(across, along); g.rotate(Math.PI); }
    // Seen from the approach: bars at the threshold, then the number.
    const bars = 8, gap = across / (bars * 2 + 3);
    for (let i = 0; i < bars; i++) {
      const x = gap * (1.5 + i * 2 + (i >= bars / 2 ? 1 : 0)) - gap / 2;
      g.fillRect(x, along - 50 * py, gap, 40 * py);
    }
    g.translate(across / 2, along - 75 * py);
    g.scale(1, (py / px) * 2.2);   // tall, the way runway numbers are painted
    g.font = `bold ${14 * px}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(number, 0, 0);
    g.restore();
  };
  end(false, runway.numbers[0]);
  end(true, runway.numbers[1]);
  for (let m = 130; m < runway.length - 130; m += 60) g.fillRect(across / 2 - 0.5 * px, m * py, 1 * px, 36 * py);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

// A runway lying on the ground from one end to the other. Drawn nudged toward
// the eye, so the paint and the ground under it don't shimmer.
function runwayMesh(renderer, way) {
  const [a, b] = way.ends;
  const length = Math.hypot(b.north - a.north, b.east - a.east);
  const along = [(b.east - a.east) / length, -(b.north - a.north) / length];   // three.js x, z
  const right = [-along[1], along[0]];
  const half = way.width / 2;
  // On the airfield's surface (height = a + b·north + c·east; every runway is level, so b and c are 0),
  // which is exactly the ground under it: the tiles hold the runway's height with no rounding.
  const [a0, bn, ce] = way.surface;
  const corner = (end, side) => {
    const east = end.east + right[0] * half * side, north = end.north - right[1] * half * side;
    return [east, a0 + bn * north + ce * east, -north];
  };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...corner(a, -1), ...corner(a, 1), ...corner(b, -1), ...corner(b, 1)], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const texture = runwayTexture(renderer, { width: way.width, length, numbers: way.ends.map((e) => e.ident) });
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map: texture, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }));
  mesh.renderOrder = 1;   // after the land
  return mesh;
}

/**
 * Builds the world into a scene: the sky now, and with land(hawaii) Hawaii
 * (src/hawaii.js's) and every runway in it. Returns { follow(camera), land(hawaii),
 * settled, far, terrain }: call follow each frame, so the sky and the land stay
 * round the camera; settled is true once all the ground round the camera is in
 * the picture (or there is no land yet).
 */
export function createWorld(scene, renderer) {
  scene.background = new THREE.Color(HORIZON);
  scene.fog = new THREE.Fog(HORIZON, HAZE / 5, HAZE);
  lightAllRound(scene, renderer);
  const sun = new THREE.DirectionalLight(0xffffff, SUN_STRENGTH);
  sun.position.copy(SUN);
  scene.add(sun);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(HAZE * 0.95, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      // The horizon in screen colours, as the haze on the ground is (src/render/terrain.js), so the
      // two meet with no line: the sky low down and the farthest ground are one colour.
      uniforms: skyUniforms(),
      vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: skyFragment,
    }),
  );
  sky.renderOrder = -4;
  scene.add(sky);

  const mirror = mirroredSky(renderer);
  const fillAbove = new THREE.Color(SKY_LIGHT).multiplyScalar(AMBIENT), fillBelow = new THREE.Color(GROUND_LIGHT).multiplyScalar(AMBIENT);
  const chunk = airplaneChunk();

  let terrain = null;
  return {
    /**
     * Lights an airplane's model (src/render/aircraft.js's, once loaded): each of its materials mirrors the drawn
     * sky and takes the fill for its own colour. The world's own surfaces keep the light from all round.
     * `sheen`, if the airplane's settings have one, is its coated glass's two colours, { mid, edge }.
     */
    lightAirplane(root, sheen = null) {
      root.traverse((part) => {
        const material = part.material;
        if (!material?.isMeshStandardMaterial || mirror.materials.has(material)) return;
        material.envMap = mirror.texture;
        material.envMapIntensity = 1;
        const coated = sheen && material.metalnessMap;
        material.onBeforeCompile = (shader) => {
          shader.uniforms.fillAbove = { value: fillAbove };
          shader.uniforms.fillBelow = { value: fillBelow };
          shader.fragmentShader = 'uniform vec3 fillAbove, fillBelow;\n' + shader.fragmentShader.replace('#include <lights_fragment_maps>', chunk);
          if (!coated) return;
          shader.uniforms.sheenMid = { value: new THREE.Color(sheen.mid) };
          shader.uniforms.sheenEdge = { value: new THREE.Color(sheen.edge) };
          shader.fragmentShader = 'uniform vec3 sheenMid, sheenEdge;\n' + shader.fragmentShader.replace(SHEEN_AFTER, SHEEN_AFTER + SHEEN);
        };
        material.customProgramCacheKey = () => (coated ? 'fsg-airplane-light-sheen' : 'fsg-airplane-light');
        material.needsUpdate = true;
        mirror.materials.add(material);
      });
    },
    /** An airplane is going (its `free`): its materials are no longer told of a new sky. */
    forgetAirplane(root) { root.traverse((part) => { mirror.materials.delete(part.material); }); },
    /**
     * A second scene under the same sky, sun and light, with no land in it: the menu's Airplane tab
     * (src/render/turntable.js). It shares what the graphics chip holds with the first, its haze too, so an airplane
     * moved between the two keeps its shaders. Returns { scene, follow(camera) }; call follow each frame drawn of it.
     */
    stage() {
      const bare = new THREE.Scene(), dome = sky.clone();
      Object.assign(bare, { background: scene.background, fog: scene.fog, environmentIntensity: scene.environmentIntensity });
      bare.add(dome, sun.clone());
      return { scene: bare, follow(camera) { dome.position.copy(camera.position); bare.environment = scene.environment; } };   // made again with the card's memory
    },
    /** Lays Hawaii and its runways under the sky, once. */
    land(hawaii) {
      if (terrain) return;
      terrain = createTerrain(scene, renderer, hawaii, SUN, scene.fog);
      for (const way of hawaii.index.runways) scene.add(runwayMesh(renderer, way));
    },
    follow(camera) {
      sky.position.copy(camera.position);
      terrain?.follow(camera);
    },
    get settled() { return terrain ? terrain.settled : true; },
    far: HAZE,   // the camera need see no farther
    get terrain() { return terrain; },
  };
}
