"""Тесты регистрации и входа."""
from sqlalchemy import select

from app.database import SessionLocal
from app.models import User
from tests.conftest import register


def test_register_ok(client):
    r = client.post("/api/auth/register", json={"name": "Анна", "email": "Anna@Example.com", "password": "secret1"})
    assert r.status_code == 201
    data = r.json()
    assert data["token"] and data["user"]["email"] == "anna@example.com"  # почта приводится к нижнему регистру
    assert "password" not in str(data)


def test_password_stored_as_hash(client):
    register(client, password="secret1")
    with SessionLocal() as db:
        user = db.scalar(select(User))
        assert user.password_hash != "secret1"
        assert user.password_hash.startswith("pbkdf2_sha256$")


def test_register_duplicate_email(client):
    register(client)
    r = client.post("/api/auth/register", json={"name": "Другая", "email": "ANNA@example.com", "password": "secret2"})
    assert r.status_code == 409
    assert "уже зарегистрирован" in r.json()["detail"]


def test_register_validation(client):
    bad = [
        ({"name": "Анна", "email": "не-почта", "password": "secret1"}, "почты"),
        ({"name": "Анна", "email": "a@b.ru", "password": "123"}, "6 символов"),
        ({"name": "  ", "email": "a@b.ru", "password": "secret1"}, "имя"),
    ]
    for body, word in bad:
        r = client.post("/api/auth/register", json=body)
        assert r.status_code == 422
        assert word in r.json()["detail"]


def test_login_ok_and_me(client):
    register(client)
    r = client.post("/api/auth/login", json={"email": "anna@example.com", "password": "secret1"})
    assert r.status_code == 200
    token = r.json()["token"]
    me = client.get("/api/auth/me", headers={"Authorization": "Bearer " + token})
    assert me.status_code == 200 and me.json()["name"] == "Анна"


def test_login_wrong_password_and_unknown_user(client):
    register(client)
    r1 = client.post("/api/auth/login", json={"email": "anna@example.com", "password": "wrong-pass"})
    r2 = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "secret1"})
    assert r1.status_code == r2.status_code == 401
    assert r1.json()["detail"] == r2.json()["detail"]  # не выдаём, есть ли такой аккаунт


def test_me_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer fake"}).status_code == 401


def test_logout_invalidates_token(client, auth):
    assert client.get("/api/auth/me", headers=auth).status_code == 200
    assert client.post("/api/auth/logout", headers=auth).status_code == 204
    assert client.get("/api/auth/me", headers=auth).status_code == 401
