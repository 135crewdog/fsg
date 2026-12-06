// The ground the game gives JSBSim: terrain sources, and the patch of one that follows the airplane.
// New in FSG, milestone 1 (docs/milestones/1.md, "The ground: a height patch that follows the airplane").
//
// The method is FlightGear's: its flight model asks a small "ground cache" kept round the airplane, refilled
// as the airplane moves, and does not start until the scenery near the start has loaded. Here the cache is
// FDM's height grid (jsbsim/host/grid_ground.cpp), and the game replaces it with a new patch cut from the
// same posts the picture is drawn from, so what is seen is what is hit.
//
// A terrain source is the world's ground as square-posted heights: post (row, column) stands `post` metres
// times row north and times column east of the world's origin, the same posts whatever patch they are cut
// into. That is what makes a swap invisible: the ground under a wheel is the same numbers before and after.
//   source.post                               metres between posts
//   source.heights(row0, column0, rows, columns)   Float64Array of rows * columns heights in feet above sea
//                                             level, row by row; or null if that ground has not loaded yet
//   source.water(row, column)                 true if the post is sea or lake, as the map has it
// Two more, which a source may leave out (milestone 4, docs/milestones/4.md, pull request 3):
//   source.first                              metres north and east of the origin that post (0, 0) stands:
//                                             Hawaii's posts are the middles of their squares, half a post off
//   source.waters(row0, column0, rows, columns)    Uint8Array of the posts' water, 1 or 0, row by row
import { groundGrid } from './world.js';

/** Posts along each side of a patch, and how near its edge (in posts) the airplane may come before a new one is cut. */
export const PATCH_POSTS = 129;
export const PATCH_MARGIN = 32;

/** A terrain source from a height function of (north, east) in metres, feet above sea level; always loaded. */
export function sourceFrom(heightFt, { post = 10, water = () => false, first = 0 } = {}) {
  return {
    post,
    first,
    heights(row0, column0, rows, columns) {
      const out = new Float64Array(rows * columns);
      for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) out[r * columns + c] = heightFt(first + (row0 + r) * post, first + (column0 + c) * post);
      return out;
    },
    water: (row, column) => water(first + row * post, first + column * post),
  };
}

/** Level ground at one height: the test field. */
export const flatSource = (heightFt = 0) => sourceFrom(() => heightFt);

const FT = 0.3048;
/**
 * The test terrain, on 10 m posts like Hawaii's: the flat field round the origin, and things to hit.
 *   the sea        everything more than 3 km south of the runway: water at sea level
 *   a lake         400 m across, 2 km north and 1 km east of the numbers: water at sea level
 * Water is at sea level wherever it is: where the slope meets the sea, the coast is a cliff.
 *   a slope        from 5 km east of the numbers the ground rises to the east at 5 degrees, for 4 km
 *   a hill         1,000 ft high and 3 km across at its foot, 6 km north and 2 km east of the numbers
 *   a face         from 10 km north the ground rises to the north at 30 degrees, to 5,000 ft
 */
export const TEST_TERRAIN = {
  slope: { fromEast: 5000, toEast: 9000, degrees: 5 },
  hill: { north: 6000, east: 2000, radius: 1500, heightFt: 1000 },
  face: { fromNorth: 10000, degrees: 30, topFt: 5000 },
  lake: { north: 2000, east: 1000, radius: 200 },
  sea: { southOf: -3000 },
};
export function testTerrain() {
  const { slope, hill, face, lake, sea } = TEST_TERRAIN;
  const tan = (degrees) => Math.tan((degrees * Math.PI) / 180);
  const water = (north, east) => north < sea.southOf || Math.hypot(north - lake.north, east - lake.east) < lake.radius;
  const height = (north, east) => {
    if (water(north, east)) return 0;
    const onSlope = (Math.min(Math.max(east, slope.fromEast), slope.toEast) - slope.fromEast) * tan(slope.degrees) / FT;
    const fromHill = Math.hypot(north - hill.north, east - hill.east);
    const onHill = fromHill < hill.radius ? hill.heightFt * (1 - fromHill / hill.radius) : 0;
    const onFace = Math.min(Math.max(north - face.fromNorth, 0) * tan(face.degrees) / FT, face.topFt);
    return Math.max(onSlope, onHill, onFace);
  };
  return sourceFrom(height, { water });
}

/**
 * A patch of a source round a place: `posts` posts square, centred on the post nearest the place.
 * Returns null if the source has not loaded that ground. A patch carries its posts' water as the map has it
 * (`water`, 1 or 0), so the rules read water from the ground JSBSim has, never from a source that may have
 * let that ground go; `first` is the source's.
 */
