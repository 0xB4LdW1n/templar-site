// Templar Lend site: the seven pages are Astro pages that keep their hand-written HTML; React components
// (shadcn/ui under src/components/ui) mount as islands only where a page uses them. Output = static files
// in dist/, published as they are (GitHub Pages, templar.red).
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://templar.red",
  // Pages are served from the domain root; set SITE_BASE=/templar-site/ to preview on <user>.github.io/templar-site/.
  base: process.env.SITE_BASE || "/",
  // The pages are hand-set HTML: keep every space and line break exactly as written (Astro 7 defaults to JSX
  // whitespace rules, which glue inline elements together).
  compressHTML: false,
  trailingSlash: "ignore",
  build: { format: "directory" },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
