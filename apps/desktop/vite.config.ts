import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const base = process.env.GITHUB_PAGES === "true" ? "/Mahwit-Preview/" : "/";
export default defineConfig({ plugins: [react()], base, build: { outDir: "dist", emptyOutDir: true } });
