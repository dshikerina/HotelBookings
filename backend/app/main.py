"""Точка входа: приложение FastAPI. Раздаёт API (/api/...) и страницы сайта из папки frontend."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import config
from .database import Base, SessionLocal, engine
from .routers import auth, catalog, trips
from .seed import seed_if_empty


def init_db() -> None:
    """Создать таблицы и заполнить каталог, если он пуст."""
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_if_empty(db)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="TripMix API", version="1.0", lifespan=lifespan)

if config.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.CORS_ORIGINS,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    """Ошибки проверки данных — одним понятным сообщением на русском (поле detail)."""
    message = "Проверьте правильность введённых данных."
    for err in exc.errors():
        text = str(err.get("msg", ""))
        if text.startswith("Value error, "):
            message = text[len("Value error, "):]
            break
    return JSONResponse(status_code=422, content={"detail": message})


@app.get("/api/config", tags=["config"])
def public_config():
    """Настройки для браузера: ключ и идентификатор карты Google Maps."""
    return {"google_maps_key": config.GOOGLE_MAPS_API_KEY, "google_map_id": config.GOOGLE_MAP_ID}


app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(trips.router)

if config.FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=config.FRONTEND_DIR, html=True), name="site")
