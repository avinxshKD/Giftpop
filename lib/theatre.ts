import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { papers, ribbons, sameWrap, type Wrap } from "./gift";
import { printPattern } from "./paint";

type XYZ = [number, number, number];
type Look = { wrap: Wrap; extras: Wrap[]; opening: boolean };
type Model = ReturnType<typeof parcel> & { style: Wrap; changed: number; yaw: number };
const { sin, cos, PI } = Math;

function mesh(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, ...p: XYZ) {
  const part = new T.Mesh(geometry, material);
  part.position.set(...p);
  part.castShadow = part.receiveShadow = true;
  parent.add(part);
  return part;
}

function solid(parent: T.Object3D, material: T.Material, size: XYZ, r: number, ...p: XYZ) {
  return mesh(parent, new RoundedBoxGeometry(...size, 2, r), material, ...p);
}

function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const tile = document.createElement("canvas");
  tile.width = w; tile.height = h;
  draw(tile.getContext("2d")!);
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function paper(wrap: Wrap, lid: boolean, large: boolean) {
  const h = lid ? 54 : 234;
  const density = large ? 3 : 1;
  const map = texture(300 * density, h * density, c => {
    c.scale(density, density);
    c.fillStyle = papers[wrap.paper] ?? papers.Oxblood;
    c.fillRect(0, 0, 300, h);
    printPattern(c, wrap, 300, h, 0, 0);
    if (!lid) {
      const shadow = c.createLinearGradient(0, 0, 0, 22);
      shadow.addColorStop(0, "#230c0675"); shadow.addColorStop(1, "#230c0600");
      c.fillStyle = shadow; c.fillRect(0, 0, 300, 22);
    }
  });
  return map;
}

