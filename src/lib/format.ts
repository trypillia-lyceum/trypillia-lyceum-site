/** Допоміжні функції форматування (українська мова). */

const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];

/** "2026-09-01" → "1 вересня 2026" */
export function formatDateLong(iso: string | null | undefined) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "2026-09-01" → "01.09.2026" */
export function formatDateShort(iso: string | null | undefined) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** Ініціали як у макеті: перша літера імені + перша літера прізвища ("Кухарчук Руслана" → "РК"). */
export function initials(fullName: string) {
  const w = fullName.trim().split(/\s+/);
  return w.length >= 2 ? w[1][0] + w[0][0] : w[0][0];
}

/** Перша частина посади до « · » ("Директор · вчитель хімії" → "Директор"). */
export function primaryRole(role: string) {
  return role.split('·')[0].trim();
}

/** Телефон для посилання tel: */
export function telHref(phone: string) {
  return 'tel:' + phone.replace(/[^\d+]/g, '');
}

/** Документ має або зовнішнє посилання, або завантажений файл. */
export function docHref(d: { link?: string | null; file?: string | null }) {
  return d.file || d.link || '';
}

export function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

/** Шлях сторінки без «.html» і «/index» ("/team.html" → "/team", "/index.html" → "/"). */
export function cleanPath(pathname: string) {
  const p = pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
  return p || '/';
}
