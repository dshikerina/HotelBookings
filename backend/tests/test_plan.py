"""Тесты логики плана: добавление, удаление, порядок, стоимость, расстояния."""
from app.services import haversine_km
from tests.conftest import make_trip


def add(client, auth, tid, ref):
    return client.post(f"/api/trips/{tid}/items", json={"ref": ref}, headers=auth)


def refs(trip):
    return [x["id"] for x in trip["items"]]


def test_add_items_keeps_order(client, auth):
    tid = make_trip(client, auth)["id"]
    add(client, auth, tid, "h2")
    add(client, auth, tid, "e1")
    trip = add(client, auth, tid, "t1").json()
    assert refs(trip) == ["h2", "e1", "t1"]
    assert [x["position"] for x in trip["items"]] == [1, 2, 3]


def test_add_duplicate_and_unknown(client, auth):
    tid = make_trip(client, auth)["id"]
    assert add(client, auth, tid, "h1").status_code == 201
    dup = add(client, auth, tid, "h1")
    assert dup.status_code == 409 and "уже в плане" in dup.json()["detail"]
    assert add(client, auth, tid, "h999").status_code == 404
    assert add(client, auth, tid, "мусор").status_code == 404


def test_cost_hotel_per_night_others_per_guest(client, auth):
    # 3 ночи, 2 путешественника: отель 3000*3 + билет 3200*2 + развлечение 700*2
    tid = make_trip(client, auth)["id"]
    add(client, auth, tid, "h2")
    add(client, auth, tid, "t1")
    trip = add(client, auth, tid, "e1").json()
    assert [x["cost"] for x in trip["items"]] == [9000, 6400, 1400]
    assert trip["total_cost"] == 16800


def test_minimum_one_night(client, auth):
    tid = make_trip(client, auth, start="2027-02-01", end="2027-02-01", guests=1)["id"]
    trip = add(client, auth, tid, "h2").json()
    assert trip["nights"] == 1 and trip["total_cost"] == 3000


def test_distance(client, auth):
    tid = make_trip(client, auth)["id"]
    add(client, auth, tid, "t1")
    trip = add(client, auth, tid, "t2").json()  # оба билета — Московский вокзал
    assert trip["distance_km"] == 0
    trip = add(client, auth, tid, "e4").json()  # Петергоф далеко
    leg = trip["items"][2]["leg_km"]
    assert trip["items"][0]["leg_km"] is None
    assert 25 < leg < 40
    assert trip["distance_km"] == round(leg, 1)
    assert abs(leg - haversine_km(59.9303, 30.3623, 59.883, 29.9086)) < 0.01


def test_move_up_down(client, auth):
    tid = make_trip(client, auth)["id"]
    add(client, auth, tid, "h1")
    add(client, auth, tid, "h2")
    trip = add(client, auth, tid, "h3").json()
    pid = {x["id"]: x["point_id"] for x in trip["items"]}
    r = client.post(f"/api/trips/{tid}/items/{pid['h3']}/move", json={"direction": "up"}, headers=auth)
    assert refs(r.json()) == ["h1", "h3", "h2"]
    r = client.post(f"/api/trips/{tid}/items/{pid['h1']}/move", json={"direction": "down"}, headers=auth)
    assert refs(r.json()) == ["h3", "h1", "h2"]
    assert [x["position"] for x in r.json()["items"]] == [1, 2, 3]
    # порядок сохраняется на сервере
    assert refs(client.get(f"/api/trips/{tid}", headers=auth).json()) == ["h3", "h1", "h2"]


def test_move_beyond_edges(client, auth):
    tid = make_trip(client, auth)["id"]
    first = add(client, auth, tid, "h1").json()["items"][0]["point_id"]
    last = add(client, auth, tid, "h2").json()["items"][1]["point_id"]
    up = client.post(f"/api/trips/{tid}/items/{first}/move", json={"direction": "up"}, headers=auth)
    down = client.post(f"/api/trips/{tid}/items/{last}/move", json={"direction": "down"}, headers=auth)
    assert up.status_code == down.status_code == 400
    bad = client.post(f"/api/trips/{tid}/items/{first}/move", json={"direction": "left"}, headers=auth)
    assert bad.status_code == 422


def test_remove_item_renumbers(client, auth):
    tid = make_trip(client, auth)["id"]
    add(client, auth, tid, "h1")
    mid = add(client, auth, tid, "e1").json()["items"][1]["point_id"]
    add(client, auth, tid, "t1")
    r = client.delete(f"/api/trips/{tid}/items/{mid}", headers=auth)
    assert r.status_code == 200
    trip = r.json()
    assert refs(trip) == ["h1", "t1"] and [x["position"] for x in trip["items"]] == [1, 2]
    assert client.delete(f"/api/trips/{tid}/items/{mid}", headers=auth).status_code == 404
    # объект можно добавить снова
    assert add(client, auth, tid, "e1").status_code == 201


def test_config_endpoint(client):
    data = client.get("/api/config").json()
    assert data["google_maps_key"] == "test-key"
