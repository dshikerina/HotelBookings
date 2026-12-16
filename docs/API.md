# API

Формат: JSON. Вход: заголовок `Authorization: Bearer <токен>`, токен выдают `register` и `login`. Ошибки: `{"detail": "текст на русском"}`.
Интерактивная документация: `/docs`.

| Метод и адрес | Вход | Описание |
|---|---|---|
| `POST /api/auth/register` | нет | `{name, email, password}` → `{token, user}`; 409 — почта занята |
| `POST /api/auth/login` | нет | `{email, password}` → `{token, user}`; 401 — неверные данные |
| `GET /api/auth/me` | да | текущий пользователь |
| `POST /api/auth/logout` | да | завершить вход (204) |
| `GET /api/config` | нет | `{google_maps_key, google_map_id}` для карты |
| `GET /api/catalog` | нет | список; параметры `type` (hotel/ticket/fun), `q` (название, адрес, город), `max_price`, `min_rating` (только для отелей) |
| `GET /api/catalog/{код}` | нет | один объект (h1, t1, e1) |
| `GET /api/trips` | да | «Мои поездки» |
| `POST /api/trips` | да | `{city, start, end, guests, name?}` → поездка |
| `GET /api/trips/{id}` | да | поездка: объекты по порядку, стоимость, расстояния |
| `PATCH /api/trips/{id}` | да | сохранить изменения (название, город, даты, гости) |
| `DELETE /api/trips/{id}` | да | удалить поездку (204) |
| `POST /api/trips/{id}/items` | да | `{ref: "h1"}` — добавить в конец плана; 409 — уже в плане |
| `DELETE /api/trips/{id}/items/{point_id}` | да | убрать объект, порядок пересчитывается |
| `POST /api/trips/{id}/items/{point_id}/move` | да | `{direction: "up" \| "down"}` — «Вверх» / «Вниз» |

Ответ по поездке: `{id, name, city, start, end, guests, nights, items: [{id, point_id, position, type, name, addr, price, cost, lat, lng, leg_km, ...}], total_cost, distance_km}`.
