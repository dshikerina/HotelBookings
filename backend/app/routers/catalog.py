"""Каталог: отели, билеты, развлечения. Поиск и фильтры. Открыт без входа."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..services import MODELS, get_object, search_catalog, serialize

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


@router.get("")
def catalog(
    type: Optional[str] = Query(None, description="hotel, ticket или fun; без параметра — всё"),
    q: Optional[str] = Query(None, max_length=100, description="поиск по названию, адресу, городу"),
    max_price: Optional[int] = Query(None, ge=0),
    min_rating: float = Query(0, ge=0, le=5),
    db: Session = Depends(get_db),
):
    if type is not None and type not in MODELS:
        raise HTTPException(422, "Неизвестный тип объекта. Допустимо: hotel, ticket, fun.")
    return search_catalog(db, type, q, max_price, min_rating)


@router.get("/{ref}")
def catalog_item(ref: str, db: Session = Depends(get_db)):
    obj_type, obj = get_object(db, ref)
    if obj is None:
        raise HTTPException(404, "Объект не найден.")
    return serialize(obj_type, obj)
