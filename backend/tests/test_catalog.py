"""Тесты каталога: наполнение БД, поиск и фильтры."""


def ids(rows):
    return [x["id"] for x in rows]


def test_catalog_seeded(client):
    rows = client.get("/api/catalog").json()
    assert len(rows) == 12
    assert len(client.get("/api/catalog?type=hotel").json()) == 6
    assert len(client.get("/api/catalog?type=ticket").json()) == 2
    assert len(client.get("/api/catalog?type=fun").json()) == 4


def test_catalog_open_without_login(client):
    assert client.get("/api/catalog?type=hotel").status_code == 200


def test_search_by_name_case_insensitive_cyrillic(client):
    assert ids(client.get("/api/catalog", params={"q": "ЭРМИТАЖ"}).json()) == ["e1"]
    assert ids(client.get("/api/catalog", params={"type": "hotel", "q": "канал"}).json()) == ["h5"]


def test_search_by_city_and_address(client):
    assert len(client.get("/api/catalog", params={"type": "hotel", "q": "Санкт-Петербург"}).json()) == 6
    assert ids(client.get("/api/catalog", params={"type": "hotel", "q": "Лиговский"}).json()) == ["h6"]
    assert client.get("/api/catalog", params={"type": "hotel", "q": "Москва"}).json() == []


def test_filter_price(client):
    rows = client.get("/api/catalog", params={"type": "hotel", "max_price": 3500}).json()
    assert ids(rows) == ["h2", "h4", "h6"]


def test_filter_rating(client):
    rows = client.get("/api/catalog", params={"type": "hotel", "min_rating": 4.5}).json()
    assert ids(rows) == ["h2", "h3", "h5"]


def test_filters_combined(client):
    rows = client.get("/api/catalog", params={"type": "hotel", "max_price": 4600, "min_rating": 4.5}).json()
    assert ids(rows) == ["h2", "h5"]


def test_catalog_item_and_unknown(client):
    item = client.get("/api/catalog/h2").json()
    assert item["name"] == "Отель «Друзья на Фонтанке»" and item["price"] == 3000
    assert client.get("/api/catalog/h999").status_code == 404
    assert client.get("/api/catalog/xyz").status_code == 404


def test_catalog_bad_type(client):
    r = client.get("/api/catalog?type=spaceship")
    assert r.status_code == 422 and "тип" in r.json()["detail"].lower()


def test_ticket_and_fun_format(client):
    t = client.get("/api/catalog/t1").json()
    assert t["name"] == "Поезд Москва — Санкт-Петербург"
    e = client.get("/api/catalog/e1").json()
    assert "Время работы: 10:30–18:00." in e["desc"]
