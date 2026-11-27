/**
 * Читання контенту, який редагується в адмінці Keystatic.
 * Працює під час збірки (сторінки статичні), тому читає файли з диска.
 */
import { createReader } from '@keystatic/core/reader';
import type { ImageMetadata } from 'astro';
import keystaticConfig from '../../keystatic.config';

export const reader = createReader(process.cwd(), keystaticConfig);

async function required<T>(p: Promise<T | null>, name: string): Promise<T> {
  const v = await p;
  if (!v) throw new Error(`Не знайдено обов’язковий контент: ${name}`);
  return v;
}

export const getSettings = () => required(reader.singletons.settings.read(), 'settings');
export const getHome = () => required(reader.singletons.home.read(), 'home');
export const getAlarm = () => required(reader.singletons.alarm.read(), 'alarm');
export const getBells = () => required(reader.singletons.bells.read(), 'bells');
export const getBus = () => required(reader.singletons.bus.read(), 'bus');
export const getSchoolYear = () => required(reader.singletons.schoolYear.read(), 'schoolYear');

const byOrder = <T extends { order: number | null }>(a: T, b: T) => (a.order ?? 0) - (b.order ?? 0);

export const TEACHER_GROUPS = [
  { key: 'admin', title: 'Адміністрація' },
  { key: 'primary', title: 'Початкова школа' },
  { key: 'subject', title: 'Вчителі-предметники' },
  { key: 'assistant', title: 'Асистенти вчителів' },
] as const;

export async function getTeachers() {
  const all = await reader.collections.teachers.all();
  return all.map((t) => ({ slug: t.slug, ...t.entry })).sort((a, b) => byOrder(a, b) || a.name.localeCompare(b.name, 'uk'));
}

export async function getDocuments() {
  const all = await reader.collections.documents.all();
  return all.map((d) => ({ slug: d.slug, ...d.entry })).sort(byOrder);
}

export async function getOrders() {
  const all = await reader.collections.orders.all();
  return all
    .map((o) => ({ slug: o.slug, ...o.entry }))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || b.number.localeCompare(a.number, 'uk', { numeric: true }));
}

export async function getClasses() {
  const all = await reader.collections.classes.all();
  return all.map((c) => ({ slug: c.slug, ...c.entry })).sort(byOrder);
}

export async function getNews() {
  const all = await reader.collections.news.all();
  return all.map((n) => ({ slug: n.slug, ...n.entry })).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

/* ---------- Зображення ---------- */

// Усі фото, які завантажують через адмінку, лежать у src/assets/images/** —
// так Astro може їх стиснути й перетворити на WebP під час збірки.
const images = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
});

/** Перетворює шлях із Keystatic ("/src/assets/images/news/x.jpg") на зображення для <Image>. */
export function resolveImage(path: string | null | undefined): ImageMetadata | null {
  if (!path) return null;
  const mod = images[path];
  if (!mod) {
    console.warn(`[content] Зображення не знайдено: ${path}`);
    return null;
  }
  return mod.default;
}
