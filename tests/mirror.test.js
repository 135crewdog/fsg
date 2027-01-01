// What the airplane mirrors (milestone 6.5, pull request 3; #158), headless. New in FSG; the "done" lines are in
// docs/milestones/6.5.md, PR 3, written before it was built. Each airplane's materials mirror the drawn sky and take
// 0.0.56's fill light for their own colour, by replacing one line of three.js's shader (src/render/world.js,
// `lightAirplane`). This holds that line where the replacement expects it, so a new three.js that moves or rewrites
// it fails here, not silently on the phone. The pictures themselves (each airplane's paint and metal, the world
// unchanged pixel for pixel) were checked in Chromium and are on record in the plan; the phone is their test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { three } from './three.js';

const THREE = await three();
const { AIRPLANE_LIGHT, ENVIRONMENT_LIGHT, SHEEN_AFTER } = await import('../src/render/world.js');

test('three.js lights a surface from its environment by the one line the airplane\'s light replaces', () => {
  const chunk = THREE.ShaderChunk.lights_fragment_maps;
  assert.equal(chunk.split(ENVIRONMENT_LIGHT).length - 1, 1, 'the line, once, in lights_fragment_maps');
  // It stands among the light a surface takes from all round (RE_IndirectDiffuse), where the fill takes its place.
  const at = chunk.indexOf(ENVIRONMENT_LIGHT);
  assert.ok(chunk.lastIndexOf('#if defined( RE_IndirectDiffuse )', at) !== -1 && chunk.indexOf('#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )') > at,
    'inside the light from all round, before the reflections');
  // The standard material's shader names the chunk the airplane's materials swap.
  assert.ok(THREE.ShaderLib.standard.fragmentShader.includes('#include <lights_fragment_maps>'));
  assert.ok(THREE.REVISION === '187', `three.js r${THREE.REVISION}: check the line again on a new version`);
});

test('the fill in its place is three.js\'s own hemisphere light, worked out the same way', () => {
  // getHemisphereLightIrradiance: mix( groundColor, skyColor, 0.5 * dot( normal, direction ) + 0.5 ), the direction up.
  assert.ok(THREE.ShaderChunk.lights_pars_begin.includes('float hemiDiffuseWeight = 0.5 * dotNL + 0.5;'));
  assert.match(AIRPLANE_LIGHT, /^irradiance \+= mix\( fillBelow, fillAbove, 0\.5 \* inverseTransformDirection\( geometryNormal, viewMatrix \)\.y \+ 0\.5 \);$/);
});

test('the F-35A\'s sheen finds its place in three.js\'s shader: after the normal is known, before the light falls', () => {
  const shader = THREE.ShaderLib.standard.fragmentShader;
  assert.equal(shader.split(SHEEN_AFTER).length - 1, 1, 'the line it follows, once');
  const at = shader.indexOf(SHEEN_AFTER);
  assert.ok(shader.indexOf('#include <metalnessmap_fragment>') < at && at < shader.indexOf('#include <lights_physical_fragment>'));
  // What it reads: the way to the eye, and the roughness and metalness picture at the surface's place on it.
  assert.ok(shader.includes('varying vec3 vViewPosition;'));
  assert.ok(THREE.ShaderChunk.metalnessmap_fragment.includes('texture2D( metalnessMap, vMetalnessMapUv )'));
});
