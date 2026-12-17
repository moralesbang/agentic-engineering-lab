import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import react from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig } from "vite"

export default defineConfig(({ command }) => ({
  ssr: { external: ["argon2"] },
  server: {
    cors: false,
    port: 3000,
    host: "127.0.0.1",
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/*.db*"] },
  },
  plugins: [
    tailwindcss(),
    tanstackStart(),
    // Use Start directly in development. In production, route to the built SSR
    // handler explicitly so Nitro does not fetch its own URL.
    command === "build" &&
      nitro({
        config: { preset: "bun", renderer: { entry: "./nitro-renderer.mjs" } },
      }),
    react(),
  ],
}))
