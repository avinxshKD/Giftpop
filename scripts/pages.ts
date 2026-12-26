import { cpSync, readdirSync, rmSync, writeFileSync } from "node:fs";

// Pages serves the built static files for free. Every other request runs _worker.js, which hands it to the giftpop Worker.
const assets = ".open-next/assets";
const out = "front/dist";

rmSync(out, { recursive: true, force: true });
cpSync(assets, out, { recursive: true });
cpSync("front/_worker.js", `${out}/_worker.js`);

const exclude = readdirSync(assets, { withFileTypes: true }).flatMap(entry => {
  if (entry.name.startsWith("_") && !entry.isDirectory()) return [];
  if (!entry.isDirectory()) return [`/${entry.name}`];
  return readdirSync(`${assets}/${entry.name}`, { withFileTypes: true })
    .map(child => `/${entry.name}/${child.name}${child.isDirectory() ? "/*" : ""}`);
});
writeFileSync(`${out}/_routes.json`, JSON.stringify({ version: 1, include: ["/*"], exclude }, null, 2));
