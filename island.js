import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-12, 12, 10, -10, 0.1, 150);
const renderer = new T.WebGLRenderer({ antialias: true });
document.querySelector("main").append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = T.PCFShadowMap;
const sun = new T.DirectionalLight(0xfff4dc, 2.18);
sun.position.set(-8, 17, 5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -16,
  right: 16,
  top: 16,
  bottom: -16,
  far: 46,
});
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.normalBias = 0.028;
sun.shadow.bias = -0.00025;
sun.shadow.radius = 3;
scene.add(sun, new T.HemisphereLight(0xfffaff, 0xb8cbff, 1.62));
let elevation,
  orbit = 0;
function moveCamera(x, z, dt) {
  const near = T.MathUtils.smoothstep;
  const corner = near(Math.abs(x), 3, 8) * near(Math.abs(z), 1, 6);
  const target = Math.sign(x * z) * corner * 0.105;
  orbit = T.MathUtils.damp(orbit, target, 5, dt);
  const distance = 38 * Math.cos(elevation);
  camera.position.set(
    distance * Math.sin(orbit),
    38 * Math.sin(elevation),
    distance * Math.cos(orbit),
  );
  camera.lookAt(0, 0, 0);
  camera.zoom = 1 - Math.abs(orbit) * 0.52;
  camera.updateProjectionMatrix();
}
export function resize() {
  const a = innerWidth / innerHeight,
    angle = Math.min(0.91, Math.max(0.73, 1.37 - a * 0.34)),
    touch = matchMedia("(any-pointer: coarse)").matches,
    boardHeight = touch
      ? Math.min(
          0.64,
          1 - (2 * (Math.max(48, innerHeight * 0.1) + 12)) / innerHeight,
        )
      : 0.686,
    h = Math.max(19 / a, (13 * Math.sin(angle)) / Math.max(0.48, boardHeight));
  elevation = angle;
  moveCamera(0, 0, 0);
  Object.assign(camera, {
    left: (-h * a) / 2,
    right: (h * a) / 2,
    top: h * 0.5,
    bottom: -h * 0.5,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.4 : 1.8));
  renderer.setSize(innerWidth, innerHeight);
  fitPad();
}
function fitPad() {
  const pad = document.querySelector("#controls").getBoundingClientRect();
  if (!pad.width) return;
  const w = innerWidth,
    h = innerHeight;
  const landscape = w > h;
  const right = landscape ? w - pad.left + 8 : 0;
  const bottom = landscape ? 0 : h - pad.top + 8;
  const top = landscape
    ? 0
    : document.querySelector(".scores").getBoundingClientRect().bottom + 10;
  const span = Math.max(
    camera.top * 2,
    (19 * h) / (w - right),
    (15 * Math.sin(elevation) * h) / (h - top - bottom),
  );
  const dx = right / 2,
    dy = (bottom - top) / 2;
  camera.left = ((-w / 2 + dx) * span) / h;
  camera.right = ((w / 2 + dx) * span) / h;
  camera.top = ((h / 2 - dy) * span) / h;
  camera.bottom = ((-h / 2 - dy) * span) / h;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener("resize", resize);
new ResizeObserver(resize).observe(document.querySelector("#controls"));
export const V = (...a) => new T.Vector3(...a);
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const mats = new Map(),
  sphere = new T.SphereGeometry(1, 28, 18),
  stone = new T.DodecahedronGeometry(1, 0),
  small = new T.SphereGeometry(1, 9, 6);
function material(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.66 }));
  return mats.get(c);
}
export function mesh(parent, geo, c, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material(c));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = false;
  parent.add(m);
  return m;
}
export function oval(p, c, x, y, z, w, h = w, d = w, g = sphere) {
  let m = mesh(p, g, c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
let seed = 18;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  pick = (a) => a[Math.floor(rnd() * a.length)];
const water = new T.ShaderMaterial({
  uniforms: {
    time: { value: 0 },
    deep: { value: new T.Color() },
    shallow: { value: new T.Color() },
  },
  vertexShader: `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
  fragmentShader: `
varying vec3 v; uniform float time;uniform vec3 deep,shallow;
vec2 hash(vec2 p){return fract(sin(vec2(dot(p,vec2(43.1,57.7)),dot(p,vec2(73.3,19.41))))*4562.4);}
void main(){vec2 p=v.xz;float t=time*.66;vec2 q=abs(p)-vec2(7.7,5.65);float d=length(max(q,0.))-2.18;
float wave=sin(p.x*3.+t+p.y*2.)*.05+cos(p.y*3.-t+p.x)*.058+sin(p.x*1.7+p.y*1.7+t)*.083;
float r=d+wave;vec3 col=mix(shallow,deep,smoothstep(-.65,5.4,r+wave*2.+.42*sin(p.x+p.y)));
vec2 u=p*vec2(.65,1.05)+wave*.56;float a=2.,b=2.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 off=vec2(float(i),float(j));vec2 x=off+.5+.38*sin(hash(floor(u)+off)*6.28+t*.54)-fract(u);float f=dot(x,x);b=min(b,max(a,f));a=min(a,f);}
col+=vec3(.12,.22,.19)*(.14+.7*exp(-14.*(b-a)))*(.35+.65*(1.-smoothstep(0.,4.,d)));
float foam=1.-smoothstep(.035,.1,abs(r-.16*sin(t*2.)));foam+=.45*(1.-smoothstep(.015,.06,abs(r-.46-.23*sin(t*2.-1.))))*max(0.,sin(p.x*2.+p.y+t));
col=mix(col,vec3(.89,1.,1.),clamp(foam,0.,1.));gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`,
});
const sea = mesh(scene, new T.PlaneGeometry(160, 160), water, 0, -0.95);
sea.rotation.x = -Math.PI / 2;
sea.castShadow = false;
const themes = [
  [
    "Palm Cove",
    0x0285c4,
    0x33e7da,
    0x90d83c,
    0x80cc34,
    0xffda82,
    0x249b45,
    0x70cf28,
  ],
  [
    "Coral Bay",
    0x4744be,
    0x39d1f8,
    0x4cdaa8,
    0x40cd9c,
    0xffb391,
    0xe84262,
    0xff9346,
  ],
  [
    "Sunset Isle",
    0x7335a4,
    0xff8e9e,
    0xf0b447,
    0xeaa43a,
    0xffdda1,
    0x9b46be,
    0xff68a2,
  ],
];
let land = group(scene);
function box(w, h, d, r, c, y) {
  return mesh(land, new RoundedBoxGeometry(w, h, d, 4, r), c, 0, y);
}
function batch(root) {
  const sets = new Map();
  root.updateMatrixWorld();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    g.deleteAttribute("uv");
    if (!sets.has(o.material)) sets.set(o.material, []);
    sets.get(o.material).push(g);
  });
  root.clear();
  for (const [mat, geos] of sets) mesh(root, mergeGeometries(geos), mat);
}
const windTime = { value: 0 };
const foliage = new Map();
function addBreeze(shader) {
  shader.uniforms.windTime = windTime;
  shader.vertexShader =
    `uniform float windTime; attribute vec2 bend;\n` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
    #include <begin_vertex>
    float phase = windTime*2.1 - position.x*.62 - position.z*.32;
    float gust = sin(phase) + .36*sin(phase*1.8 + bend.y);
    transformed.xz += vec2(.86,.42)*gust*bend.x;
    transformed.y += bend.x*(.75*sin(phase+bend.y) + .3*sin(phase*2.8));
  `,
    );
}
const leafDepth = new T.MeshDepthMaterial({
  depthPacking: T.RGBADepthPacking,
  side: T.DoubleSide,
});
leafDepth.onBeforeCompile = addBreeze;
function leaf(root, x, y, z, angle, length, width, rise, drop, color) {
  const pos = [],
    indices = [];
  for (let i = 0; i <= 12; i++) {
    const f = i / 12,
      w =
        width *
        Math.pow(Math.sin(Math.PI * f), 0.72) *
        (i === 8 || i === 10 ? 0.62 : 1);
    for (let side = -1; side <= 1; side++)
      pos.push(
        length * f,
        rise * f - drop * f * f - Math.abs(side) * w * 0.48,
        side * w,
      );
    if (i < 12)
      for (let j = 0; j < 2; j++) {
        let k = i * 3 + j;
        indices.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const bend = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const fraction = Math.floor(i / 3) / 12;
    bend.push(length * 0.135 * fraction ** 1.65, angle);
  }
  g.setAttribute("bend", new T.Float32BufferAttribute(bend, 2));
  if (!foliage.has(color)) {
    const mat = material(color).clone();
    mat.side = T.DoubleSide;
    mat.onBeforeCompile = addBreeze;
    foliage.set(color, mat);
  }
  mesh(root, g, foliage.get(color), x, y, z).rotation.y = angle;
}
export function island(n) {
  for (let m of land.children) m.geometry.dispose();
  land.clear();
  seed = 11;
  const [name, d, s, grass, lawn, sand, dark, light] = themes[n];
  water.uniforms.deep.value.set(d);
  water.uniforms.shallow.value.set(s);
  box(19.7, 1.28, 15.6, 0.63, sand, -1.02);
  box(18.2, 0.69, 14.18, 0.32, 0xbd773d, -0.56);
  box(17.84, 0.57, 13.83, 0.28, dark, -0.32);
  box(17.5, 0.39, 13.5, 0.19, grass, -0.204);
  const tile = new T.BoxGeometry(1, 0.06, 1);
  for (let i = -8; i <= 8; i++)
    for (let j = -6; j <= 6; j++)
      mesh(land, tile, (i + j) % 2 ? grass : lawn, i, -0.03, j);
  function bush(x, z, size, flowers) {
    let p = group(land, x, -0.37, z);
    p.scale.setScalar(size);
    for (let i = 0; i < 10; i++)
      leaf(
        p,
        0,
        0,
        0,
        i * 2.4,
        0.36 + rnd() * 0.47,
        0.12 + rnd() * 0.15,
        0.78 + rnd() * 0.8,
        0.65,
        pick([dark, light, 0x13884c, 0x4abb3e]),
      );
    if (flowers) {
      let c = pick([0xff4879, 0xff7236, 0xffe532, 0xfff9dd]);
      for (let j = 0; j < 5; j++) {
        let a = j * Math.PI * 0.4;
        oval(
          p,
          c,
          0.15 * Math.cos(a),
          0.57 + 0.09 * Math.sin(a),
          0.13 * Math.sin(a),
          0.139,
          0.1,
          0.13,
          small,
        );
      }
      oval(p, 0xffbf0b, 0, 0.69, 0.01, 0.11, 0.1, 0.1, small);
    }
  }
  function palm(x, z, k, lean) {
    let p = group(land, x, -0.4, z);
    p.scale.setScalar(k);
    for (let i = 0; i < 12; i++) {
      let r = 0.26 - i * 0.009;
      mesh(
        p,
        new T.CylinderGeometry(r, r * 0.87, 0.314, 9),
        i % 2 ? 0xad5a28 : 0xc77734,
        (lean * i * i) / 155,
        0.14 + i * 0.255,
        0,
      ).rotation.z = (-lean * i) / 20;
    }
    for (let i = 0; i < 12; i++)
      leaf(
        p,
        lean * 0.85,
        3.06,
        0,
        i * 2.4 + rnd() * 0.34,
        i < 7 ? 2.24 : 1.68,
        0.44,
        i < 7 ? 1.6 : 2.7,
        2.25,
        i < 7 ? pick([dark, 0x158c4c, dark]) : pick([light, light, 0x9bd321]),
      );
    for (let i = -1; i < 2; i++)
      oval(
        p,
        0x80411e,
        lean * 0.85 + i * 0.25,
        2.9 + rnd() * 0.18,
        0.17,
        0.22,
        0.25,
        0.22,
        small,
      );
  }
  for (let i = 0; i < 142; i++) {
    let side = i % 2 ? 1 : -1,
      x,
      z;
    if (i < 80) {
      x = rnd() * 18 - 9;
      z = side * (6.87 + rnd() * 0.4);
    } else {
      x = side * (8.99 + rnd() * 0.36);
      z = rnd() * 13.6 - 6.8;
    }
    if (i % 3 === 0) {
      let r = 0.12 + rnd() * 0.4;
      oval(
        land,
        pick([0x738499, 0xa7acaf, 0xe5ad6a]),
        x,
        -0.32,
        z,
        r,
        r * 0.85,
        r * 0.93,
        stone,
      ).rotation.y = rnd() * 7;
    } else bush(x, z, 0.44 + rnd() * 0.56, i % 4 === 0);
  }
  for (let side of [-1, 1]) {
    palm(side * 8.94, -4.65, 1.16, side * 0.69);
    palm(side * 9.04, 5.22, 1.24, side * 1.05);
    palm(side * 7.32, -7, 0.78, -side * 0.51);
    for (let j = 0; j < 20; j++) {
      let z = rnd() * 19 - 9.5,
        x = side * (10.2 + rnd() * 4.9),
        r = 0.19 + rnd() ** 3 * 0.79;
      oval(land, 0x277e91, x, -0.963, z, r * 1.4, 0.034, r * 1.3, small);
      oval(
        land,
        pick([0x698499, 0x91a9ae, 0x567688]),
        x,
        -0.93,
        z,
        r,
        0.69 * r,
        r * 0.9,
        stone,
      ).rotation.y = j;
    }
  }
  batch(land);
  for (const m of land.children) {
    m.castShadow = true;
    if (m.geometry.attributes.bend) m.customDepthMaterial = leafDepth;
  }
  renderer.shadowMap.needsUpdate = true;
  return name;
}
const glints = [];
for (let i = 0; i < 240; i++) {
  let m = oval(
    scene,
    new T.MeshBasicMaterial({ color: 0xe0ffff }),
    rnd() * 38 - 19,
    -0.92,
    rnd() * 26 - 13,
    1,
    1,
    1,
    small,
  );
  m.castShadow = false;
  glints.push(m);
}
// Feathered cloud layers drift along the two ocean margins.
function cloudTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.filter = "blur(6px)";
  for (const [x, y, r] of [
    [97, 116, 42],
    [164, 95, 63],
    [245, 77, 68],
    [305, 94, 63],
    [382, 113, 46],
    [426, 131, 25],
    [213, 126, 41],
  ]) {
    const shade = ctx.createLinearGradient(0, y - r, 0, y + r);
    shade.addColorStop(0, "#ffffff");
    shade.addColorStop(1, "#d3f3ff");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.34, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
const mist = cloudTexture();
scene.add(camera);
const clouds = Array.from({ length: 6 }, (_, i) => {
  const cloud = new T.Sprite(
    new T.SpriteMaterial({
      map: mist,
      opacity: 0.35,
      depthWrite: false,
      depthTest: false,
    }),
  );
  cloud.renderOrder = 10;
  camera.add(cloud);
  return cloud;
});
function drift(t) {
  const width = (camera.right - camera.left) / camera.zoom;
  const height = (camera.top - camera.bottom) / camera.zoom;
  clouds.forEach((cloud, i) => {
    const side = i % 2 ? 1 : -1;
    const size = [4.6, 6, 5.2, 4][i % 4];
    const span = width + 8;
    const x =
      (((i * 0.193 + 0.08) * span + t * (0.36 + 0.07 * (i % 3))) % span) -
      span / 2;
    const y =
      Math.min(height * 0.465, 6.65 + height * 0.065) +
      0.28 * Math.sin(t * 0.48 + i * 3);
    cloud.position.set(x, side * y, -15);
    cloud.scale.set(size * (i % 2 ? -1 : 1), size * 0.375, 1);
    cloud.material.opacity = 0.32 + 0.08 * Math.sin(t * 0.55 + i);
  });
}
let shadowTime = -1;
export function render(t, head, dt) {
  moveCamera(head.x, head.z, dt);
  drift(t);
  windTime.value = water.uniforms.time.value = t;
  if (t - shadowTime >= 1 / 15) {
    renderer.shadowMap.needsUpdate = true;
    shadowTime = t;
  }
  glints.forEach((m, i) => {
    let k = Math.max(0, Math.sin(t * 1.97 + i * 93)) ** 7;
    m.scale.set(0.14 * k, 0.014 * k, 0.035 * k);
    m.visible = k > 0.02;
  });
  renderer.render(scene, camera);
}
