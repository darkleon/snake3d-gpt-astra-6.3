import "./style.css";
import * as T from "three";
import {
  createIcons,
  createElement,
  ChevronLeft,
  ChevronRight,
  Crown,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from "lucide";
import { scene, V, oval, mesh, group, island, render } from "./island.js";
const $ = (s) => document.querySelector(s);
createIcons({ icons: { ChevronLeft, ChevronRight, Crown } });
let theme = 0,
  muted = false,
  audio,
  state = "ready",
  best = Number(localStorage.snakeBest || 0),
  score = 0,
  progress = 0,
  queue = [],
  cells = [],
  dir,
  fruit;
$("#best").textContent = best;
function tone(f, d = 0.12, delay = 0) {
  if (muted) return;
  audio ??= new AudioContext();
  audio.resume();
  let o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay;
  o.frequency.value = f;
  o.type = "sine";
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(audio.destination);
  o.start(t);
  o.stop(t + d);
}
function change(n) {
  theme = (n + 3) % 3;
  $("#world").textContent = island(theme);
}
change(0);
$("#next").onclick = () => {
  change(theme + 1);
  tone(660);
};
$("#prev").onclick = () => {
  change(theme - 1);
  tone(550);
};
$("#sound").replaceChildren(createElement(Volume2));
$("#sound").onclick = () => {
  muted = !muted;
  $("#sound").replaceChildren(createElement(muted ? VolumeX : Volume2));
  tone(770);
};
const blue = new T.MeshStandardMaterial({ color: 0x1565f6, roughness: 0.36 }),
  white = 0xfffbe9,
  ink = 0x11142e;
const head = group(scene),
  eyes = [];
oval(head, blue, 0, 0, 0, 0.67, 0.6, 0.68);
oval(head, 0xffe59d, 0, -0.21, 0.21, 0.589, 0.356, 0.59);
oval(head, blue, 0, -0.025, 0.29, 0.62, 0.394, 0.59);
for (let i of [-1, 1]) {
  const eye = group(head, 0.308 * i, 0.31, 0.402);
  eyes.push(eye);
  oval(eye, white, 0, 0, 0, 0.247, 0.284, 0.2);
  oval(eye, ink, -i * 0.022, 0.005, 0.152, 0.148, 0.187, 0.101);
  oval(eye, 0xffffff, -i * 0.022 - 0.05, 0.078, 0.24, 0.046);
  oval(eye, 0xffffff, -i * 0.022 + 0.043, -0.05, 0.249, 0.021);
  oval(head, 0x092e88, i * 0.142, 0.146, 0.811, 0.038, 0.028, 0.036);
  oval(head, 0xff8498, i * 0.525, -0.058, 0.573, 0.069, 0.042, 0.045);
}
const tongue = group(head, 0, -0.248, 0.74);
oval(tongue, 0xfb335d, 0, 0, 0.148, 0.076, 0.028, 0.19);
for (let i of [-1, 1])
  oval(tongue, 0xfa2e52, i * 0.047, 0, 0.363, 0.034, 0.023, 0.139).rotation.y =
    i * 0.36;
const apple = group(scene),
  red = new T.MeshStandardMaterial({ color: 0xff101c, roughness: 0.25 });
for (let i of [-1, 1])
  oval(apple, red, 0.116 * i, 0, 0, 0.394, 0.46, 0.46).rotation.z = -0.19 * i;
oval(apple, 0x6a3015, 0.02, 0.504, 0, 0.052, 0.237, 0.052).rotation.z = -0.28;
oval(apple, 0x319f20, 0.21, 0.62, 0, 0.255, 0.106, 0.119).rotation.z = 0.54;
oval(apple, 0xffc4ae, -0.246, 0.25, 0.349, 0.064, 0.098, 0.021).rotation.z =
  -0.54;
const body = [],
  spots = [],
  shadows = [];
let canvas = document.createElement("canvas");
canvas.width = canvas.height = 96;
let ctx = canvas.getContext("2d"),
  grad = ctx.createRadialGradient(48, 48, 3, 48, 48, 48);
grad.addColorStop(0, "rgba(23,38,5,.49)");
grad.addColorStop(1, "rgba(23,38,5,0)");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 96, 96);
const shade = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(canvas),
  transparent: true,
  depthWrite: false,
});
function shadow(i, x, z, r) {
  if (!shadows[i]) {
    let m = mesh(scene, new T.PlaneGeometry(2, 2), shade);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
    shadows.push(m);
  }
  let m = shadows[i];
  m.visible = true;
  m.scale.setScalar(r);
  m.position.set(x, 0.012, z);
}
const preview = new T.CatmullRomCurve3(
  [
    [1, 0.93, 0.04],
    [0.04, 0.57, 0.14],
    [-1.5, 0.49, -0.12],
    [-1.9, 0.48, -1.63],
    [-2.9, 0.47, -2.01],
    [-4, 0.46, -1.25],
    [-4.12, 0.46, 0.62],
    [-5, 0.42, 1.15],
    [-6, 0.24, 0.83],
    [-6.4, 0.14, 0.26],
  ].map((a) => V(...a)),
);
const demo = preview.getSpacedPoints(13);
let particles = [];
function burst(x, z) {
  for (let j = 0; j < 15; j++) {
    let a = j * 2.4,
      m = oval(scene, [0xffe53b, 0xff5031, 0xffffff][j % 3], x, 0.6, z, 0.09);
    particles.push({
      m,
      v: V(Math.cos(a) * 2, 2 + Math.random() * 3, Math.sin(a) * 2),
    });
  }
}
function draw(t) {
  const idle = state === "ready",
    k = idle ? 1.61 : 1,
    f = progress;
  let pts = idle
    ? demo.map((p, i) =>
        V(
          p.x,
          p.y * k + 0.09 * Math.sin(t * 2 - i * 0.4),
          p.z + 0.12 * Math.sin(t * 2 + i * 0.45),
        ),
      )
    : cells
        .slice(0, -1)
        .map((p, i) =>
          V(p.x, 0.48, p.z).lerp(
            V(cells[i + 1].x, 0.48, cells[i + 1].z),
            1 - f,
          ),
        );
  head.position.copy(pts[0]);
  head.scale.setScalar(k);
  head.rotation.y = idle
    ? 0.81 + Math.sin(t * 1.35) * 0.095
    : Math.atan2(dir.x, dir.z);
  head.rotation.x = idle ? -0.28 + 0.06 * Math.sin(t * 2) : -0.12;
  eyes.forEach(
    (e) =>
      (e.scale.y = Math.max(
        0.06,
        1 - 15 * Math.max(0, 0.066 - Math.abs((t % 3.8) - 1.9)),
      )),
  );
  tongue.scale.z = 0.06 + Math.max(0, Math.sin(t * 3.4)) ** 4;
  shadow(0, head.position.x, head.position.z, k * 0.96);
  for (let i = 1; i < pts.length; i++) {
    let p = pts[i],
      r =
        k *
        (idle ? 0.495 : 0.526) *
        Math.min(1, Math.sqrt((pts.length - i) / 3.5));
    if (!body[i]) {
      body[i] = oval(scene, i % 2 ? 0x1975fe : 0x1159e8, 0, 0, 0, 1);
      spots[i] = oval(scene, 0x60bcff, 0, 0, 0, 1);
    }
    let b = body[i];
    b.visible = true;
    b.position.copy(p);
    b.scale.set(r, r, Math.max(r * 1.11, pts[i - 1].distanceTo(p) - r * 0.72));
    b.lookAt(pts[i - 1]);
    let spot = spots[i];
    spot.visible = true;
    spot.position.copy(p);
    spot.position.y += r * 0.963;
    spot.scale.set(r * 0.22, r * 0.065, r * 0.24);
    shadow(i, p.x, p.z, r * 1.52);
  }
  for (let i = pts.length; i < body.length; i++)
    body[i].visible = spots[i].visible = false;
  apple.position.set(
    idle ? 4.38 : fruit.x,
    k * 0.69 + Math.sin(t * 3) * 0.107,
    idle ? 0.06 : fruit.z,
  );
  apple.scale.setScalar(k);
  apple.rotation.y = 0.26 * Math.sin(t * 1.7);
  shadow(pts.length, apple.position.x, apple.position.z, k * 0.71);
  for (let i = pts.length + 1; i < shadows.length; i++)
    shadows[i].visible = false;
}
function mode(s) {
  state = s;
  $("#menu").hidden = s === "run";
  $("#controls").hidden = s !== "run";
  $("aside").hidden = s === "run" || s === "pause";
  $("#pause").replaceChildren(createElement(s === "pause" ? Play : Pause));
  $("#pause").ariaLabel = s === "pause" ? "Resume game" : "Pause game";
  $("#play").replaceChildren(
    createElement(Play),
    s === "pause" ? "RESUME" : s === "ready" ? "PLAY" : "RETRY",
  );
  $("#message").textContent =
    { pause: "Paused", end: "Game Over", win: "Island Cleared!" }[s] || "";
}
mode("ready");
function start() {
  if (state !== "pause") {
    score = 0;
    $("#score").textContent = 0;
    cells = Array.from({ length: 7 }, (_, i) => ({ x: -i, z: 0 }));
    fruit = { x: 4, z: 0 };
    progress = 0;
    dir = { x: 1, z: 0 };
    queue = [];
  }
  mode("run");
  tone(523);
  tone(784, 0.19, 0.08);
}
function pause() {
  if (state === "run") mode("pause");
  else if (state === "pause") start();
  else if (state === "ready") {
    start();
    mode("pause");
  } else mode("ready");
}
$("#pause").onclick = pause;
$("#play").onclick = start;
function steer(x, z) {
  if (state === "ready") start();
  if (state !== "run") return;
  let last = queue.at(-1) || dir;
  if (queue.length < 2 && x * last.x + z * last.z === 0) queue.push({ x, z });
}
addEventListener("keydown", (e) => {
  let key = e.key.toLowerCase(),
    d = {
      arrowleft: [-1, 0],
      a: [-1, 0],
      arrowright: [1, 0],
      d: [1, 0],
      arrowup: [0, -1],
      w: [0, -1],
      s: [0, 1],
      arrowdown: [0, 1],
    }[key];
  if (d) {
    e.preventDefault();
    steer(...d);
  } else if ([" ", "enter", "escape", "p"].includes(key) && !e.repeat) {
    e.preventDefault();
    if (key === "escape" || key === "p" || state === "run") pause();
    else start();
  }
});
for (const button of document.querySelectorAll("#controls button")) {
  const turn = () =>
    steer(Number(button.dataset.x || 0), Number(button.dataset.z || 0));
  button.onpointerdown = turn;
  button.onclick = (e) => {
    if (e.detail === 0) turn();
  };
}
let origin;
addEventListener("pointerdown", (e) => {
  if (e.isPrimary && !e.target.closest("button"))
    origin = [e.clientX, e.clientY];
});
addEventListener("pointermove", (e) => {
  if (!origin || !e.isPrimary) return;
  let x = e.clientX - origin[0],
    z = e.clientY - origin[1];
  if (
    Math.max(Math.abs(x), Math.abs(z)) > (e.pointerType === "touch" ? 15 : 22)
  ) {
    Math.abs(x) > Math.abs(z) ? steer(Math.sign(x), 0) : steer(0, Math.sign(z));
    origin = [e.clientX, e.clientY];
  }
});
for (const event of ["pointerup", "pointercancel"])
  addEventListener(event, (e) => {
    if (e.isPrimary) origin = null;
  });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "run") pause();
});
function tick() {
  let h = cells[0],
    ate = h.x === fruit.x && h.z === fruit.z;
  if (ate) {
    burst(h.x, h.z);
    tone(784);
    tone(1046, 0.16, 0.06);
    $("#score").textContent = ++score;
    if (score > best) {
      localStorage.snakeBest = best = score;
      $("#best").textContent = best;
    }
    let open = [];
    for (let x = -8; x <= 8; x++)
      for (let z = -6; z <= 6; z++)
        if (!cells.some((c) => c.x === x && c.z === z)) open.push({ x, z });
    if (!open.length) {
      mode("win");
      return;
    }
    fruit = open[Math.floor(Math.random() * open.length)];
  }
  dir = queue.shift() || dir;
  let x = h.x + dir.x,
    z = h.z + dir.z;
  if (
    Math.abs(x) > 8 ||
    Math.abs(z) > 6 ||
    cells.slice(0, ate ? -1 : -2).some((c) => c.x === x && c.z === z)
  ) {
    mode("end");
    tone(240, 0.2);
    tone(140, 0.34, 0.14);
    return;
  }
  cells.unshift({ x, z });
  if (!ate) cells.pop();
  progress -= 1;
}
let last = performance.now(),
  time = 0;
function frame(now) {
  let dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (state !== "pause") time += dt;
  if (state === "run") {
    progress += dt * Math.min(8, 3.65 + score * 0.17);
    while (progress >= 1 && state === "run") tick();
    if (state !== "run") progress = 1;
  }
  particles = particles.filter(({ m, v }) => {
    v.y -= 12 * dt;
    m.position.addScaledVector(v, dt);
    if (m.position.y < 0) {
      scene.remove(m);
      return false;
    }
    return true;
  });
  draw(time);
  render(time, head.position, state === "pause" ? 0 : dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
