"""Поездки пользователя и план: создание, список, удаление, добавление/удаление объектов, порядок.

Все запросы требуют входа. Поездка доступна только её владельцу (чужая — 404).
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import RoutePoint, Trip, User
from ..schemas import ItemIn, MoveIn, TripIn, TripUpdate
from ..services import get_object, trip_detail, trip_summary

router = APIRouter(prefix="/api/trips", tags=["trips"])

NOT_FOUND = "Поездка не найдена."


def owned_trip(db: Session, user: User, trip_id: int) -> Trip:
    """Поездка текущего пользователя. Чужие поездки не раскрываем: ответ тот же, что и для несуществующих."""
    trip = db.get(Trip, trip_id)
    if trip is None or trip.user_id != user.id:
        raise HTTPException(404, NOT_FOUND)
    return trip


def renumber(trip: Trip) -> None:
    for i, point in enumerate(trip.points, start=1):
        point.position = i


@router.get("")
def my_trips(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Список «Мои поездки»."""
    result = []
    for trip in sorted(user.trips, key=lambda t: t.id, reverse=True):
        detail = trip_detail(db, trip)
        summary = trip_summary(trip)
        summary.update(items_count=len(detail["items"]), total_cost=detail["total_cost"])
        result.append(summary)
    return result


@router.post("", status_code=201)
def create_trip(data: TripIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = Trip(
        user_id=user.id,
        name=data.name or f"{data.city}, {data.start.strftime('%d.%m.%Y')}",
        city=data.city,
        start_date=data.start,
        end_date=data.end,
        guests=data.guests,
    )
    db.add(trip)
    db.commit()
    db.refresh(trip)
    return trip_detail(db, trip)


@router.get("/{trip_id}")
def get_trip(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return trip_detail(db, owned_trip(db, user, trip_id))


@router.patch("/{trip_id}")
def update_trip(
    trip_id: int, data: TripUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    """Сохранить изменения поездки (название, город, даты, число путешественников)."""
    trip = owned_trip(db, user, trip_id)
    if data.name is not None:
        trip.name = data.name
    if data.city is not None:
        trip.city = data.city
    if data.guests is not None:
        trip.guests = data.guests
    start, end = data.start or trip.start_date, data.end or trip.end_date
    if end < start:
        raise HTTPException(422, "Дата окончания не может быть раньше даты начала.")
    trip.start_date, trip.end_date = start, end
    db.commit()
    return trip_detail(db, trip)


@router.delete("/{trip_id}", status_code=204)
def delete_trip(trip_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trip = owned_trip(db, user, trip_id)
    db.delete(trip)
    db.commit()
    return Response(status_code=204)


@router.post("/{trip_id}/items", status_code=201)
def add_item(trip_id: int, data: ItemIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Добавить объект каталога в конец плана."""
    trip = owned_trip(db, user, trip_id)
    obj_type, obj = get_object(db, data.ref)
    if obj is None:
        raise HTTPException(404, "Объект не найден.")
    if any(p.object_type == obj_type and p.object_id == obj.id for p in trip.points):
        raise HTTPException(409, "Этот объект уже в плане.")
    db.add(
        RoutePoint(
            trip_id=trip.id,
            object_type=obj_type,
            object_id=obj.id,
            position=len(trip.points) + 1,
            lat=obj.lat,
            lng=obj.lng,
        )
    )
    db.commit()
    db.refresh(trip)
    return trip_detail(db, trip)


def find_point(trip: Trip, point_id: int) -> RoutePoint:
    for point in trip.points:
        if point.id == point_id:
            return point
    raise HTTPException(404, "Объект в плане не найден.")


@router.delete("/{trip_id}/items/{point_id}")
def remove_item(
    trip_id: int, point_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    trip = owned_trip(db, user, trip_id)
    point = find_point(trip, point_id)
    trip.points.remove(point)  # delete-orphan удалит запись
    db.flush()
    renumber(trip)
    db.commit()
    db.refresh(trip)
    return trip_detail(db, trip)


@router.post("/{trip_id}/items/{point_id}/move")
def move_item(
    trip_id: int,
    point_id: int,
    data: MoveIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Кнопки «Вверх» и «Вниз»: поменять объект местами с соседним."""
    trip = owned_trip(db, user, trip_id)
    points: List[RoutePoint] = list(trip.points)
    point = find_point(trip, point_id)
    i = points.index(point)
    j = i - 1 if data.direction == "up" else i + 1
    if not 0 <= j < len(points):
        raise HTTPException(400, "Объект уже стоит на крайней позиции.")
    points[i].position, points[j].position = points[j].position, points[i].position
    db.commit()
    db.refresh(trip)
    return trip_detail(db, trip)
