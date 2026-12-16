"""Наполнение БД: отели, билеты и развлечения Санкт-Петербурга.

Запуск вручную:  python -m app.seed          (добавить, если таблицы пустые)
                 python -m app.seed --reset  (удалить каталог и заполнить заново)
Координаты приблизительные. Цены ориентировочные («от»), уточняются при бронировании.
"""
import sys

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from .models import Entertainment, Hotel, Ticket

CITY = "Санкт-Петербург"

HOTELS = [
    dict(name="Отель «Невский 111»", address="Невский пр., 111/3", rating=4.1, price=6986,
         lat=59.9316, lng=30.359, photos=["img/nevskii.webp", "img/nevskii2.webp", "img/nevskii3.webp"],
         description="3-звёздочный отель на Невском проспекте, 26 номеров, около 650 м до метро «Площадь Восстания». Заселение с 14:00, выезд до 12:00."),
    dict(name="Отель «Друзья на Фонтанке»", address="наб. реки Фонтанки, 59В", rating=4.6, price=3000,
         lat=59.9262, lng=30.3225, photos=["img/friend1.webp", "img/friend2.webp", "img/friend3.webp"],
         description="Отель на набережной Фонтанки, 104 номера, кафе и кухни на этажах, около 8 минут пешком до метро «Сенная площадь»."),
    dict(name="Гранд Отель «Петроградский»", address="Каменноостровский пр., 40", rating=4.8, price=8700,
         lat=59.965, lng=30.3115, photos=None,
         description="Просторные номера, спа и ресторан, тихий район у парка."),
    dict(name="Отель «Парк»", address="ул. Блохина, 12", rating=4.4, price=3400,
         lat=59.9535, lng=30.304, photos=None,
         description="Уютный отель у Александровского парка, парковка для гостей."),
    dict(name="Апарт-отель «Канал»", address="наб. Грибоедова, 30", rating=4.5, price=4600,
         lat=59.933, lng=30.329, photos=None,
         description="Апартаменты с кухней, подходят для семей и долгих поездок."),
    dict(name="Отель «Северный»", address="Лиговский пр., 55", rating=4.1, price=2800,
         lat=59.9275, lng=30.36, photos=None,
         description="Простые чистые номера рядом с Московским вокзалом."),
]

# Дата билета зависит от дат поездки пользователя, поэтому в справочнике не задана (travel_date=None)
TICKETS = [
    dict(kind="Поезд", direction="Москва — Санкт-Петербург", address="Московский вокзал", price=3200,
         lat=59.9303, lng=30.3623, description="Дневной скоростной поезд, время в пути около четырёх часов."),
    dict(kind="Поезд", direction="Санкт-Петербург — Москва", address="Московский вокзал", price=3100,
         lat=59.9303, lng=30.3623, description="Обратный билет, вечерний рейс."),
]

ENTERTAINMENTS = [
    dict(name="Эрмитаж", address="Дворцовая пл., 2", price=700, lat=59.9398, lng=30.3146, pic="museum",
         work_hours="10:30–18:00", description="Один из крупнейших музеев мира."),
    dict(name="Речная прогулка", address="наб. р. Мойки, пристань", price=1100, lat=59.936, lng=30.32, pic="boat",
         work_hours="10:00–21:00", description="Часовая прогулка по рекам и каналам."),
    dict(name="Исаакиевский собор", address="Исаакиевская пл., 4", price=400, lat=59.9343, lng=30.3061, pic="dome",
         work_hours="10:30–18:00", description="Колоннада собора с видом на город."),
    dict(name="Петергоф", address="г. Петергоф, Разводная ул., 2", price=1500, lat=59.883, lng=29.9086, pic="fountain",
         work_hours="9:00–20:00", description="Парк с фонтанами."),
]


def seed_catalog(db: Session) -> None:
    """Заполнить каталог. Порядок добавления задаёт id: h1..h6, t1..t2, e1..e4."""
    db.add_all(Hotel(city=CITY, pic="hotel", **h) for h in HOTELS)
    db.add_all(Ticket(pic="train", **t) for t in TICKETS)
    db.add_all(Entertainment(city=CITY, **e) for e in ENTERTAINMENTS)
    db.commit()


def seed_if_empty(db: Session) -> bool:
    if db.scalar(select(func.count()).select_from(Hotel)):
        return False
    seed_catalog(db)
    return True


if __name__ == "__main__":
    from .database import Base, SessionLocal, engine

    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        if "--reset" in sys.argv:
            from .models import RoutePoint

            session.execute(delete(RoutePoint))  # старые точки указывали бы на удалённые объекты
            for model in (Hotel, Ticket, Entertainment):
                session.execute(delete(model))
            session.commit()
            seed_catalog(session)
            print("Каталог пересоздан.")
        else:
            print("Каталог заполнен." if seed_if_empty(session) else "Каталог уже заполнен, ничего не изменено.")
