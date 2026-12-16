"""Настройки приложения. Значения берутся из переменных окружения или файла backend/.env."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent  # папка backend/
ROOT_DIR = BASE_DIR.parent  # корень проекта


def _load_env_file() -> None:
    """Прочитать backend/.env (строки вида КЛЮЧ=значение), не перезаписывая уже заданные переменные."""
    path = BASE_DIR / ".env"
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_env_file()

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'tripmix.db'}")
SESSION_DAYS = int(os.getenv("SESSION_DAYS", "7"))
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "")
GOOGLE_MAP_ID = os.getenv("GOOGLE_MAP_ID", "DEMO_MAP_ID")
FRONTEND_DIR = Path(os.getenv("FRONTEND_DIR", str(ROOT_DIR / "frontend")))
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
