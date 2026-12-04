import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      usePolling: process.env.CHOKIDAR_USEPOLLING === "true",
      interval: 300,
      ignored: ["**/conteudo/**", "**/node_modules/**"],
    },
  },
  test: {
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**"],
  },
} as any);
