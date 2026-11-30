import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import process from 'node:process';

const configuredSite = (() => {
  try {
    const url = new URL(process.env.SITE_ORIGIN || '');
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.origin : undefined;
  } catch {
    return undefined;
  }
})();

export default defineConfig({
  site: configuredSite,
  // Sesi Astro tidak dipakai: autentikasi admin memakai cookie HMAC sendiri
  // (lihat src/lib/admin-auth.ts). Menonaktifkan sesi mencegah adapter
  // Cloudflare menuntut binding KV "SESSION" yang tidak pernah kita definisikan.
  session: false,
  output: 'server',
  adapter: cloudflare({
    imageService: 'compile',
  }),
  compressHTML: true,
  build: {
    assets: '_astro',
  },
});
