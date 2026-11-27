/** Побудова розкладу уроків для сторінки учнів. */
import type { getBells, getClasses } from './content';

type Bells = Awaited<ReturnType<typeof getBells>>;
type SchoolClass = Awaited<ReturnType<typeof getClasses>>[number];

export const DAYS = [
  { key: 'mon', name: 'Понеділок' },
  { key: 'tue', name: 'Вівторок' },
  { key: 'wed', name: 'Середа' },
  { key: 'thu', name: 'Четвер' },
  { key: 'fri', name: 'П’ятниця' },
] as const;

export const SHIFT_NAMES = { '1': 'I зміна', '2': 'II зміна' } as const;

export function bellsFor(bells: Bells, shift: '1' | '2') {
  return shift === '1' ? bells.shift1 : bells.shift2;
}

/** "8:00 – 8:40" */
export const lessonTime = (l: { start: string; end: string }) => `${l.start} – ${l.end}`;

/** Тиждень одного класу: дні → уроки з номером, предметом і часом. Порожні уроки в кінці дня відкидаються. */
export function buildWeek(cls: SchoolClass, bells: Bells) {
  const shift = bellsFor(bells, cls.shift);
  return DAYS.map((d) => {
    const raw = [...(cls[d.key] ?? [])].map((s) => s.trim());
    while (raw.length && !raw[raw.length - 1]) raw.pop();
    return {
      name: d.name,
      lessons: raw.map((subject, i) => ({
        n: i + 1,
        subject: subject || '—',
        empty: !subject,
        time: shift.lessons[i] ? lessonTime(shift.lessons[i]) : '',
      })),
    };
  });
}

export function shiftLabel(cls: SchoolClass, bells: Bells) {
  const first = bellsFor(bells, cls.shift).lessons[0];
  return `${SHIFT_NAMES[cls.shift]}${first ? ` · початок о ${first.start}` : ''}`;
}
