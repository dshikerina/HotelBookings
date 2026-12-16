"""Зависимости запросов: текущий пользователь по токену."""
from typing import Optional

from fastapi import Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import get_db
from .models import AuthSession, User, utcnow
from .security import hash_token

UNAUTHORIZED = HTTPException(
    status_code=401,
    detail="Требуется вход в аккаунт.",
    headers={"WWW-Authenticate": "Bearer"},
)


def token_from_header(authorization: Optional[str]) -> Optional[str]:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization[7:].strip() or None
    return None


def get_current_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    token = token_from_header(authorization)
    if not token:
        raise UNAUTHORIZED
    session = db.scalar(select(AuthSession).where(AuthSession.token_hash == hash_token(token)))
    if session is None or session.expires_at < utcnow():
        raise UNAUTHORIZED
    return db.get(User, session.user_id)
