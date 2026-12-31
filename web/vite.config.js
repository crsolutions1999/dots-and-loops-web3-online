import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "./",
  // the game logic lives in ../mobile/src, so find its libraries here
  resolve: { dedupe: ["nostr-tools"] },
  server: { fs: { allow: [".."] } },
});
