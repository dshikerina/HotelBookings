# TripMix — планировщик поездок

Сайт: `frontend/` (HTML, CSS, JavaScript, карта Google Maps). Сервер: `backend/` (Python, FastAPI, SQLAlchemy).
Сервер сам раздаёт и API, и страницы сайта, поэтому запускается одной командой.

## Инструкция по запуску

1. Нужен Python 3.10+.
2. Из корня проекта:
   ```bash
   cd backend
   python -m venv .venv
   .venv\Scripts\activate          # Windows;  на macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   ```
3. Ключ Google Maps. Скопируйте `backend/.env.example` в `backend/.env` и впишите ключ в `GOOGLE_MAPS_API_KEY=`.
   Как получить ключ: Google Cloud Console → создать проект → включить **Maps JavaScript API** → Credentials → Create API key
   (для работы нужен привязанный платёжный аккаунт; ключ лучше ограничить по HTTP-referrer `http://localhost:8000/*`).
   Без ключа сайт работает, а на месте карты показывается сообщение «Не удалось загрузить карту Google».
4. Запуск:
   ```bash
   uvicorn app.main:app --reload
   ```
   Откройте http://localhost:8000. При первом запуске таблицы создаются автоматически, каталог заполняется (6 отелей, 2 билета, 4 развлечения).
   Автодокументация API: http://localhost:8000/docs
5. Фотографии отелей лежат в `frontend/img/` (папку с картинками из репозитория скопируйте в `frontend/`).

### Другая база данных (MariaDB / MySQL / PostgreSQL)
По умолчанию используется файл SQLite `backend/tripmix.db`. Для MySQL/MariaDB (phpMyAdmin):
1. Создайте базу: `CREATE DATABASE tripmix CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
2. `pip install pymysql`
3. В `backend/.env`: `DATABASE_URL=mysql+pymysql://пользователь:пароль@localhost/tripmix?charset=utf8mb4`
4. Запустите сервер — таблицы создадутся сами. Готовый SQL для ручного импорта: `docs/schema_mysql.sql`.

Для PostgreSQL: `pip install psycopg2-binary`, `DATABASE_URL=postgresql+psycopg2://пользователь:пароль@localhost/tripmix`.

### Обновить каталог
`python -m app.seed --reset` — удалить отели/билеты/развлечения (и точки маршрутов) и заполнить заново из `backend/app/seed.py`.

### Тесты
```bash
cd backend
python -m pytest -q
```

### Если сайт открывают через Live Server
Раскомментируйте строку в `frontend/config.js` (`window.TRIPMIX_API = 'http://localhost:8000'`), а сервер запускайте отдельно.

## Документация
- `docs/DB_SCHEMA.md` — схема БД
- `docs/STRUCTURE.md` — структура кода
- `docs/API.md` — список запросов к серверу
- `docs/ANALYSIS.md` — анализ аналогов
- `docs/TESTING.md` — проверки и результаты
