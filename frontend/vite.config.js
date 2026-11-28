import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The backend only allows the frontend's exact address (FRONTEND_URL, default http://localhost:5173).
  // If port 5173 is busy, stop with an error instead of quietly moving to 5174, where API calls would be blocked.
  server: { strictPort: true },
});
