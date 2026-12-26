import { papers, ribbons, type Wrap } from "./gift";

type Brush = CanvasRenderingContext2D;
type Point = [number, number];
const { cos, sin, PI } = Math;
const shade = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((bits) => {
    const v = (n >> bits) & 255;
    return Math.round(v + (amount < 0 ? v : 255 - v) * amount);
  }).join(",")})`;
};

function gradient(c: Brush, color: string, coords: [number, number, number, number], ...stops: Point[]) {
  const fill = c.createLinearGradient(...coords);
  for (const [position, light] of stops) fill.addColorStop(position, shade(color, light));
  return fill;
}

function rect(c: Brush, x: number, y: number, width: number, height: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, width, height, r);
  c.fill();
}

function heart(c: Brush, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y + r);
  for (const d of [1, -1]) {
    c.bezierCurveTo(x + d * r * 1.95, y - r * .32, x + d * r * .69, y - r * 1.52, x, y - r * .52);
    c.moveTo(x, y + r);
  }
  c.fill();
}

function star(c: Brush, x: number, y: number, r: number, points: number, tilt: number) {
  c.beginPath();
  for (let i = 0; i < 2 * points; i++) {
    const angle = tilt + i * PI / points;
    const radius = i % 2 ? r * .13 : i % 4 ? r * .71 : r;
    c.lineTo(x + cos(angle) * radius, y + sin(angle) * radius);
  }
  c.closePath();
  c.fill();
}

export function printPattern(c: Brush, wrap: Wrap, size: number, h: number, light: number, offset: number) {
  const darkInk = ["Parchment", "Blush"].includes(wrap.paper);
  c.fillStyle = gradient(c, darkInk ? "#84572d" : "#ccaa70", [0, 0, size, h],
    [0, light - .14], [.29, light + .36], [.48, light - .24], [.78, light + .11], [1, light - .17]);
  c.save();
  c.translate(0, -offset);
  switch (wrap.pattern) {
    case "Stars":
    case "Hearts":
    case "Dots":
      for (let j = 0; j < (h + offset) / 48 + 1; j++) {
        for (let i = -1; i < size / 58 + 1; i++) {
          const x = 16 + i * 58 + (j % 2) * 29, y = 22 + 48 * j;
          if (wrap.pattern === "Dots") {
            c.beginPath(); c.arc(x, y, 4.5, 0, PI * 2); c.fill();
          } else if (wrap.pattern === "Hearts") {
            heart(c, x, y, 8);
          } else {
            star(c, x, y, 13, 8, 0);
            star(c, x + 29, y, 4, 4, 0);
            c.beginPath(); c.arc(x + 14.5, y + 24, 1.3, 0, PI * 2); c.fill();
          }
        }
      }
      break;
    case "Stripes":
      c.globalAlpha = .68;
      c.rotate(PI / 4);
      for (let i = 0; i < 570; i += 24) {
        c.fillRect(i, -400, 3, 800);
        c.fillRect(i + 6, -400, 1, 800);
      }
      break;
    case "Checks":
      c.globalAlpha = .4;
      for (let i = 0; i < 370; i += 64) {
        c.fillRect(0, i, size, 32);
        c.fillRect(i, 0, 32, 370);
      }
      break;
  }
  c.restore();
}

function band(c: Brush, color: string, w: number, h: number, light: number) {
  const x = w / 2 - 28;
  c.fillStyle = "#190a0355";
  rect(c, x + 3, 0, 56, h, 1);
  c.fillStyle = gradient(c, color, [x, 0, x + 56, 0], [0, light - .27], [.025, light + .44],
    [.046, light - .12], [.13, light + .13], [.56, light + .015], [.9, light - .07],
    [.95, light - .14], [.976, light + .35], [1, light - .33]);
  rect(c, x, 0, 56, h, 1);
  c.fillStyle = gradient(c, color, [x, 0, x + 18, h], [0, light - .18], [.24, light + .32],
    [.41, light + .58], [.7, light - .02], [1, light - .39]);
  c.globalAlpha = .32;
  c.fillRect(x + 3, 0, 50, h);
  c.globalAlpha = 1;
}

function face(c: Brush, wrap: Wrap, w: number, h: number, light: number, top: boolean, lid: boolean, lift: number) {
  const paper = papers[wrap.paper] ?? papers.Oxblood, ribbon = ribbons[wrap.ribbon] ?? ribbons.Champagne;
  c.save();
  c.fillStyle = gradient(c, paper, [0, 0, w, h], [0, light + .065], [.5, light], [1, light - .16]);
  rect(c, -1, -1, w + 2, h + 2, 2);
  c.clip();
  printPattern(c, wrap, w, h, light, lid ? 0 : 21);
  band(c, ribbon, w, h, light);
  if (top) {
    c.translate(w, 0);
    c.rotate(PI / 2);
    band(c, ribbon, w, h, light);
    const shadow = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 145);
    shadow.addColorStop(0, "#3f051e78"); shadow.addColorStop(1, "#2f040500");
    c.fillStyle = shadow; c.fillRect(0, 0, w, h);
  } else {
    const edge = c.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, "#fffadc43"); edge.addColorStop(.012, "#ffffff00");
    edge.addColorStop(.97, "#00000000"); edge.addColorStop(1, "#190a282d");
    c.fillStyle = edge; c.fillRect(0, 0, w, h);
    const sheen = c.createLinearGradient(0, 0, 0, h);
    sheen.addColorStop(0, lid ? "#ffedcf55" : `rgba(24,8,3,${.72 * (1 - lift)})`);
    sheen.addColorStop(lid ? .1 : .14, "#ffffff00");
    sheen.addColorStop(.93, "#0c032900"); sheen.addColorStop(1, "#0c03292b");
    c.fillStyle = sheen; c.fillRect(0, 0, w, h);
  }
  c.restore();
}

function loop(c: Brush, color: string, side: number) {
  c.save();
  c.scale(side, 1);
  c.beginPath();
  c.moveTo(5, -7);
  c.bezierCurveTo(37, -77, 99, -115, 130, -74);
  c.bezierCurveTo(175, -13, 94, 12, 6, 4);
  c.closePath();
  c.fillStyle = gradient(c, color, [22, 0, 102, -91], [0, -.68], [.31, -.09], [.51, -.24], [.83, -.7], [1, -.55]);
  c.fill();
  c.beginPath();
  c.moveTo(10, -5);
  c.bezierCurveTo(84, -24, 142, -25, 129, -74);
  c.bezierCurveTo(175, -13, 94, 12, 6, 4);
  c.closePath();
  c.fillStyle = gradient(c, color, [18, 2, 142, -27], [0, -.42], [.27, .03], [.62, -.14], [.78, .43], [1, -.23]);
  c.fill();
  c.beginPath();
  c.moveTo(6, -13);
  c.bezierCurveTo(39, -105, 122, -132, 139, -56);
  c.bezierCurveTo(116, -99, 70, -48, 18, 0);
  c.closePath();
  c.fillStyle = gradient(c, color, [17, -19, 114, -87], [0, -.48], [.18, .14], [.34, -.04],
    [.62, .26], [.71, .62], [.82, .21], [1, -.19]);
  c.fill();
  c.lineWidth = 1.6; c.strokeStyle = "#ffffff46"; c.stroke();
  c.restore();
}

function tie(c: Brush, wrap: Wrap, yaw: number) {
  if (wrap.bow === "No bow") return;
  const color = ribbons[wrap.ribbon] ?? ribbons.Champagne;
  c.save();
  c.transform(.62 + .38 * Math.abs(cos(yaw)), -.28 * sin(yaw) * cos(yaw), 0, .84, 0, -12);
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1);
    c.beginPath(); c.moveTo(1, -9);
    c.bezierCurveTo(49, -2, 82, 38, 140, 33);
    c.lineTo(116, 52); c.lineTo(125, 72);
    c.bezierCurveTo(64, 72, 59, 26, 2, 11);
    c.closePath();
    c.fillStyle = gradient(c, color, [0, 0, 125, 50], [0, -.62], [.34, -.26], [.66, .49], [.82, .08], [1, -.18]);
    c.fill(); c.restore();
  }
  if (wrap.bow !== "Knot") {
    if (wrap.bow === "Rosette") {
      for (const angle of [-1.12, 1.12]) {
        c.save(); c.rotate(angle); c.scale(.84, .72); loop(c, color, -Math.sign(angle)); c.restore();
      }
    }
    loop(c, color, -1); loop(c, color, 1);
    if (wrap.bow === "Rosette") {
      c.save(); c.translate(0, 12); c.scale(.68, .57);
      loop(c, color, -1); loop(c, color, 1); c.restore();
    }
  }
  c.fillStyle = gradient(c, color, [0, -29, 0, 18], [0, -.15], [.25, .53], [.44, .13], [.81, -.19], [1, -.49]);
  rect(c, -22, -29, 44, 48, 12);
  c.restore();
}

function tag(c: Brush, x: number, y: number, tilt: number) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.scale(.94, 1.03);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-17, -8, -23, -39);
  c.lineWidth = 2; c.strokeStyle = "#dbb570"; c.stroke();
  c.beginPath(); c.moveTo(-14, -6); c.lineTo(14, -6); c.lineTo(34, 14);
  c.arcTo(34, 86, -34, 86, 6); c.arcTo(-34, 86, -34, 14, 6); c.lineTo(-34, 14); c.closePath();
  c.shadowColor = "#17070288"; c.shadowOffsetX = 5; c.shadowOffsetY = 8; c.shadowBlur = 10;
  c.fillStyle = "#c4a471"; c.fill(); c.shadowColor = "transparent";
  c.translate(0, -1.5); c.fillStyle = gradient(c, "#efe4cc", [0, 0, 30, 78], [0, .43], [1, -.075]); c.fill();
  c.strokeStyle = "#b59051"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(-12, -2); c.lineTo(12, -2); c.lineTo(30, 16);
  c.lineTo(30, 82); c.lineTo(-30, 82); c.lineTo(-30, 16); c.closePath(); c.stroke();
  c.fillStyle = "#c59e5e"; c.beginPath(); c.arc(0, 7, 5, 0, 2 * PI); c.fill();
  c.fillStyle = "#572119"; c.beginPath(); c.arc(0, 7, 3, 0, 2 * PI); c.fill();
  c.fillStyle = "#a38046"; star(c, 0, 34, 16, 8, 0);
  c.font = "italic 22px Georgia, serif"; c.textAlign = "center"; c.fillStyle = "#591c15"; c.fillText("2027", 0, 69);
  c.restore();
}

// The same orthographic camera paints the interactive box and small, static pile thumbnails.
export function paint(c: Brush, wrap: Wrap, yaw = -.53, elevation = .33, lift = 0) {
  c.clearRect(0, 0, 600, 570);
  const project = (x: number, y: number, z: number): Point => [
    300 + x * cos(yaw) + z * sin(yaw),
    320 + y * cos(elevation) + (z * cos(yaw) - x * sin(yaw)) * sin(elevation),
  ];
  function plane(a: Point, b: Point, d: Point, w: number, h: number, light: number, top: boolean, lid: boolean) {
    c.save();
    c.transform((b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, ...a);
    if (top && !lid) {
      c.fillStyle = papers[wrap.paper] ?? papers.Oxblood; c.fillRect(0, 0, w, h);
      c.fillStyle = shade(papers[wrap.paper] ?? papers.Oxblood, -.72); c.fillRect(6, 6, w - 12, h - 12);
    } else face(c, wrap, w, h, light, top, lid, lift);
    c.restore();
  }
  function prism(radius: number, y: number, height: number, lid: boolean) {
    const w = 2 * radius;
    plane(project(-radius, y, -radius), project(radius, y, -radius), project(-radius, y, radius), w, w, .09, true, lid);
    for (let i = 0; i < 4; i++) {
      const angle = i * PI / 2;
      if (cos(angle + yaw) <= .001) continue;
      const p = (x: number, h: number) => project(x * cos(angle) + radius * sin(angle), y + h, radius * cos(angle) - x * sin(angle));
      plane(p(-radius, 0), p(radius, 0), p(-radius, height), w, height, -.105 - .22 * sin(angle + yaw), false, lid);
    }
  }
  prism(149, -87, 231, false);
  c.save();
  c.translate(300 + 95 * lift, 180 - 410 * lift); c.rotate(.48 * lift); c.translate(-300, -180);
  prism(159, -143, 56, true);
  c.save(); c.translate(...project(0, -143, 0)); tie(c, wrap, yaw); c.restore();
  if (cos(yaw) > .17) {
    c.globalAlpha = Math.min(1, (cos(yaw) - .17) * 4);
    const [x, y] = project(46, -111, 161);
    tag(c, x, y, -.27 + sin(yaw) * .12);
  }
  c.restore();
}
