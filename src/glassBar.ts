/**
 * The bar at the top as a piece of liquid glass, drawn with WebGL after https://liquid-glass-studio.vercel.app. The rim bends the city
 * behind it like a thick lens, a little more for blue than for red, and catches the light on two opposite sides.
 * It is only for the glass look. The styles know it by `data-webgl` on the page.
 */
import { forgetGrounds, paintBackdrop, paintCity, type Part } from './scenery';

/** The scenery is painted in tiles this high, in points, a little before they come behind the bar. */
const TILE = 256;
const KEEP = 6;
/** Pixels to a point in a tile. More would be lost in the glass. */
const SHARP = 1.5;

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float density;
/* The tile behind the top of the bar and the one under it, and where the bar starts on the first. */
uniform sampler2D upper, lower;
uniform float start;
/* For each half of the curtain: where it starts, and how far it is squeezed. A squeeze of 0 means there is none. */
uniform vec4 curtain;
uniform vec2 cloth;
out vec4 color;

const float RADIUS = 26.;
/* How wide the bent rim is, how far it bends, and how strongly the glass slows light. */
const float THICK = 25., REACH = 34., INDEX = 1.5;
/* How much further blue bends than red. */
const float SPREAD = .2;
/* A smaller copy of the scenery stands in for a blur, for the softness of thick glass. */
const float BLUR = 1.;
const vec3 TINT = vec3(1., .5, .74);

vec3 velvet(float x) {
  float fold = fract(x / cloth.y);
  vec3 a = vec3(.525, .063, .184), b = vec3(.76, .122, .27), c = vec3(.933, .267, .408);
  vec3 lit = fold < .3 ? mix(a, b, fold / .3) : fold < .5 ? mix(b, c, (fold - .3) / .2) : fold < .72 ? mix(c, b, (fold - .5) / .22) : mix(b, a, (fold - .72) / .28);
  return mix(lit, vec3(.157, .024, .094), .4);
}

