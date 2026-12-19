import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function createBuildMetaPlugin(buildId: string, buildTag: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'inans-build-meta',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    transformIndexHtml(html) {
      return html.replace(/__INANS_BUILD_TAG__/g, buildTag);
    },
    closeBundle() {
      const resolvedOutDir = path.resolve(process.cwd(), outDir);
      fs.mkdirSync(resolvedOutDir, { recursive: true });

      fs.writeFileSync(
        path.join(resolvedOutDir, 'build-meta.json'),
        JSON.stringify({ buildId, buildTag }, null, 2),
        'utf8'
      );

      // Stamp the single-file service worker with the unique build ID/tag so every
      // deploy produces a byte-different /sw.js with zero external importScripts.
      const sourceSwPath = path.resolve(process.cwd(), 'public', 'sw.js');
      if (fs.existsSync(sourceSwPath)) {
        const template = fs.readFileSync(sourceSwPath, 'utf8');
        const stamped = template
          .replace(/__INANS_BUILD_ID__/g, buildId)
          .replace(/__INANS_BUILD_TAG__/g, buildTag);
        fs.writeFileSync(path.join(resolvedOutDir, 'sw.js'), stamped, 'utf8');
      }

      // Remove any leftover legacy Workbox/cleanup artifacts from prior builds.
      for (const entry of fs.readdirSync(resolvedOutDir)) {
        if (
          entry === 'sw-cleanup.js' ||
          entry === 'registerSW.js' ||
          /^workbox-[^/\\]+\.js(?:\.map)?$/.test(entry)
        ) {
          fs.rmSync(path.join(resolvedOutDir, entry), { force: true });
        }
      }
    },
  };
}

export default defineConfig(() => {
  const APP_BUILD_ID = process.env.INANS_BUILD_ID || new Date().toISOString();
  const APP_BUILD_TAG = 'b' + APP_BUILD_ID.replace(/[^a-zA-Z0-9]/g, '').slice(0, 17);

  return {
    plugins: [
      react(),
      tailwindcss(),
      createBuildMetaPlugin(APP_BUILD_ID, APP_BUILD_TAG),
    ],
    define: {
      '__APP_BUILD_ID__': JSON.stringify(APP_BUILD_ID),
      '__APP_BUILD_TAG__': JSON.stringify(APP_BUILD_TAG),
    },
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), '.'),
      },
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'motion/react',
        'react-markdown',
        'lucide-react',
        'clsx',
        'tailwind-merge',
        'socket.io-client',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
