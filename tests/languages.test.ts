import test from "node:test";
import assert from "node:assert/strict";
import { bows, papers, patterns, presents, ribbons } from "../lib/gift";
import { languageFor, languages, messages } from "../lib/i18n";
import { fortunes, translatedFortune } from "../lib/fortunes";

test("only supported language preferences override the English default", () => {
  for (const value of [undefined, null, "", "de", "constructor", "__proto__"]) {
    assert.equal(languageFor(value), "en");
  }
  for (const code of Object.keys(languages)) assert.equal(languageFor(code), code);
  assert.equal(languages.fr, "Français");
});

test("translated wrapping and gift labels preserve the original options and destinations", () => {
  const options = [...Object.keys(papers), ...Object.keys(ribbons), ...patterns, ...bows] as Parameters<typeof messages.en.option>[0][];
  for (const t of Object.values(messages)) {
    for (const option of options) assert.ok(t.option(option));
    assert.equal(new Set(presents.map(([id]) => t.present(id)[0])).size, 9);
    assert.match(t.present("bali")[0], /Bali/);
    assert.equal(t.steps.length, 3);
    assert.equal(t.tabs.length, 4);
    assert.equal(t.units.length, 4);
  }
  assert.equal(messages.es.present("hawaii")[0], "Viaje a Hawái");
  assert.equal(messages.fr.present("hawaii")[0], "Voyage à Hawaï");
  assert.equal(messages.pt.present("hawaii")[0], "Viagem ao Havaí");
});

test("French sharing keeps recipients intact and uses French count forms", () => {
  assert.equal(messages.fr.sendTo("alex"), "Offrir un cadeau à @alex");
  assert.equal(messages.fr.publicCount(0), "0 cadeau public");
  assert.equal(messages.fr.publicCount(1), "1 cadeau public");
  assert.equal(messages.fr.publicCount(2), "2 cadeaux publics");
});

test("saved fortunes keep their meaning when the viewer changes languages", () => {
  const saved = "Someone you miss will text first.";
  assert.match(translatedFortune(saved, "es"), /escribirá primero/);
  assert.match(translatedFortune(saved, "fr"), /t’écrira en premier/);
  assert.match(translatedFortune(saved, "pt"), /mensagem primeiro/);
  for (const fortune of fortunes) {
    assert.equal(translatedFortune(fortune, "en"), fortune);
    assert.notEqual(translatedFortune(fortune, "es"), fortune);
    assert.notEqual(translatedFortune(fortune, "fr"), fortune);
    assert.notEqual(translatedFortune(fortune, "pt"), fortune);
  }
  assert.equal(translatedFortune("Unknown older prediction", "es"), "Unknown older prediction");
});