// Sweep a cupped strip rather than a tube so both sides catch the studio light like satin.
function silk(parent: T.Group, material: T.Material, path: XYZ[], width: number, tail = false) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)));
  const vertices = [], triangles = [];
  const steps = 40, columns = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const center = curve.getPoint(t);
    const direction = curve.getTangent(t);
    const across = new T.Vector3(0, 0, 1).applyAxisAngle(direction, tail ? .1 * sin(t * PI) : .46 * cos(t * PI));
    const normal = direction.clone().cross(across).normalize();
    for (let j = 0; j <= columns; j++) {
      const u = 2 * j / columns - 1;
      const point = center.clone().addScaledVector(across, u * width * (.68 + .32 * sin(t * PI)))
        .addScaledVector(normal, u * u * .035);
      if (tail && i === steps) point.addScaledVector(direction, -.14 * (1 - Math.abs(u)));
      vertices.push(...point.toArray());
      if (i && j) {
        const b = i * (columns + 1) + j, a = b - columns - 1;
        triangles.push(a - 1, a, b, a - 1, b, b - 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  mesh(parent, geometry, material, 0, 0, 0);
}

function bow(lid: T.Group, material: T.Material, style: Wrap["bow"]) {
  if (style === "No bow") return;
  const knot = new T.Group();
  knot.position.y = .49;
  lid.add(knot);
  for (const side of [-1, 1]) {
    const tail = new T.Group();
    tail.rotation.y = side * .84;
    knot.add(tail);
    silk(tail, material, [[0, .08, 0], [.55 * side, .12, 0], [side, .02, 0], [1.44 * side, .04, 0]], .21, true);
    if (style === "Knot") continue;
    const loop = new T.Group();
    loop.rotation.y = side * -.07;
    knot.add(loop);
    silk(loop, material, [
      [0, .11, 0], [side * .43, .52, 0], [side * .88, .74, 0], [side * 1.12, .58, 0],
      [side * 1.14, .32, 0], [side * .91, .145, 0], [side * .42, .075, 0], [0, .12, 0],
    ], .26);
    if (style === "Rosette") {
      for (const sign of [-1, 1]) {
        const extra = loop.clone();
        extra.rotation.y = sign * 1.04;
        extra.scale.set(.84, .85, .8);
        knot.add(extra);
      }
    }
  }
  solid(knot, material, [.44, .38, .52], .13, 0, .19, 0).rotation.z = -.12;
}

function label(lid: T.Group) {
  const map = texture(280, 400, c => {
    c.fillStyle = "#fff4dc"; c.fillRect(0, 0, 280, 400);
    c.strokeStyle = "#ae8b48"; c.lineWidth = 4; c.strokeRect(13, 13, 254, 374);
    c.fillStyle = "#6d2019"; c.textAlign = "center"; c.font = "italic 100px Georgia, serif";
    c.fillText("2027", 140, 312);
    c.fillStyle = "#a57937"; c.beginPath(); c.arc(140, 47, 13, 0, 2 * PI); c.fill();
    c.translate(140, 151);
    for (let i = 0; i < 8; i++) {
      c.rotate(PI / 4); c.beginPath();
      c.moveTo(0, -6); c.quadraticCurveTo(-24, -38, 0, -69); c.quadraticCurveTo(24, -38, 0, -6); c.fill();
    }
  });
  const string = new T.CatmullRomCurve3([[0, .6, 0], [.19, .47, .98], [.35, .46, 1.35], [.43, .27, 1.41]].map(p => new T.Vector3(...p)));
  mesh(lid, new T.TubeGeometry(string, 20, .013, 6), new T.MeshPhongMaterial({ color: "#bf9553" }), 0, 0, 0);
  const card = mesh(lid, new T.PlaneGeometry(.56, .8), new T.MeshPhongMaterial({ map, side: T.DoubleSide }), .54, -.025, 1.426);
  card.rotation.z = .38;
}

function parcel(wrap: Wrap, large: boolean) {
  const root = new T.Group();
  const lid = new T.Group();
  const satin = new T.MeshPhongMaterial({
    color: ribbons[wrap.ribbon] ?? ribbons.Champagne, specular: "#dac399", shininess: 40, side: T.DoubleSide,
  });
  const paperBody = new T.MeshPhongMaterial({ map: paper(wrap, false, large) });
  const paperLid = new T.MeshPhongMaterial({ map: paper(wrap, true, large) });
  solid(root, paperBody, [2.52, 1.96, 2.52], .05, 0, .98, 0);
  solid(root, new T.MeshPhongMaterial({ color: "#29150b" }), [2.42, .015, 2.42], .004, 0, 1.964, 0);
  lid.position.y = 1.94;
  root.add(lid);
  solid(lid, paperLid, [2.7, .44, 2.7], .05, 0, .22, 0);
  solid(lid, paperBody, [2.64, .022, 2.64], .01, 0, .443, 0);
  for (const sign of [-1, 1]) {
    solid(root, satin, [.46, 1.95, .029], .014, 0, .98, sign * 1.26);
    solid(root, satin, [.029, 1.95, .46], .014, sign * 1.26, .98, 0);
    solid(lid, satin, [.46, .43, .029], .014, 0, .22, sign * 1.35);
    solid(lid, satin, [.029, .43, .46], .014, sign * 1.35, .22, 0);
  }
  solid(lid, satin, [.46, .03, 2.71], .014, 0, .46, 0);
  solid(lid, satin, [2.71, .03, .46], .014, 0, .47, 0);
  const tie = new T.Group();
  lid.add(tie);
  bow(tie, satin, wrap.bow);
  if (large) label(lid);
  return { root, lid, satin, tie, paperBody, paperLid };
}

function rewrap(model: Model, wrap: Wrap, large: boolean) {
  const { style, satin, tie, paperBody, paperLid } = model;
  if (style.paper !== wrap.paper || style.pattern !== wrap.pattern) {
    paperBody.map?.dispose();
    paperLid.map?.dispose();
    paperBody.map = paper(wrap, false, large);
    paperLid.map = paper(wrap, true, large);
  }
  satin.color.set(ribbons[wrap.ribbon] ?? ribbons.Champagne);
  if (style.bow !== wrap.bow) {
    dispose(tie, satin);
    tie.clear();
    bow(tie, satin, wrap.bow);
  }
  model.style = wrap;
  model.changed = performance.now();
}

function dispose(root: T.Object3D, keep?: T.Material) {
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
  root.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    resources.add(node.geometry);
    if (node.material === keep) return;
    resources.add(node.material);
    if (node.material.map) resources.add(node.material.map);
  });
  for (const item of resources) item.dispose();
}