vec3 behind(vec2 p) {
  if (curtain.y > 0.) {
    float left = (p.x - curtain.x) / curtain.y, right = (p.x - curtain.z) / curtain.w;
    if (left < cloth.x) return velvet(left);
    if (right > 0.) return velvet(right);
  }
  float y = (p.y + start) / ${TILE}.;
  float x = clamp(p.x / size.x, 0., 1.);
  return y < 1. ? textureLod(upper, vec2(x, max(y, 0.)), BLUR).rgb : textureLod(lower, vec2(x, y - 1.), BLUR).rgb;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * density - gl_FragCoord.y) / density;
  vec2 q = p - size / 2.;
  /* From the line that the rounded corners turn about: its direction is the way out, and its length says how deep in the glass this is. */
  float radius = min(RADIUS, size.y / 2.);
  vec2 away = sign(q) * max(abs(q) - size / 2. + radius, 0.);
  float reach = length(away);
  float inside = clamp(.5 + (radius - reach) * density, 0., 1.);
  if (inside == 0.) { color = vec4(0.); return; }
  float depth = max(0., radius - reach);
  vec2 outward = away / max(reach, 1e-4);

  /* The surface curves down towards the rim, and light that comes through it there is turned towards the middle. */
  float slope = max(0., 1. - depth / THICK);
  float steep = pow(slope, 1.7);
  float enters = asin(steep);
  float leaves = asin(steep / INDEX);
  vec2 bend = -outward * tan(enters - leaves) * REACH;
  vec3 seen = slope > 0. ? vec3(behind(p + bend * (1. - SPREAD)).r, behind(p + bend).g, behind(p + bend * (1. + SPREAD)).b) : behind(p);

  /* Pink glass, thicker and so pinker towards the rim, and lighter in the middle so that the name is easy to read. */
  seen = mix(seen, TINT, .2 + .2 * slope * slope);
  seen = mix(seen, vec3(1., .93, .97), .26 * smoothstep(0., 16., depth));

  /* The steeper the surface, the more it mirrors. */
  seen = mix(seen, vec3(1.), .3 * pow(slope, 7.));
  /* A light from the upper left shows on that rim, and comes out again at the lower right. It fades along the straight sides. */
  float facing = dot(outward, normalize(vec2(-.5, -.86)));
  float along = .5 - .5 * q.x / (size.x / 2.) * sign(facing);
  float glare = (facing > 0. ? pow(facing, 1.4) : pow(-facing, 1.8) * .85) * mix(.35, 1., along * along);
  float line = smoothstep(1.5, .4, abs(depth - .7));
  seen += line * (.22 + .75 * glare) + glare * .3 * pow(slope, 4.);
  color = vec4(min(seen, 1.), 1.) * inside;
}`;

interface Tile { texture: WebGLTexture; whole: boolean }

export function layGlassBar(header: HTMLElement, path: HTMLElement, curtain: HTMLElement) {
  const { body } = document;
  const streets = path.firstElementChild as HTMLElement;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  header.prepend(canvas);
  const paper = document.createElement('canvas');
  const c = paper.getContext('2d')!;

  let at: Record<string, WebGLUniformLocation | null> = {};
  function setUp() {
    const program = gl!.createProgram()!;
    for (const [type, source] of [[gl!.VERTEX_SHADER, VERTEX], [gl!.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      gl!.attachShader(program, shader);
    }
    gl!.linkProgram(program);
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) return false;
    gl!.useProgram(program);
    at = Object.fromEntries(['size', 'density', 'upper', 'lower', 'start', 'curtain', 'cloth'].map((name) => [name, gl!.getUniformLocation(program, name)]));
    gl!.uniform1i(at.upper, 0);
    gl!.uniform1i(at.lower, 1);
    return true;
  }
  if (!setUp()) return canvas.remove();

  /** The tiles of the scenery by their number, counted from its top. */
  const tiles = new Map<number, Tile>();
  const forget = () => {
    for (const { texture } of tiles.values()) gl.deleteTexture(texture);
    tiles.clear();
  };
  let frame = 0;
  let later = 0;
  let waiting = false;
  let screen = '';
  let shape = '';
  let left = 0;

  function tileAt(index: number, isMap: boolean): Tile {
    const old = tiles.get(index);
    if (old?.whole) return old;
    const part: Part = { left, top: index * TILE, width: header.offsetWidth, height: TILE };
    const scale = Math.min(devicePixelRatio, SHARP);
    [paper.width, paper.height] = [Math.round(part.width * scale), TILE * scale];
    c.setTransform(paper.width / part.width, 0, 0, scale, 0, 0);
    c.fillStyle = '#ffc4dd';
    c.fillRect(0, 0, part.width, TILE);
    const whole = isMap ? paintCity(c, streets, part) : paintBackdrop(c, part);
    const texture = old?.texture ?? gl!.createTexture()!;
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, paper);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    const tile = { texture, whole };
    tiles.set(index, tile);
    return tile;
  }

  function draw() {
    frame = 0;
    if (body.dataset.look !== 'glass' || gl!.isContextLost()) return;
    const box = header.getBoundingClientRect();
    if (!box.width) return;
    const isMap = body.dataset.screen === 'map';
    const density = Math.min(devicePixelRatio, 2);
    const now = `${box.left} ${box.top} ${box.width} ${box.height} ${innerWidth} ${innerHeight} ${density}`;
    if (now !== shape || screen !== body.dataset.screen) {
      forget();
      [shape, screen, left] = [now, body.dataset.screen!, box.left];
      [canvas.width, canvas.height] = [Math.round(box.width * density), Math.round(box.height * density)];
      gl!.viewport(0, 0, canvas.width, canvas.height);
    }
    const top = isMap ? box.top - streets.getBoundingClientRect().top : box.top;
    const first = Math.floor(top / TILE);
    const upper = tileAt(first, isMap);
    const lower = tileAt(first + 1, isMap);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, upper.texture);
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, lower.texture);
    gl!.uniform2f(at.size, box.width, box.height);
    gl!.uniform1f(at.density, canvas.height / box.height);
    gl!.uniform1f(at.start, top - first * TILE);
    const halves = curtain.hidden ? [] : [...curtain.children].map((half) => ({ box: half.getBoundingClientRect(), width: (half as HTMLElement).offsetWidth }));
    if (halves.length) {
      const [l, r] = halves;
      gl!.uniform4f(at.curtain, l.box.left - box.left, l.box.width / l.width, r.box.left - box.left, r.box.width / r.width);
      gl!.uniform2f(at.cloth, l.width, Math.min(84, Math.max(44, innerWidth * 0.09)));
    } else gl!.uniform4f(at.curtain, 0, 0, 0, 0);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (halves.length) wake();

    // The next tiles are painted between frames, so that scrolling doesn't wait for them.
    clearTimeout(later);
    if (!isMap) {
      if (!upper.whole) later = window.setTimeout(wake, 150);
      return;
    }
    for (const index of [...tiles.keys()].sort((a, b) => Math.abs(b - first) - Math.abs(a - first)).slice(0, Math.max(0, tiles.size - KEEP))) {
      gl!.deleteTexture(tiles.get(index)!.texture);
      tiles.delete(index);
    }
    const missing = [first - 1, first + 2].find((index) => !tiles.has(index));
    if (missing !== undefined) spare(() => {
      waiting = false;
      if (body.dataset.screen !== 'map' || body.dataset.look !== 'glass' || gl!.isContextLost()) return;
      tileAt(missing, true);
      wake();
    });
    else if (!upper.whole || !lower.whole) later = window.setTimeout(wake, 150);
  }
  /** Runs something in the time left over between frames. Safari can't tell when that is. */
  function spare(run: () => void) {
    if (waiting) return;
    waiting = true;
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 250 });
    else setTimeout(run, 30);
  }
  function wake() {
    frame ||= requestAnimationFrame(draw);
  }

  path.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  new ResizeObserver(wake).observe(header);
  new MutationObserver(wake).observe(body, { attributeFilter: ['data-screen', 'data-look'] });
  new MutationObserver(wake).observe(curtain, { attributeFilter: ['hidden'] });
  new MutationObserver(() => {
    forgetGrounds();
    forget();
    wake();
  }).observe(streets, { childList: true });
  // A phone can take the graphics away from a page in the background.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    delete document.documentElement.dataset.webgl;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    tiles.clear();
    shape = '';
    if (!setUp()) return;
    document.documentElement.dataset.webgl = '';
    wake();
  });
  document.documentElement.dataset.webgl = '';
  wake();
}
