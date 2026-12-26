import { copyFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { initialWrap } from "../lib/gift";
import { paint } from "../lib/paint";

async function render() {
  const card = createCanvas(640, 640);
  const c = card.getContext("2d");
  const layer = createCanvas(1200, 1140);
  const brush = layer.getContext("2d");
  brush.scale(2, 2);
  paint(brush as unknown as CanvasRenderingContext2D, initialWrap);
  c.drawImage(await loadImage("public/atelier.webp"), 0, 0, 640, 640);
  c.shadowColor = "#200e0288";
  c.shadowBlur = 32;
  c.shadowOffsetY = 27;
  c.shadowOffsetX = 20;
  c.drawImage(layer, 29, 35, 582, 553);
  writeFileSync("public/parcel.jpg", card.toBuffer("image/jpeg", 90));
  const family = "node_modules/@fontsource/eb-garamond";
  copyFileSync(`${family}/files/eb-garamond-latin-400-normal.woff`, "public/display.woff");
  copyFileSync(`${family}/files/eb-garamond-latin-400-italic.woff`, "public/display-italic.woff");
  copyFileSync(`${family}/LICENSE`, "public/display-license.txt");
}

void render();
