import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,          // équivaut à 0.0.0.0
    port: 5173,
    strictPort: true,
    hmr: {
      host: "192.168.4.168", // ✅ IP du PC serveur
      protocol: "ws",
      port: 5173,
    },
  },
});
