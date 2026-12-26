import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Stage } from "../components/box";
import { Maker } from "../components/maker";
import { collection, initialWrap, type Wrap } from "../lib/gift";

function render(wrap: Wrap, extras?: Wrap[]) {
  return renderToStaticMarkup(createElement(Stage, { wrap, extras }));
}

test("the homepage offers opt-in only without an inbox and keeps wrapping available", () => {
  for (const hasInbox of [false, true]) {
    const html = renderToStaticMarkup(createElement(Maker, { recipient: "", privately: false, hasInbox }));
    assert.match(html, /Customize gift/);
    assert.match(html, /Shuffle wrapping/);
    assert.doesNotMatch(html, /Surprise me|<form/);
    if (hasInbox) {
      assert.match(html, /<a [^>]*href="\/inbox"[^>]*>.*View my gifts<\/a>/);
      assert.doesNotMatch(html, /Receive a gift/);
    } else {
      assert.match(html, /aria-haspopup="dialog"[^>]*>.*Receive a gift<\/button>/);
      assert.doesNotMatch(html, /View my gifts/);
    }
  }
});

test("addressed gifts still start in the editor even with an inbox", () => {
  const html = renderToStaticMarkup(createElement(Maker, { recipient: "alex", privately: false, hasInbox: true }));
  assert.match(html, /Choose a gift/);
  assert.doesNotMatch(html, /View my gifts|Receive a gift|Shuffle wrapping/);
});

test("the welcome screen has real artwork and five targets before hydration", async () => {
  const html = render({ ...initialWrap }, collection);
  assert.match(html, /class="collection-poster"/);
  assert.equal(html.match(/class="parcel parcel-/g)?.length, 5);
  for (const wrap of collection) assert.match(html, new RegExp(`aria-label="Spin: ${wrap.paper} gift`));
  assert.doesNotMatch(html, /swap/i);
  const sheet = readFileSync("app/collection.css", "utf8");
  const uri = sheet.match(/data:image\/webp;base64,[\w+/=]+/)?.[0];
  assert.ok(uri);
  const image = await loadImage(uri);
  const ctx = createCanvas(800, 535).getContext("2d");
  ctx.drawImage(image, 0, 0, 800, 535);
  for (const [x, y] of [[280, 260], [155, 335], [290, 390], [515, 390], [645, 338]]) {
    assert.equal(ctx.getImageData(x, y, 1, 1).data[3], 255);
  }
});

test("the default collection never covers a different wrap or a single gift", () => {
  for (const html of [
    render(initialWrap),
    render({ ...initialWrap, paper: "Olive" }, collection),
    render(initialWrap, collection.toReversed()),
  ]) {
    assert.doesNotMatch(html, /collection-poster/);
    assert.match(html, /class="box still"/);
  }
});
