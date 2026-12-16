"""Тесты поездок: создание, сохранение, список, удаление, права доступа."""
from tests.conftest import TRIP, make_trip, register


def test_trips_require_login(client):
    assert client.get("/api/trips").status_code == 401
    assert client.post("/api/trips", json=TRIP).status_code == 401
    assert client.get("/api/trips/1").status_code == 401
    assert client.delete("/api/trips/1").status_code == 401


def test_create_and_get_trip(client, auth):
    trip = make_trip(client, auth)
    assert trip["city"] == "Санкт-Петербург" and trip["guests"] == 2 and trip["nights"] == 3
    assert trip["name"] == "Санкт-Петербург, 10.01.2027"  # название по умолчанию
    assert trip["items"] == [] and trip["total_cost"] == 0
    again = client.get(f"/api/trips/{trip['id']}", headers=auth).json()
    assert again["start"] == "2027-01-10" and again["end"] == "2027-01-13"


def test_trip_validation(client, auth):
    cases = [
        ({"end": "2027-01-01"}, "раньше"),
        ({"guests": 0}, "от 1 до 20"),
        ({"guests": 21}, "от 1 до 20"),
        ({"city": "   "}, "город"),
    ]
    for over, word in cases:
        r = client.post("/api/trips", json={**TRIP, **over}, headers=auth)
        assert r.status_code == 422, over
        assert word in r.json()["detail"]
    assert client.post("/api/trips", json={**TRIP, "start": "не дата"}, headers=auth).status_code == 422


def test_my_trips_list(client, auth):
    a = make_trip(client, auth, city="Москва")
    b = make_trip(client, auth)
    rows = client.get("/api/trips", headers=auth).json()
    assert [r["id"] for r in rows] == [b["id"], a["id"]]  # новые сверху
    assert rows[0]["items_count"] == 0


def test_rename_trip_saves(client, auth):
    trip = make_trip(client, auth)
    r = client.patch(f"/api/trips/{trip['id']}", json={"name": "Выходные в Питере"}, headers=auth)
    assert r.status_code == 200 and r.json()["name"] == "Выходные в Питере"
    assert client.get("/api/trips", headers=auth).json()[0]["name"] == "Выходные в Питере"
    bad = client.patch(f"/api/trips/{trip['id']}", json={"end": "2027-01-01"}, headers=auth)
    assert bad.status_code == 422


def test_delete_trip(client, auth):
    trip = make_trip(client, auth)
    client.post(f"/api/trips/{trip['id']}/items", json={"ref": "h1"}, headers=auth)
    assert client.delete(f"/api/trips/{trip['id']}", headers=auth).status_code == 204
    assert client.get(f"/api/trips/{trip['id']}", headers=auth).status_code == 404
    assert client.get("/api/trips", headers=auth).json() == []


def test_other_user_has_no_access(client, auth):
    """Чужая поездка недоступна ни для чтения, ни для изменения, ни для удаления."""
    trip = make_trip(client, auth)
    tid = trip["id"]
    client.post(f"/api/trips/{tid}/items", json={"ref": "h1"}, headers=auth)
    other = register(client, email="boris@example.com", name="Борис")
    assert client.get(f"/api/trips/{tid}", headers=other).status_code == 404
    assert client.patch(f"/api/trips/{tid}", json={"name": "взлом"}, headers=other).status_code == 404
    assert client.delete(f"/api/trips/{tid}", headers=other).status_code == 404
    assert client.post(f"/api/trips/{tid}/items", json={"ref": "h2"}, headers=other).status_code == 404
    assert client.delete(f"/api/trips/{tid}/items/1", headers=other).status_code == 404
    assert client.post(f"/api/trips/{tid}/items/1/move", json={"direction": "down"}, headers=other).status_code == 404
    assert client.get("/api/trips", headers=other).json() == []
    # у владельца всё на месте
    mine = client.get(f"/api/trips/{tid}", headers=auth).json()
    assert mine["name"] != "взлом" and len(mine["items"]) == 1
