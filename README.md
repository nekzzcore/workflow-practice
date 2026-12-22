# WorkFlow — сервис заявок
Учебный проект производственной практики Octagon, Frontend, уровни 5, 6, 8, 9. Рабочий прототип с публичными SSR-страницами и закрытым журналом. Написан с нуля, поскольку в старых сдачах ссылались на другие учебные проекты. Данные в примерах синтетические.

## Быстрый запуск на Linux
Требуется Node.js 24 и npm. В корне проекта:
```bash
npm ci
npm run build
mkdir -p .data
WORKFLOW_DEMO=1 WORKFLOW_DB_PATH=.data/demo HOST=127.0.0.1 PORT=3000 node .output/server/index.mjs
```
Открыть http://127.0.0.1:3000. Этот режим использует локальный PostgreSQL-совместимый PGlite; для отдельного PostgreSQL используется Docker Compose или DATABASE_URL. Локальная демо-база сохраняется в .data. Для чистого прогона используйте другой путь.

## PostgreSQL / Docker
```bash
cp .env.example .env
# Укажите два новых случайных URL-safe пароля в .env:
# DB_PASSWORD — пароль базы, DEMO_PASSWORD — пароль демонстрационных аккаунтов.
docker compose up --build
```
Публичный хостинг должен иметь HTTPS, собственную переменную DATABASE_URL и WORKFLOW_SECURE_COOKIE=1; не используйте локальный демо-пароль в реальном развертывании. Режим WORKFLOW_DEMO создаёт только синтетические аккаунты.

## Роли демонстрации
- client@example.test: свои заявки, комментарии, вложения.
- operator@example.test: журнал, регистрация и назначение заявок.
- agent@example.test: назначенные ему заявки, изменение статуса.
- admin@example.test: журнал, настройки SLA, аналитика.
Локальный пароль по умолчанию: demo-workflow-local (только для специально включённого учебного режима; в Docker задаётся DEMO_PASSWORD).

## Стек и структура
Nuxt 4, Nitro, Vue 3, TypeScript, PostgreSQL, Zod, Vitest, Playwright. server/database — схема, server/api — HTTP API, server/utils — БД и сессия; shared — чистые правила, типы и данные статей; app — интерфейс, middleware и composables. Подробнее: ARCHITECTURE.md и TRADEOFFS.md.

## Проверки
```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```
Для E2E запускается отдельное приложение на :3100 с временной БД. Для PostgreSQL можно задать DATABASE_URL на пустую тестовую БД. Никогда не используйте рабочую БД для тестирования. Набор покрывает роли, повтор комментария, конфликт версии, API-ошибку, эскалацию, SLA, вложения и публичный SSR.

## Демонстрация
См. docs/DEMO.md и docs/screens. Отчёт по тестам, ограничения и соответствие требованиям: docs/REPORT.md. Замеры до/после — docs/PERFORMANCE.md. AI_USED.md честно фиксирует применение ИИ.

## Ограничения
Это учебный прототип. Figma не отобразилась в облачном браузере из-за отсутствия WebGL, точность соответствия макету не проверена. Данные, UI и сценарии проверены локально. Полноценный production deploy/CI удалённого репозитория не подтверждены. Требуется независимая проверка защиты (ограничение частоты входа, проверки MIME по содержимому, атомарные лимиты вложений при высокой параллельной нагрузке), управление секретами и резервные копии перед использованием реальных данных.
