import { join } from "node:path";

if (process.platform === "win32") {
  process.env.NEXT_TEST_WASM_DIR ??= join(process.cwd(), "node_modules/@next/swc-wasm-nodejs");
}

/** @type {import('next').NextConfig} */
const nextConfig = { devIndicators: false, htmlLimitedBots: /.*/ };
export default nextConfig;
