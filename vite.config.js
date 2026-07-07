import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// [INIT]: Daftarkan plugin React dan Tailwind v4 ke dalam konfigurasi Vite
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
