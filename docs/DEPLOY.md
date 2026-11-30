# Деплой на Cloudflare і підключення адмінки (GitHub App)

Інструкція для першого запуску сайту. Проходьте кроки по черзі: кожен наступний залежить від попереднього.

**Як усе влаштовано**

- Код і контент лежать у GitHub-репозиторії `trypillia-lyceum/trypillia-lyceum-site`.
- Cloudflare (безкоштовний план, Workers) після кожного коміту в `main` сам збирає й публікує сайт.
- Сторінки сайту статичні. На сервері (Cloudflare Worker) працює лише адмінка `/keystatic` та її API `/api/keystatic/*`.
- Адмінка входить через GitHub App. Кожне натискання «Save» в адмінці створює коміт у `main`, після чого Cloudflare перезбирає сайт (зазвичай 1–2 хвилини).

**Що знадобиться**

- Доступ до Cloudflare-акаунта на шкільній пошті (пошта має бути підтверджена).
- GitHub-акаунт з правами адміністратора організації `trypillia-lyceum`.
- 20–30 хвилин.

---

## Крок 1. Cloudflare: підключити репозиторій

1. Увійдіть у [dash.cloudflare.com](https://dash.cloudflare.com).
2. **Workers & Pages** → **Create application** → **Import a repository** (GitHub).
3. Якщо Cloudflare ще не має доступу до GitHub, натисніть **Connect GitHub** і дозвольте доступ до організації `trypillia-lyceum`. Достатньо одного репозиторію `trypillia-lyceum-site`.
4. Виберіть репозиторій `trypillia-lyceum-site`.
5. Налаштування:

   | Поле | Значення |
   | --- | --- |
   | Project name (назва Worker'а) | `trypillia-lyceum-site`. **Саме так**: назва має збігатися з `name` у `wrangler.jsonc`, інакше збірка впаде |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` (стоїть за замовчуванням) |
   | Root directory | порожньо |

6. Розгорніть **Advanced settings** → **Build variables** і додайте:

   | Назва | Значення |
   | --- | --- |
   | `NODE_VERSION` | `24` |

   Astro 7 потрібна версія Node.js ≥ 22.23. Без цієї змінної збірка може впасти.

7. Натисніть **Deploy** і дочекайтеся завершення: статус **Success** у вкладці **Deployments**.
8. Запишіть адресу сайту з картки Worker'а, вона виглядає приблизно так:
   `https://trypillia-lyceum-site.<ваш-піддомен>.workers.dev`

   Далі в інструкції вона називається **`<АДРЕСА>`** (без `/` у кінці).

9. Відкрийте `<АДРЕСА>`: має відкритися головна сторінка ліцею. Адмінка `<АДРЕСА>/keystatic` поки не працюватиме, це нормально.

> **Якщо збірка впала:** відкрийте **Deployments** → невдалий деплой → **View build log** і надішліть розробникові останні 30–50 рядків логу.

---

## Крок 2. GitHub App для адмінки

GitHub App дозволяє адмінці від імені редактора читати й записувати контент у репозиторій.

1. Відкрийте:
   `https://github.com/organizations/trypillia-lyceum/settings/apps/new`
2. Заповніть форму:

   | Поле | Значення |
   | --- | --- |
   | **GitHub App name** | `trypillia-lyceum-keystatic` (або інша унікальна назва латиницею) |
   | **Homepage URL** | `<АДРЕСА>/keystatic` |
   | **Callback URL** | `<АДРЕСА>/api/keystatic/github/oauth/callback` |
   | **Expire user authorization tokens** | залиште увімкненим |
   | **Request user authorization (OAuth) during installation** | ✅ увімкнути |
   | **Webhook → Active** | ❌ вимкнути |

3. **Permissions → Repository permissions:**

   | Дозвіл | Рівень |
   | --- | --- |
   | **Contents** | Read and write |
   | **Metadata** | Read-only (вмикається автоматично) |
   | **Pull requests** | Read-only |

   Решта: **No access**.

4. **Where can this GitHub App be installed?** → **Only on this account**.
5. Натисніть **Create GitHub App**.
6. На сторінці застосунку, що відкриється:
   - скопіюйте **Client ID** і збережіть;
   - натисніть **Generate a new client secret** і скопіюйте **Client secret**. Він показується **один раз**;
   - запишіть **slug** застосунку: це остання частина адреси сторінки `…/settings/apps/<slug>`, наприклад `trypillia-lyceum-keystatic`.
7. У меню зліва **Install App** → **Install** біля `trypillia-lyceum` → **Only select repositories** → `trypillia-lyceum-site` → **Install**.

> Client secret — це пароль. Не надсилайте його в чати й не комітьте в репозиторій. Він потрібен лише на кроці 3.

---

## Крок 3. Cloudflare: змінні середовища

### 3.1. Секрети (потрібні Worker'у під час роботи)

Cloudflare → **Workers & Pages** → `trypillia-lyceum-site` → **Settings** → **Variables and Secrets** → **Add**.
Для кожної змінної виберіть тип **Secret**:

| Назва | Значення |
| --- | --- |
| `KEYSTATIC_GITHUB_CLIENT_ID` | Client ID з кроку 2 |
| `KEYSTATIC_GITHUB_CLIENT_SECRET` | Client secret з кроку 2 |
| `KEYSTATIC_SECRET` | випадковий рядок, див. нижче |

Згенерувати `KEYSTATIC_SECRET` можна в терміналі:

```sh
openssl rand -hex 32
```

Натисніть **Deploy** / **Save**.

### 3.2. Змінні збірки (вбудовуються в сайт під час збірки)

Там само → **Settings** → **Build** → **Variables and secrets** → **Add**:

| Назва | Значення |
| --- | --- |
| `NODE_VERSION` | `24` (якщо ще не додано на кроці 1) |
| `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` | slug застосунку з кроку 2 |
| `SITE_URL` | **можна не задавати**: адреса `https://trypillia-lyceum-site.33216.workers.dev` уже вписана в `astro.config.mjs`. Потрібна лише для власного домену (крок 5) |

### 3.3. Перезібрати сайт

**Deployments** → останній деплой → **⋯** → **Retry build** (або зробіть будь-який коміт у `main`).
Дочекайтеся статусу **Success**.

---

## Крок 4. Перевірка

1. Відкрийте `<АДРЕСА>/keystatic`.
2. Натисніть **Log in with GitHub** і дозвольте доступ. Входьте акаунтом, який має право **Write** у репозиторій.
3. Має відкритися адмінка зі списком розділів: Новини, Педагоги, Розклад дзвінків…
4. Відкрийте **Правила під час тривоги**, додайте в кінець будь-якого пункту крапку чи слово «тест» і натисніть **Save**.
5. Перевірте:
   - у GitHub → репозиторій → **Commits** з'явився новий коміт від вашого імені;
   - у Cloudflare → **Deployments** почалася нова збірка;
   - через 1–2 хвилини зміна видна на головній сторінці (блок «Безпека»).
6. Поверніть текст назад і знову натисніть **Save**.

✅ Якщо все так, адмінка працює і сайт готовий до роботи.

### Типові помилки

| Що бачите | Причина і що робити |
| --- | --- |
| `redirect_uri is not associated with this application` | Callback URL у GitHub App не збігається з адресою сайту. Перевірте крок 2, п. 2: має бути точно `<АДРЕСА>/api/keystatic/github/oauth/callback` |
| Після входу знову кнопка входу або помилка 401 | Не задані або неправильні секрети з кроку 3.1. Після зміни секретів зробіть **Retry build** |
| Адмінка просить встановити застосунок | GitHub App не встановлено на репозиторій (крок 2, п. 7) |
| Редактор не може зберегти зміни | У нього немає права **Write** у репозиторій (див. README → «Як додати редактора») |
| Збірка падає з помилкою про версію Node | Не задано `NODE_VERSION=24` (крок 1, п. 6) |

---

## Крок 5 (пізніше). Власний домен

1. Cloudflare → Worker → **Settings** → **Domains & Routes** → **Add** → **Custom domain** і вкажіть домен.
2. GitHub App → **General** → **Callback URL** → **Add Callback URL**: `https://<домен>/api/keystatic/github/oauth/callback` → **Save changes**. Старий URL можна залишити.
3. Cloudflare → **Settings** → **Build** → змініть `SITE_URL` на `https://<домен>` → **Retry build**.
