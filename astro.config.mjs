// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';

// Адреса сайту: потрібна для sitemap і Open Graph.
// Коли з'явиться власний домен, змініть її тут (або змінною SITE_URL у Cloudflare → Build variables).
const SITE = process.env.SITE_URL || 'https://trypillia-lyceum-site.33216.workers.dev';

// Локальна розробка (`npm run dev`) працює на звичайному Node.js без Cloudflare-адаптера:
// так адмінка Keystatic у локальному режимі може записувати файли прямо на диск.
// Збірка (`npm run build`) завжди використовує Cloudflare-адаптер.
const isDev = process.argv.includes('dev');

export default defineConfig({
  site: SITE,
  // Усі сторінки збираються статично. На сервері (Cloudflare Worker) працюють лише
  // маршрути адмінки Keystatic: /keystatic і /api/keystatic — вони позначені prerender: false.
  output: 'static',
  adapter: isDev
    ? undefined
    : cloudflare({
        // Фото стискаються під час збірки (sharp), платний Cloudflare Images не потрібен.
        imageService: 'compile',
        // @ts-expect-error — false вимикає binding Cloudflare Images (типи адаптера цього ще не описують)
        imagesBindingName: false,
        // Під час збірки читаємо контент із файлів через Node.js.
        prerenderEnvironment: 'node',
      }),
  // Сесії Astro не використовуються — тож не потрібне сховище KV.
  session: false,
  integrations: [
    react(),
    keystatic(),
    sitemap({
      filter: (page) => !page.includes('/keystatic'),
    }),
  ],
  // Сторінки збираються як team.html і відкриваються за адресою /team без перенаправлень
  // (Cloudflare за замовчуванням переадресовує /team → /team/ для папок team/index.html).
  trailingSlash: 'never',
  build: { format: 'file' },
  env: {
    schema: {},
    validateSecrets: false,
  },
});
