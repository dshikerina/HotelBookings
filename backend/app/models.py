"""Модели базы данных (таблицы). Сущности соответствуют разделу 5.5 ТЗ."""
from datetime import date, datetime, timezone
from typing import List, Optional

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    """Текущее время UTC без часового пояса (так хранится в БД)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    """Пользователь. Пароль хранится только в виде хэша."""

    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    trips: Mapped[List["Trip"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    sessions: Mapped[List["AuthSession"]] = relationship(cascade="all, delete-orphan")


class AuthSession(Base):
    """Вход пользователя: в БД лежит только хэш токена, сам токен знает браузер."""

    __tablename__ = "sessions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime)

    user: Mapped[User] = relationship(viewonly=True)


class Hotel(Base):
    """Отель."""

    __tablename__ = "hotels"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    city: Mapped[str] = mapped_column(String(100), index=True)
    address: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text)
    price: Mapped[int] = mapped_column(Integer)  # цена за ночь, руб.
    rating: Mapped[float] = mapped_column(Float)  # по 5-балльной шкале
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    photos: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)  # список путей к фото
    pic: Mapped[str] = mapped_column(String(20), default="hotel")  # иллюстрация, если фото нет


class Ticket(Base):
    """Билет."""

    __tablename__ = "tickets"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(50))  # тип: Поезд, Самолёт...
    direction: Mapped[str] = mapped_column(String(200))  # направление
    travel_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    price: Mapped[int] = mapped_column(Integer)  # цена за человека, руб.
    address: Mapped[str] = mapped_column(String(255))  # где отправление (вокзал, аэропорт)
    description: Mapped[str] = mapped_column(Text)
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    pic: Mapped[str] = mapped_column(String(20), default="train")


class Entertainment(Base):
    """Развлечение."""

    __tablename__ = "entertainments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    city: Mapped[str] = mapped_column(String(100), index=True)
    address: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text)
    work_hours: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    price: Mapped[int] = mapped_column(Integer)  # цена за человека, руб.
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    pic: Mapped[str] = mapped_column(String(20), default="museum")


class Trip(Base):
    """Поездка пользователя."""

    __tablename__ = "trips"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(150))
    city: Mapped[str] = mapped_column(String(100))
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date] = mapped_column(Date)
    guests: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    user: Mapped[User] = relationship(back_populates="trips")
    points: Mapped[List["RoutePoint"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan", order_by="RoutePoint.position"
    )


class RoutePoint(Base):
    """Точка маршрута: выбранный объект в поездке с порядковым номером и координатами."""

    __tablename__ = "route_points"
    __table_args__ = (UniqueConstraint("trip_id", "object_type", "object_id", name="uq_point_object"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    trip_id: Mapped[int] = mapped_column(ForeignKey("trips.id", ondelete="CASCADE"), index=True)
    object_type: Mapped[str] = mapped_column(String(10))  # hotel | ticket | fun
    object_id: Mapped[int] = mapped_column(Integer)  # id в таблице hotels / tickets / entertainments
    position: Mapped[int] = mapped_column(Integer)  # порядок посещения: 1, 2, 3...
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)

    trip: Mapped[Trip] = relationship(back_populates="points")
