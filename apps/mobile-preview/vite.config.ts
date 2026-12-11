import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const base = process.env.GITHUB_PAGES === "true" ? "/Mahwit-Preview/mobile/" : "/mobile/";
export default defineConfig({
  plugins: [react()],
  base,
  build: { outDir: "../desktop/dist/mobile", emptyOutDir: true },
});
