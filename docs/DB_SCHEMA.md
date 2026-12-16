# Схема базы данных

Диаграмма: `er_diagram.png` (исходник `er.dot`). SQL для MySQL/MariaDB: `schema_mysql.sql` (создаётся из `backend/app/models.py`).

```mermaid
erDiagram
    users ||--o{ sessions : "входы"
    users ||--o{ trips : "поездки"
    trips ||--o{ route_points : "точки маршрута"
    route_points }o..|| hotels : "object_type=hotel"
    route_points }o..|| tickets : "object_type=ticket"
    route_points }o..|| entertainments : "object_type=fun"
```

## Таблицы

| Таблица | Назначение | Поля |
|---|---|---|
| `users` | Пользователи | id, name, email (уникальный), password_hash, is_admin, created_at |
| `sessions` | Входы в аккаунт | id, user_id → users, token_hash (хэш токена), created_at, expires_at |
| `hotels` | Отели | id, name, city, address, description, price (за ночь), rating (0–5), lat, lng, photos (JSON), pic |
| `tickets` | Билеты | id, kind (тип), direction (направление), travel_date, price (за человека), address, description, lat, lng, pic |
| `entertainments` | Развлечения | id, name, city, address, description, work_hours, price (за человека), lat, lng, pic |
| `trips` | Поездки | id, user_id → users, name, city, start_date, end_date, guests, created_at |
| `route_points` | Точки маршрута | id, trip_id → trips, object_type, object_id, position, lat, lng |

## Правила
- Пароль хранится как `pbkdf2_sha256$итерации$соль$хэш`. Сам пароль в БД не попадает.
- В `sessions` лежит SHA-256 хэша токена: утечка таблицы не даёт войти в аккаунт.
- `route_points`: уникальна пара (trip_id, object_type, object_id), поэтому один объект нельзя добавить в поездку дважды. `position` — порядок посещения 1, 2, 3…, при удалении номера пересчитываются. Координаты копируются из объекта при добавлении.
- `object_id` указывает на одну из трёх таблиц каталога в зависимости от `object_type`, поэтому внешнего ключа на него нет, существование объекта проверяет сервер.
- Удаление пользователя удаляет его входы и поездки, удаление поездки — её точки (`ON DELETE CASCADE`).
- Код объекта в API: `h<id>` — отель, `t<id>` — билет, `e<id>` — развлечение (h1, t2, e3).
- `tickets.travel_date` в справочнике пустая: дата билета зависит от дат поездки.
