import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';


export default defineConfig({
    root: 'src',
    base: './',
    publicDir: false,
    plugins: [react()],
    server: {
        host: '127.0.0.1',
        port: 5180,
        strictPort: true,
    },
    build: {
        outDir: '../dist',
        emptyOutDir: true,
        assetsInlineLimit: 0,
    },
    test: {
        root: '.',
        environment: 'happy-dom',
    },
});
