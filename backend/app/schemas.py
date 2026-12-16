"""Схемы входных данных запросов (проверка полей, сообщения на русском)."""
import re
from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, field_validator, model_validator

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class RegisterIn(BaseModel):
    name: str
    email: str
    password: str

    @field_validator("name")
    @classmethod
    def check_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Введите имя.")
        if len(v) > 100:
            raise ValueError("Имя слишком длинное (не больше 100 символов).")
        return v

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_RE.match(v) or len(v) > 255:
            raise ValueError("Введите корректный адрес электронной почты.")
        return v

    @field_validator("password")
    @classmethod
    def check_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Пароль должен быть не короче 6 символов.")
        if len(v) > 128:
            raise ValueError("Пароль слишком длинный (не больше 128 символов).")
        return v


class LoginIn(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return v.strip().lower()


def _check_city(v: str) -> str:
    v = v.strip()
    if not v:
        raise ValueError("Укажите город.")
    if len(v) > 100:
        raise ValueError("Название города слишком длинное.")
    return v


def _check_guests(v: int) -> int:
    if not 1 <= v <= 20:
        raise ValueError("Количество путешественников — от 1 до 20.")
    return v


def _check_name(v: Optional[str]) -> Optional[str]:
    if v is None:
        return v
    v = v.strip()
    if not v:
        raise ValueError("Название поездки не может быть пустым.")
    if len(v) > 150:
        raise ValueError("Название поездки слишком длинное (не больше 150 символов).")
    return v


class TripIn(BaseModel):
    """Создание поездки: город, даты, количество путешественников."""

    name: Optional[str] = None
    city: str
    start: date
    end: date
    guests: int = 1

    @field_validator("name")
    @classmethod
    def check_name(cls, v):
        return _check_name(v)

    @field_validator("city")
    @classmethod
    def check_city(cls, v):
        return _check_city(v)

    @field_validator("guests")
    @classmethod
    def check_guests(cls, v):
        return _check_guests(v)

    @model_validator(mode="after")
    def check_dates(self):
        if self.end < self.start:
            raise ValueError("Дата окончания не может быть раньше даты начала.")
        return self


class TripUpdate(BaseModel):
    """Изменение поездки: любые поля, которые нужно поменять."""

    name: Optional[str] = None
    city: Optional[str] = None
    start: Optional[date] = None
    end: Optional[date] = None
    guests: Optional[int] = None

    @field_validator("name")
    @classmethod
    def check_name(cls, v):
        return _check_name(v)

    @field_validator("city")
    @classmethod
    def check_city(cls, v):
        return v if v is None else _check_city(v)

    @field_validator("guests")
    @classmethod
    def check_guests(cls, v):
        return v if v is None else _check_guests(v)


class ItemIn(BaseModel):
    """Добавление объекта в план: ref — код объекта (h1, t2, e3)."""

    ref: str


class MoveIn(BaseModel):
    direction: Literal["up", "down"]
