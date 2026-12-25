import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // GitHub Pages hosts this repository at /idea-atlas/, not at the domain root.
  base: "/idea-atlas/",
  plugins: [
    tanstackStart({
      // IdeaAtlas is local-first and has no server-side product features.
      // SPA output lets GitHub Pages serve it without a paid or proprietary runtime.
      spa: { enabled: true },
    }),
    viteReact(),
    tailwindcss(),
    tsconfigPaths(),
  ],
});
