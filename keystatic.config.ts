import { config, collection, singleton, fields } from '@keystatic/core';

/**
 * Схеми контенту для адмінки /keystatic.
 * Під час локальної розробки (npm run dev) зміни пишуться у файли на диску,
 * на сайті — комітяться в GitHub, після чого Cloudflare автоматично перезбирає сайт.
 */
const REPO = 'trypillia-lyceum/trypillia-lyceum-site' as const;

const imageDir = (name: string) => ({
  directory: `src/assets/images/${name}`,
  publicPath: `/src/assets/images/${name}/`,
});

const pdfDir = (name: string) => ({
  directory: `public/files/${name}`,
  publicPath: `/files/${name}/`,
  validation: { isRequired: false },
});

const lessonsField = (label: string) =>
  fields.array(fields.text({ label: 'Урок' }), {
    label,
    description: 'По одному уроку в рядку, по порядку. Порожній рядок — «вікно» (немає уроку).',
    itemLabel: (props) => props.value || '— вікно —',
  });

const timeField = (label: string) =>
  fields.text({
    label,
    description: 'Формат 8:00 або 12:15',
    validation: { isRequired: true, pattern: { regex: /^\d{1,2}:\d{2}$/, message: 'Вкажіть час у форматі 8:00' } },
  });

const bellShift = (label: string) =>
  fields.object(
    {
      title: fields.text({ label: 'Назва', validation: { isRequired: true } }),
      classesLabel: fields.text({ label: 'Для яких класів', description: 'Наприклад: 1–5 класи' }),
      lessons: fields.array(
        fields.object({
          start: timeField('Початок уроку'),
          end: timeField('Кінець уроку'),
          breakMinutes: fields.integer({
            label: 'Перерва після уроку (хв)',
            description: 'Залиште порожнім для останнього уроку',
            validation: { min: 0, max: 120 },
          }),
        }),
        {
          label: 'Уроки',
          itemLabel: (p) => `${p.fields.start.value} – ${p.fields.end.value}`,
        },
      ),
    },
    { label },
  );

const timedStops = (label: string) =>
  fields.array(
    fields.object({
      time: timeField('Час'),
      route: fields.text({ label: 'Зупинка / маршрут', validation: { isRequired: true } }),
    }),
    { label, itemLabel: (p) => `${p.fields.time.value} — ${p.fields.route.value}` },
  );