function pedestal() {
  const base = new T.Group();
  const stone = new T.MeshPhongMaterial({ color: "#f3ebd9" });
  const brass = new T.MeshPhongMaterial({ color: "#c3a670", specular: "#f1d095", shininess: 55 });
  mesh(base, new T.CylinderGeometry(3.55, 3.51, .22, 128), stone, 0, -.12, 0);
  mesh(base, new T.CylinderGeometry(3.54, 3.54, .026, 128), brass, 0, -.16, 0);
  const line = mesh(base, new T.TorusGeometry(3.36, .01, 8, 128), brass, 0, -.006, 0);
  line.rotation.x = PI / 2;
  const pearl = new T.MeshPhongMaterial({ color: "#fff3d7", specular: "#fffceb", shininess: 70 });
  const trimmings: XYZ[] = [[-2.8, .15, 1.22], [-2.48, .09, 1.58], [-.35, .1, 2.57], [.1, .165, 2.74],
    [2.67, .19, 1.3], [2.29, .11, 1.65], [-2.23, .25, -1.18], [2.04, .24, -1.49]];
  trimmings.forEach(([x, r, z], i) => mesh(base, new T.SphereGeometry(r, 20, 12), i % 3 === 2 ? pearl : brass, x, r, z));
  return base;
}

const places = [
  { x: 0, z: -.39, size: 1, height: 1, yaw: -.49 },
  { x: -2.35, z: .48, size: .39, height: .44, yaw: .39 },
  { x: -1.17, z: 2, size: .33, height: .28, yaw: -.18 },
  { x: 1.12, z: 2.07, size: .36, height: .38, yaw: .32 },
  { x: 2.36, z: .4, size: .39, height: .32, yaw: -.27 },
];