export function cutPatch(source, north, east, posts = PATCH_POSTS) {
  const half = (posts - 1) / 2, first = source.first ?? 0;
  const row0 = Math.round((north - first) / source.post) - half, column0 = Math.round((east - first) / source.post) - half;
  const heights = source.heights(row0, column0, posts, posts);
  if (!heights) return null;
  let water = source.waters?.(row0, column0, posts, posts);
  if (!water) {
    water = new Uint8Array(posts * posts);
    for (let r = 0; r < posts; r++) for (let c = 0; c < posts; c++) if (source.water(row0 + r, column0 + c)) water[r * posts + c] = 1;
  }
  return { source, first, row0, column0, posts, heights, water, grid: groundGrid(first + row0 * source.post, first + column0 * source.post, source.post, posts, posts, heights) };
}

/** How many posts a place is inside a patch: the distance to its nearest edge, negative if outside. */
export function postsInside(patch, north, east) {
  const r = (north - patch.first) / patch.source.post - patch.row0, c = (east - patch.first) / patch.source.post - patch.column0, last = patch.posts - 1;
  return Math.min(r, last - r, c, last - c);
}

/**
 * The source's own ground height at a place, feet: the straight-line blend of the four posts round it, as JSBSim's
 * grid has it. Null if the source does not have that ground yet (a Hawaii tile not decoded: the page's camera,
 * src/hawaii.js, asks before its tiles are there).
 */
export function heightAt(source, north, east) {
  const first = source.first ?? 0;
  const r = (north - first) / source.post, c = (east - first) / source.post, r0 = Math.floor(r), c0 = Math.floor(c), u = r - r0, s = c - c0;
  const posts = source.heights(r0, c0, 2, 2);
  if (!posts) return null;
  const [h00, h01, h10, h11] = posts;
  const a = h00 + u * (h10 - h00), b = h01 + u * (h11 - h01);
  return a + s * (b - a);
}

/**
 * The slope of the ground in a patch at a place: feet of height for each foot north and each foot east,
 * measured `step` metres either side (kept inside the patch). From the patch, which is always there, not
 * from the source, which may not be.
 */
export function slopeIn(patch, north, east, step) {
  const { post } = patch.source, last = patch.posts - 1;
  const height = (n, e) => {
    const r = Math.min(Math.max((n - patch.first) / post - patch.row0, 0), last), c = Math.min(Math.max((e - patch.first) / post - patch.column0, 0), last);
    const r0 = Math.min(Math.floor(r), last - 1), c0 = Math.min(Math.floor(c), last - 1), u = r - r0, s = c - c0, h = patch.heights, w = patch.posts;
    const a = h[r0 * w + c0] + u * (h[(r0 + 1) * w + c0] - h[r0 * w + c0]), b = h[r0 * w + c0 + 1] + u * (h[(r0 + 1) * w + c0 + 1] - h[r0 * w + c0 + 1]);
    return a + s * (b - a);
  };
  const run = (2 * step) / FT;
  return { north: (height(north + step, east) - height(north - step, east)) / run, east: (height(north, east + step) - height(north, east - step)) / run };
}

/** True if the post nearest a place is water, as the source's map has it. */
export function waterAt(source, north, east) {
  const first = source.first ?? 0;
  return source.water(Math.round((north - first) / source.post), Math.round((east - first) / source.post));
}

/**
 * Water lies level. Hawaii's map of water comes from a survey of land cover whose coastline can sit a post
 * or two off the survey of heights, and on a sea cliff that is hundreds of feet up the face. So where the
 * four posts round a point differ in height by more than this times their spacing (about 17 degrees), the
 * ground there is land whatever the map says. Wings' rule and Wings' number (135crewdog/wings,
 * src/sim/hawaii.js, commit 6d689b7); the one place it is written, for the rules and for the picture.
 */
export const STEEP = 0.3;

/**
 * True if a place in a patch is water: the post nearest it is water on the map, and the ground round it
 * lies level (STEEP). From the patch, which is always there. A place outside the patch reads as its edge.
 */
export function waterIn(patch, north, east) {
  const { post } = patch.source, last = patch.posts - 1, w = patch.posts, h = patch.heights;
  const r = Math.min(Math.max((north - patch.first) / post - patch.row0, 0), last), c = Math.min(Math.max((east - patch.first) / post - patch.column0, 0), last);
  if (!patch.water[Math.round(r) * w + Math.round(c)]) return false;
  const r0 = Math.min(Math.floor(r), last - 1), c0 = Math.min(Math.floor(c), last - 1), k = r0 * w + c0;
  const low = Math.min(h[k], h[k + 1], h[k + w], h[k + w + 1]), high = Math.max(h[k], h[k + 1], h[k + w], h[k + w + 1]);
  return (high - low) * FT <= STEEP * post;
}
