"""Общие настройки тестов: отдельная временная БД, свежий каталог для каждого теста."""
import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["GOOGLE_MAPS_API_KEY"] = "test-key"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.main import app, init_db  # noqa: E402


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    init_db()
    with TestClient(app) as c:
        yield c


def register(client, email="anna@example.com", name="Анна", password="secret1"):
    r = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
    assert r.status_code == 201, r.text
    return {"Authorization": "Bearer " + r.json()["token"]}


@pytest.fixture()
def auth(client):
    """Заголовок входа для пользователя Анна."""
    return register(client)


TRIP = {"city": "Санкт-Петербург", "start": "2027-01-10", "end": "2027-01-13", "guests": 2}


def make_trip(client, headers, **over):
    r = client.post("/api/trips", json={**TRIP, **over}, headers=headers)
    assert r.status_code == 201, r.text
    return r.json()