export default config({
  storage: import.meta.env.DEV ? { kind: 'local' } : { kind: 'github', repo: REPO },
  locale: 'uk-UA',
  ui: {
    brand: { name: 'Трипільський ліцей' },
    navigation: {
      'Новини і документи': ['news', 'orders', 'documents'],
      'Колектив і розклад': ['teachers', 'classes', 'bells', 'bus', 'schoolYear'],
      'Сторінки й налаштування': ['home', 'alarm', 'settings'],
    },
  },

  collections: {
    news: collection({
      label: 'Новини',
      slugField: 'title',
      path: 'content/news/*',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'date'],
      schema: {
        title: fields.slug({
          name: { label: 'Заголовок', validation: { isRequired: true } },
          slug: { label: 'Адреса сторінки', description: 'Латиницею, створюється автоматично з заголовка' },
        }),
        date: fields.date({ label: 'Дата', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        summary: fields.text({
          label: 'Короткий опис',
          description: '1–2 речення для списку новин і для соцмереж',
          multiline: true,
          validation: { isRequired: true, length: { max: 300 } },
        }),
        cover: fields.image({ label: 'Обкладинка (необов’язково)', ...imageDir('news') }),
        coverAlt: fields.text({ label: 'Опис обкладинки', description: 'Що зображено на фото (для незрячих читачів)' }),
        content: fields.markdoc({
          label: 'Текст новини',
          options: { image: false },
        }),
        gallery: fields.array(
          fields.object({
            image: fields.image({ label: 'Фото', ...imageDir('news'), validation: { isRequired: true } }),
            alt: fields.text({ label: 'Опис фото' }),
          }),
          { label: 'Галерея (необов’язково)', itemLabel: (p) => p.fields.alt.value || 'Фото' },
        ),
      },
    }),

    orders: collection({
      label: 'Накази та витяги',
      slugField: 'title',
      path: 'content/orders/*',
      format: 'yaml',
      columns: ['title', 'number', 'date'],
      schema: {
        kind: fields.select({
          label: 'Тип',
          options: [
            { label: 'Наказ', value: 'order' },
            { label: 'Витяг', value: 'extract' },
          ],
          defaultValue: 'order',
        }),
        number: fields.text({ label: 'Номер', validation: { isRequired: true } }),
        date: fields.date({ label: 'Дата', validation: { isRequired: true } }),
        title: fields.slug({
          name: { label: 'Назва', validation: { isRequired: true } },
          slug: { label: 'Технічна назва (латиницею)', description: 'Створюється автоматично. Після створення краще не змінювати.' },
        }),
        file: fields.file({ label: 'PDF-файл', ...pdfDir('orders'), validation: { isRequired: true } }),
      },
    }),

    documents: collection({
      label: 'Установчі документи',
      slugField: 'title',
      path: 'content/documents/*',
      format: 'yaml',
      columns: ['title', 'order'],
      schema: {
        title: fields.slug({
          name: { label: 'Назва', validation: { isRequired: true } },
          slug: { label: 'Технічна назва (латиницею)', description: 'Створюється автоматично. Після створення краще не змінювати.' },
        }),
        tag: fields.text({ label: 'Мітка', description: 'Коротке слово над назвою: Статут, Положення…' }),
        description: fields.text({ label: 'Опис', multiline: true }),
        link: fields.url({ label: 'Посилання', description: 'Наприклад, на Google Docs. Або завантажте файл нижче.' }),
        file: fields.file({ label: 'Або файл', ...pdfDir('documents') }),
        actionLabel: fields.text({ label: 'Текст кнопки', defaultValue: 'Переглянути' }),
        soon: fields.checkbox({
          label: 'Незабаром',
          description: 'Документ ще не готовий — замість кнопки показується «Незабаром»',
        }),
        order: fields.integer({ label: 'Порядок', description: 'Менше число — вище у списку', defaultValue: 10 }),
        showOnHome: fields.checkbox({ label: 'Показувати на головній', defaultValue: true }),
        homeDescription: fields.text({
          label: 'Короткий опис для головної',
          description: 'Якщо порожньо — береться звичайний опис',
        }),
      },
    }),

    teachers: collection({
      label: 'Педагоги',
      slugField: 'name',
      path: 'content/teachers/*',
      format: 'yaml',
      columns: ['name', 'group', 'order'],
      schema: {
        name: fields.slug({
          name: { label: 'Прізвище, ім’я, по батькові', validation: { isRequired: true } },
          slug: { label: 'Технічна назва (латиницею)', description: 'Створюється автоматично. Після створення краще не змінювати.' },
        }),
        role: fields.text({
          label: 'Посада / предмети',
          description: 'Кілька посад розділяйте « · ». На головній показується лише перша.',
        }),
        group: fields.select({
          label: 'Група',
          options: [
            { label: 'Адміністрація', value: 'admin' },
            { label: 'Початкова школа', value: 'primary' },
            { label: 'Вчителі-предметники', value: 'subject' },
            { label: 'Асистенти вчителів', value: 'assistant' },
          ],
          defaultValue: 'subject',
        }),
        photo: fields.image({ label: 'Фото (необов’язково)', ...imageDir('teachers') }),
        order: fields.integer({ label: 'Порядок у групі', defaultValue: 10 }),
      },
    }),

    classes: collection({
      label: 'Класи й розклад уроків',
      slugField: 'name',
      path: 'content/classes/*',
      format: 'yaml',
      columns: ['name', 'shift'],
      schema: {
        name: fields.slug({
          name: { label: 'Клас', description: 'Наприклад: 1, 5, 9-А, 11', validation: { isRequired: true } },
          slug: { label: 'Технічна назва (латиницею)', description: 'Створюється автоматично. Після створення краще не змінювати.' },
        }),
        shift: fields.select({
          label: 'Зміна',
          options: [
            { label: 'I зміна', value: '1' },
            { label: 'II зміна', value: '2' },
          ],
          defaultValue: '1',
        }),
        order: fields.integer({ label: 'Порядок', description: 'Порядок кнопки класу', defaultValue: 10 }),
        mon: lessonsField('Понеділок'),
        tue: lessonsField('Вівторок'),
        wed: lessonsField('Середа'),
        thu: lessonsField('Четвер'),
        fri: lessonsField('П’ятниця'),
        pdf: fields.file({ label: 'PDF розкладу (необов’язково)', ...pdfDir('schedule') }),
      },
    }),
  },

  singletons: {
    settings: singleton({
      label: 'Налаштування сайту',
      path: 'content/settings',
      format: 'yaml',
      schema: {
        shortName: fields.text({ label: 'Коротка назва', validation: { isRequired: true } }),
        fullName: fields.text({ label: 'Повна назва закладу', multiline: true, validation: { isRequired: true } }),
        ownerLine: fields.text({ label: 'Підпис під логотипом', description: 'Наприклад: Українська міська рада · Обухівський р-н' }),
        address: fields.text({ label: 'Адреса (вулиця, село)', validation: { isRequired: true } }),
        region: fields.text({ label: 'Район, область, індекс' }),
        email: fields.text({ label: 'Електронна пошта' }),
        phone: fields.text({
          label: 'Телефон',
          description: 'Якщо порожньо — телефон ніде не показується',
        }),
        facebookUrl: fields.url({ label: 'Посилання на Facebook' }),
        mapsUrl: fields.url({ label: 'Посилання на Google Maps' }),
        mapQuery: fields.text({
          label: 'Точка на карті',
          description: 'Координати з Google Maps (наприклад 50.117034,30.7837983) або адреса. Координати точніші.',
        }),
        antiCorruptionUrl: fields.url({ label: 'Посилання «Повідомити про корупцію»' }),
      },
    }),

    home: singleton({
      label: 'Головна сторінка',
      path: 'content/home',
      format: 'yaml',
      schema: {
        eyebrow: fields.text({ label: 'Надпис над заголовком' }),
        title: fields.text({ label: 'Заголовок', validation: { isRequired: true } }),
        subtitle: fields.text({ label: 'Підзаголовок', multiline: true }),
        values: fields.array(fields.text({ label: 'Цінність' }), {
          label: 'Що для нас важливо',
          itemLabel: (p) => p.value,
        }),
        resources: fields.array(
          fields.object({
            title: fields.text({ label: 'Назва', validation: { isRequired: true } }),
            url: fields.url({ label: 'Посилання', validation: { isRequired: true } }),
          }),
          { label: 'Корисні ресурси', itemLabel: (p) => p.fields.title.value },
        ),
      },
    }),

    alarm: singleton({
      label: 'Правила під час тривоги',
      path: 'content/alarm',
      format: 'yaml',
      schema: {
        title: fields.text({ label: 'Заголовок' }),
        rules: fields.array(fields.text({ label: 'Пункт', multiline: true }), {
          label: 'Пункти',
          itemLabel: (p) => p.value,
        }),
      },
    }),

    bells: singleton({
      label: 'Розклад дзвінків',
      path: 'content/bells',
      format: 'yaml',
      schema: {
        shift1: bellShift('I зміна'),
        shift2: bellShift('II зміна'),
      },
    }),

    bus: singleton({
      label: 'Шкільний автобус',
      path: 'content/bus',
      format: 'yaml',
      schema: {
        note: fields.text({ label: 'Примітка біля заголовка', description: 'Наприклад: 2026/2027 н. р. · щодня з понеділка по п’ятницю' }),
        shifts: fields.array(
          fields.object({
            title: fields.text({ label: 'Зміна', validation: { isRequired: true } }),
            drivers: fields.array(
              fields.object({
                driver: fields.text({ label: 'Водій', validation: { isRequired: true } }),
                pickup: timedStops('Підвіз (до ліцею)'),
                dropoff: timedStops('Розвіз (додому)'),
              }),
              { label: 'Рейси', itemLabel: (p) => `Водій: ${p.fields.driver.value}` },
            ),
          }),
          { label: 'Зміни', itemLabel: (p) => p.fields.title.value },
        ),
      },
    }),

    schoolYear: singleton({
      label: 'Навчальний рік',
      path: 'content/school-year',
      format: 'yaml',
      schema: {
        year: fields.text({ label: 'Навчальний рік', description: 'Наприклад: 2026/2027', validation: { isRequired: true } }),
        scheduleCaption: fields.text({ label: 'Підпис до розкладу уроків', description: 'Наприклад: I семестр 2026/2027 н. р.' }),
        intro: fields.text({ label: 'Вступний текст', multiline: true }),
        semesters: fields.array(
          fields.object({
            name: fields.text({ label: 'Назва' }),
            dates: fields.text({ label: 'Дати', description: 'Наприклад: 01.09 – 25.12.2026' }),
          }),
          { label: 'Семестри', itemLabel: (p) => `${p.fields.name.value}: ${p.fields.dates.value}` },
        ),
        holidays: fields.array(
          fields.object({
            name: fields.text({ label: 'Назва' }),
            dates: fields.text({ label: 'Дати' }),
          }),
          { label: 'Канікули', itemLabel: (p) => `${p.fields.name.value}: ${p.fields.dates.value}` },
        ),
      },
    }),
  },
});
