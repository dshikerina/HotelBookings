"""Бизнес-логика: каталог, поиск, расчёт стоимости и расстояний."""
import math
import re
from typing import Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Entertainment, Hotel, Ticket, Trip

# type <-> префикс кода: h1 — отель №1, t1 — билет №1, e1 — развлечение №1
TYPE_PREFIX = {"hotel": "h", "ticket": "t", "fun": "e"}
PREFIX_TYPE = {v: k for k, v in TYPE_PREFIX.items()}
MODELS = {"hotel": Hotel, "ticket": Ticket, "fun": Entertainment}


def make_ref(obj_type: str, obj_id: int) -> str:
    return f"{TYPE_PREFIX[obj_type]}{obj_id}"


def parse_ref(ref: str):
    """'h3' -> ('hotel', 3). Если код неверный — ValueError."""
    m = re.fullmatch(r"([hte])(\d{1,9})", ref or "")
    if not m:
        raise ValueError("bad ref")
    return PREFIX_TYPE[m.group(1)], int(m.group(2))


def get_object(db: Session, ref: str):
    """Найти объект каталога по коду. Возвращает (type, obj) или (None, None)."""
    try:
        obj_type, obj_id = parse_ref(ref)
    except ValueError:
        return None, None
    obj = db.get(MODELS[obj_type], obj_id)
    return (obj_type, obj) if obj else (None, None)


def serialize(obj_type: str, obj) -> dict:
    """Объект каталога в едином виде для интерфейса."""
    base = {
        "id": make_ref(obj_type, obj.id),
        "type": obj_type,
        "pic": obj.pic,
        "price": obj.price,
        "lat": obj.lat,
        "lng": obj.lng,
        "photos": None,
        "rating": 0,
    }
    if obj_type == "hotel":
        base.update(
            name=obj.name,
            addr=obj.address,
            city=obj.city,
            desc=obj.description,
            rating=obj.rating,
            photos=obj.photos or None,
        )
    elif obj_type == "ticket":
        base.update(
            name=f"{obj.kind} {obj.direction}",
            addr=obj.address,
            desc=obj.description,
            date=obj.travel_date.isoformat() if obj.travel_date else None,
        )
    else:
        desc = obj.description
        if obj.work_hours:
            desc += f" Время работы: {obj.work_hours}."
        base.update(name=obj.name, addr=obj.address, city=obj.city, desc=desc)
    return base


def search_catalog(
    db: Session,
    obj_type: Optional[str] = None,
    q: Optional[str] = None,
    max_price: Optional[int] = None,
    min_rating: float = 0,
):
    """Поиск по каталогу. q ищется в названии, адресе и городе; цена и рейтинг фильтруются в БД.

    Текст сравнивается в Python (casefold), потому что SQLite не умеет менять регистр кириллицы.
    """
    types = [obj_type] if obj_type else list(MODELS)
    needle = (q or "").strip().casefold()
    result = []
    for t in types:
        model = MODELS[t]
        stmt = select(model).order_by(model.id)
        if max_price is not None:
            stmt = stmt.where(model.price <= max_price)
        if t == "hotel" and min_rating > 0:
            stmt = stmt.where(Hotel.rating >= min_rating)
        for obj in db.scalars(stmt):
            data = serialize(t, obj)
            haystack = " ".join([data["name"], data["addr"], data.get("city", "")]).casefold()
            if needle and needle not in haystack:
                continue
            result.append(data)
    return result


# ---------- расчёты по поездке ----------
def count_nights(trip: Trip) -> int:
    """Количество ночей между датами (не меньше 1)."""
    return max((trip.end_date - trip.start_date).days, 1)


def item_cost(obj_type: str, price: int, trip: Trip) -> int:
    """Отель — за все ночи, билеты и развлечения — на всех путешественников."""
    return price * count_nights(trip) if obj_type == "hotel" else price * trip.guests


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Расстояние между двумя точками по прямой в километрах (формула гаверсинусов)."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def trip_summary(trip: Trip) -> dict:
    return {
        "id": trip.id,
        "name": trip.name,
        "city": trip.city,
        "start": trip.start_date.isoformat(),
        "end": trip.end_date.isoformat(),
        "guests": trip.guests,
        "nights": count_nights(trip),
    }


def trip_detail(db: Session, trip: Trip) -> dict:
    """Поездка целиком: объекты по порядку, стоимость каждого, расстояния, итоги."""
    items, total, distance, prev = [], 0, 0.0, None
    for point in trip.points:
        obj_type = point.object_type
        obj = db.get(MODELS[obj_type], point.object_id)
        if obj is None:  # объект убрали из каталога — пропускаем
            continue
        data = serialize(obj_type, obj)
        leg = haversine_km(prev[0], prev[1], point.lat, point.lng) if prev else None
        cost = item_cost(obj_type, obj.price, trip)
        data.update(
            point_id=point.id,
            position=point.position,
            lat=point.lat,
            lng=point.lng,
            cost=cost,
            leg_km=round(leg, 2) if leg is not None else None,
        )
        items.append(data)
        total += cost
        distance += leg or 0.0
        prev = (point.lat, point.lng)
    result = trip_summary(trip)
    result.update(items=items, total_cost=total, distance_km=round(distance, 1))
    return result