export function theatre(context: WebGL2RenderingContext, onFirstFrame: () => void) {
  const canvas = context.canvas as HTMLCanvasElement;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 2.675, -2.675, .1, 50);
  camera.position.set(0, 6.35, 17);
  camera.lookAt(0, 1.1, 0);
  const sky = new T.HemisphereLight("#fffcf6", "#eadbd2", 1.38);
  const rim = new T.DirectionalLight("#fff9e9", 1.6);
  rim.position.set(4, 2, -5);
  const sun = new T.DirectionalLight("#fff5e8", 1.85);
  sun.position.set(-4, 8, 5);
  sun.castShadow = true;
  const resolution = canvas.clientWidth < 500 ? 512 : 1024;
  sun.shadow.mapSize.set(resolution, resolution);
  Object.assign(sun.shadow.camera, { left: -4.4, right: 4.4, top: 4.4, bottom: -4.4, near: 1, far: 22 });
  sun.shadow.normalBias = .018;
  sun.shadow.radius = 3;
  const base = pedestal();
  scene.add(sky, rim, sun, base);
  const models: Model[] = [];
  const controls = { active: 0, speed: 0, held: false, hover: -1 };
  let opening = 0, frame = 0, last = 0, zoom = 1, goal = 1;
  let width = 0, height = 0, ratio = 0, elapsedTime = 0;
  let presented = false;

  function render(now: number) {
    if (!width || !height || !models.length || context.isContextLost()) return;
    const dt = last ? Math.max(0, Math.min(.05, (now - last) / 1000)) : 0;
    last = now;
    elapsedTime += dt;
    zoom += (goal - zoom) * (1 - Math.exp(-dt * 8));
    if (Math.abs(goal - zoom) < .0001) zoom = goal;
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      base.scale.x = base.scale.z = 1 - (zoom - 1) * 1.8;
    }
    if (!controls.held && controls.speed) {
      const decay = Math.exp(-dt * 5.2);
      models[controls.active].yaw += controls.speed * (1 - decay) / 5.2;
      controls.speed *= decay;
      if (Math.abs(controls.speed) < .01) controls.speed = 0;
    }
    let moving = models.length === 1 || zoom !== goal || controls.speed !== 0;
    models.forEach(({ root, lid, changed, yaw }, i) => {
      const slot = places[i];
      const age = changed ? Math.min(1, (now - changed) / 540) : 1;
      const bounce = sin(PI * age) * (1 - age);
      const elapsed = opening ? now - opening : 0;
      const lift = Math.max(0, Math.min(1, (elapsed - 520) / 440));
      const wobble = elapsed && elapsed < 520 ? .115 * sin(elapsed / 25) : 0;
      const target = (controls.hover === i ? .14 : 0) + .38 * bounce;
      root.position.y += (target - root.position.y) * (1 - Math.exp(-dt * 16));
      if (age < 1 || Math.abs(target - root.position.y) > .001) moving = true;
      else root.position.y = target;
      const sway = models.length === 1 ? .19 * sin(elapsedTime / 2.1) : 0;
      root.rotation.y = slot.yaw + yaw + .28 * bounce + sway + wobble;
      if (!i) {
        lid.position.y = 1.94 + 4.4 * lift;
        lid.position.x = lift * .92;
        lid.rotation.z = -lift * .82;
      }
    });
    renderer.render(scene, camera);
    if (!presented && context.drawingBufferWidth && context.drawingBufferHeight && !context.isContextLost()) {
      presented = true;
      onFirstFrame();
    }
    if (moving) wake();
  }

  function animate(now: number) {
    frame = 0;
    if (document.hidden) return;
    if (now - last >= (controls.held || opening || Math.abs(controls.speed) > .2 ? 14 : 40)) render(now);
    else wake();
  }
  function wake() {
    if (!frame && !document.hidden && width && height) frame = requestAnimationFrame(animate);
  }
  function visibility() {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else wake();
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (w === width && h === height && dpr === ratio) return;
    width = w; height = h; ratio = dpr;
    if (!width || !height) return;
    renderer.setDrawingBufferSize(width, height, ratio);
    render(performance.now());
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", visibility);
  return {
    grab(index: number) {
      controls.active = index;
      controls.held = true; controls.speed = 0; controls.hover = -1;
      wake();
    },
    turn(rotation: number, elapsed: number) {
      if (!controls.held) return;
      models[controls.active].yaw += rotation;
      controls.speed = Math.max(-6, Math.min(6, rotation * 1000 / Math.max(10, elapsed)));
      wake();
    },
    release(coast: boolean) {
      controls.held = false;
      if (!coast) controls.speed = 0;
    },
    hover(index: number) {
      if (controls.held || controls.hover === index) return;
      controls.hover = index;
      wake();
    },
    spin(index: number, speed: number) {
      if (!models[index]) return;
      controls.active = index;
      controls.hover = -1;
      controls.speed = speed;
      wake();
    },
    update({ wrap, extras, opening: reveal }: Look) {
      const all = [wrap, ...extras];
      const initial = !models.length;
      if (controls.active >= all.length) {
        controls.active = 0;
        controls.held = false;
        controls.speed = 0;
      }
      if (controls.hover >= all.length) controls.hover = -1;
      while (models.length > all.length) {
        const { root } = models.pop()!;
        root.removeFromParent();
        dispose(root);
      }
      all.forEach((style, index) => {
        const existing = models[index];
        if (existing) {
          if (!sameWrap(existing.style, style)) rewrap(existing, style, index === 0);
          return;
        }
        const model = parcel(style, index === 0);
        const { x, z, size, height } = places[index];
        model.root.scale.set(size, height, size);
        model.root.position.set(x, 0, z);
        scene.add(model.root);
        models[index] = { ...model, style, changed: initial ? 0 : performance.now(), yaw: index ? .05 * sin(index) : 0 };
      });
      goal = extras.length ? 1 : 1.11;
      if (initial) zoom = goal;
      if (!reveal) opening = 0;
      else if (!opening) opening = performance.now();
      if (initial) resize();
      else render(performance.now());
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      dispose(scene);
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
