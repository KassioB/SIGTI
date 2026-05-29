import { defineConfig } from "vite"
import react from "@vitejs/plugin-react-swc"

export default defineConfig({
  plugins: [react()],

  server: {
    host: true,

    proxy: {
      "/api": {
        target: process.env.BACKEND_PROXY_TARGET || "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
})