# Архитектура
```mermaid
flowchart TD
 Browser[Vue / Nuxt pages] -->|HTTP + SSR| Nitro[Nitro API]
 Browser --> Pure[shared rules]
 Nitro --> Auth[Session cookie and role checks]
 Nitro --> Pure
 Nitro --> Data[Parameterized SQL / pg]
 Data --> PG[(PostgreSQL)]
 Data -. local test .-> PGlite[(PGlite)]
```
Публичные страницы SSR-first. Закрытое рабочее пространство проверяет сессию в middleware и при каждом API-вызове; вкладки и кнопки не являются границей безопасности. Связи: users → sessions / requests / comments / notifications; requests → comments / attachments / notifications; categories и SLA — справочные сущности, SLA рассчитывается при создании.

Правила переходов статуса и доступности вынесены в shared/workflow.ts, не зависят от Vue/Nitro. Клиент хранит данные пользователя как state, фильтр как query URL, состояние формы локально, сущности и версии — на сервере. Data access использует параметры SQL. optimistic concurrency обеспечивается версией заявки и условным UPDATE. Уникальность пары запроса, автора и client_key защищает комментарии от повторной отправки. Эскалация требует причины; уведомления привязаны к запросу и получателю.

ADR-01: модуль business rules в shared — повторное использование в тестах и простая независимость; прямое копирование правил между сервером и UI не допускается.
ADR-02: PostgreSQL — FK, типы, ограничения; PGlite для малых локальных тестов, Docker Compose для внешнего БД-сервиса.
ADR-03: SSR для статей и landing, защищённые страницы проверяют сессию; публичная навигация без автоматического prefetch, чтобы не загружать скрытые страницы без намерения пользователя.
