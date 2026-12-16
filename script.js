'use strict';
/* ============================================================
   TripMix — планировщик поездок (учебный проект)
   Структура файла:
   1. Данные (отели, билеты, развлечения)
   2. Вспомогательные функции (хранилище, расчёты)
   3. Карта и вход
   4. Логика каждого раздела сайта
   5. Переключение разделов (маршрутизатор)
   ============================================================ */

/* ---------- 1. ДАННЫЕ ---------- */
/* type: hotel — отель, ticket — билет, fun — развлечение.
   price: для отеля цена за ночь, для остальных — цена за человека.
   pic: какая иллюстрация рисуется на карточке (см. раздел 2а).
   Чтобы поставить настоящие фото, добавьте объекту список photos: ['img/a.jpg', 'img/b.jpg']
   (первое — на карточке, все — галерея на странице отеля). */
var DATA = [
  {
    "id": "h1",
    "pic": "hotel",
    "type": "hotel",
    "name": "Отель «Невский 111»",
    "addr": "Невский пр., 111/3",
    "rating": 4.1,
    "price": 6986,
    "lat": 59.9316,
    "lng": 30.359,
    "photos": [
      "img/nevskii.webp",
      "img/nevskii2.webp",
      "img/nevskii3.webp"
    ],
    "desc": "4-звёздочный отель на Невском проспекте, 26 номеров, около 650 м до метро «Площадь Восстания». Заселение с 14:00, выезд до 12:00."
  },
  {
    "id": "h2",
    "pic": "hotel",
    "type": "hotel",
    "name": "Отель «Друзья на Фонтанке»",
    "addr": "наб. реки Фонтанки, 59В",
    "rating": 4.6,
    "price": 3000,
    "lat": 59.9262,
    "lng": 30.3225,
    "photos": [
      "img/friend1.webp",
      "img/friend2.webp",
      "img/friend3.webp"
    ],
    "desc": "Отель на набережной Фонтанки, 104 номера, кафе и кухни на этажах, около 8 минут пешком до метро «Сенная площадь»."
  },
  {
    "id": "h3",
    "pic": "hotel",
    "type": "hotel",
    "name": "Port Comfort on Ligovskiy 4*",
    "addr": "Лиговский пр., 29",
    "rating": 5,
    "price": 4131,
    "lat": 59.9336,
    "lng": 30.3621,
    "photos": [
      "img/portcomfort1.webp",
      "img/portcomfort2.webp",
      "img/portcomfort4.webp"
    ],
    "desc": "5-звездочный отель на Литовском проспекте, около 7 минут до Московского вокзала, круглосуточное заселение."
  },
  {
    "id": "h4",
    "pic": "hotel",
    "type": "hotel",
    "name": "Гостиница Well 3*",
    "addr": "Измайловский бул., 1, корп. 2",
    "rating": 5,
    "price": 3348,
    "lat": 59.906828,
    "lng": 30.304549,
    "photos": [
      "img/well1.webp",
      "img/well2.webp",
      "img/well3.webp",
      "img/well4.webp"
    ],
    "desc": "Уютная 5-звездочная гостиница, расположенная рядом со станицей метро Балтийская, заселение после 15:00, выезд до 12:00."
  },
  {
    "id": "h5",
    "pic": "hotel",
    "type": "hotel",
    "name": "Domina Пулково Отель 5*",
    "addr": "Пулковское шоссе, 14, стр. 7",
    "rating": 5,
    "price": 4185,
    "lat": 59.831499,
    "lng": 30.326639,
    "photos": [
      "img/domina1.webp",
      "img/domina2.webp",
      "img/domina3.webp",
      "img/domina4.webp"
    ],
    "desc": "5-звездочный отель с большим выбором номеров, предусмотрены номера для людей с ограниченными возможностями, на территории отеля расположены тренажерный зал, бассейн, сауна и спа, заселение после 14:00, выезд до 12:00."
  },
  {
    "id": "h6",
    "pic": "hotel",
    "type": "hotel",
    "name": "In2it 3*",
    "addr": "Витебский пр., 101, корп. 1",
    "rating": 4.9,
    "price": 2721,
    "lat": 59.829853,
    "lng": 30.372947,
    "photos": [
      "img/insit1.webp",
      "img/insit2.webp",
      "img/insit3.webp"
    ],
    "desc": "Уютная гостиница, находится рядом со станцией метро Купчино, заселение после 14:00, выезд до 12:00."
  },
  {
    id: 't1',
    pic: 'train',
    type: 'ticket',
    name: '770A Сапсан Москва - Санкт-петербург',
    addr: 'Ленинградский вокзал',
    rating: 0,
    price: 4505,
    lat: 55.776028,
    lng: 37.655425,
    photos: ['img/sap1.webp'],
    desc: 'Скоростной поезд, время в пути около четырёх часов.',
  },
  {
    id: 't2',
    pic: 'train',
    type: 'ticket',
    name: '774A Сапсан Санкт-петербург - Москва',
    addr: 'Московский вокзал',
    rating: 0,
    price: 4505,
    lat:  59.928717,
    lng: 30.362433,
    photos: ['img/sap2.webp'],
    desc: 'Скоростной поезд, время в пути около четырёх часов.',
  },
  {
    id: 'e1',
    pic: 'museum',
    type: 'fun',
    name: 'Эрмитаж',
    addr: 'Дворцовая пл., 2',
    rating: 0,
    price: 700,
    lat: 59.9398,
    lng: 30.3146,
    photos: ['img/armit2.webp'],
    desc: 'Один из крупнейших музеев мира. Время работы: 10:30–18:00.',
  },
  {
    id: 'e2',
    pic: 'boat',
    type: 'fun',
    name: 'Речная прогулка',
    addr: 'наб. р. Мойки, пристань',
    rating: 0,
    price: 1100,
    lat: 59.936,
    lng: 30.32,
    photos: ['img/rech.webp'],
    desc: 'Часовая прогулка по рекам и каналам. Время работы: 10:00–21:00.',
  },
  {
    id: 'e3',
    pic: 'dome',
    type: 'fun',
    name: 'Исаакиевский собор',
    addr: 'Исаакиевская пл., 4',
    rating: 0,
    price: 400,
    lat: 59.9343,
    lng: 30.3061,
    photos: ['img/issob.webp'],
    desc: 'Колоннада собора с видом на город. Время работы: 10:30–18:00.',
  },
  {
    id: 'e4',
    pic: 'fountain',
    type: 'fun',
    name: 'Петергоф',
    addr: 'г. Петергоф, Разводная ул., 2',
    rating: 0,
    price: 1500,
    lat: 59.883,
    lng: 29.9086,
    photos: ['img/petergof.webp'],
    desc: 'Парк с фонтанами. Время работы: 9:00–20:00.',
  },
];

/* ---------- 2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---------- */
/* Подписи типов и ключи localStorage (план, сохранённые планы, пользователь) */
var TYPES = { hotel: 'Отель', ticket: 'Билет', fun: 'Развлечение' };
var KEY = 'tripmix_plan',
  SAVED = 'tripmix_saved',
  USER = 'tripmix_user';
// Короткий поиск элемента на странице
function $(s, r) {
  return (r || document).querySelector(s);
}
// Прочитать значение из localStorage (при ошибке вернуть значение по умолчанию)
function readStorage(k, d) {
  try {
    var v = JSON.parse(localStorage.getItem(k));
    return v == null ? d : v;
  } catch (e) {
    return d;
  }
}
// Записать значение в localStorage
function writeStorage(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    return false;
  }
}
// Текущий план поездки: { trip: {город, даты, гости}, ids: [id объектов по порядку] }
function getPlan() {
  var p = readStorage(KEY, null);
  if (!p || !Array.isArray(p.ids)) p = { trip: null, ids: [] };
  return p;
}
// 5200 -> «5 200 ₽»
function formatPrice(n) {
  return Number(n).toLocaleString('ru-RU') + ' ₽';
}
// Найти объект в каталоге по id
function findById(id) {
  return DATA.filter(function (x) {
    return x.id === id;
  })[0];
}
// Количество ночей между датами (не меньше 1)
function countNights(t) {
  if (!t || !t.start || !t.end) return 1;
  var d = Math.round((new Date(t.end) - new Date(t.start)) / 864e5);
  return Math.max(d, 1);
}
// Стоимость объекта: отель — за все ночи, остальное — на всех путешественников
function itemCost(it, p) {
  return it.type === 'hotel'
    ? it.price * countNights(p.trip)
    : it.price * (p.trip ? +p.trip.guests || 1 : 1);
}
// Общая стоимость всех объектов в плане
function totalCost(p) {
  return p.ids.reduce(function (s, id) {
    var it = findById(id);
    return it ? s + itemCost(it, p) : s;
  }, 0);
}
// Расстояние между двумя точками в километрах (формула гаверсинусов)
function kmBetween(a, b) {
  var R = 6371,
    r = Math.PI / 180,
    dl = (b.lat - a.lat) * r,
    dn = (b.lng - a.lng) * r;
  var h =
    Math.sin(dl / 2) * Math.sin(dl / 2) +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Длина маршрута: сумма расстояний между точками по порядку
function routeLength(p) {
  var its = p.ids.map(findById).filter(Boolean),
    s = 0;
  for (var i = 1; i < its.length; i++) s += kmBetween(its[i - 1], its[i]);
  return s;
}
// Всплывающее сообщение внизу экрана
function showToast(m) {
  var t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = m;
  document.body.appendChild(t);
  setTimeout(function () {
    t.remove();
  }, 2200);
}
// Добавить объект в план (с проверками: есть ли поездка, нет ли дубля)
function addToPlan(id) {
  var p = getPlan();
  if (!p.trip) {
    showToast('Сначала создайте поездку на главной странице');
    return;
  }
  if (p.ids.indexOf(id) > -1) {
    showToast('Этот объект уже в плане');
    return;
  }
  p.ids.push(id);
  writeStorage(KEY, p);
  showToast('Добавлено в план: ' + findById(id).name);
  if (window.onPlanChange) window.onPlanChange();
}
/* ---------- 2а. КАРТИНКИ ----------
   Иллюстрации нарисованы кодом (SVG), поэтому не нужны файлы.
   Если у объекта есть поле photo, показывается фото, иначе рисунок по полю pic. */
var SKY = ['#CFE0F7', '#F7DCCB', '#D6EDD9', '#E9D9F2', '#F7EDCB', '#D2E6EC'];

// Рисунки: каждая функция получает цвет неба и возвращает содержимое SVG 320 × 180
var ART = {
  // Здание отеля с окнами и дверью
  hotel: function (sky) {
    var windows = '';
    [42, 68, 94].forEach(function (y) {
      [0, 1, 2, 3, 4].forEach(function (i) {
        windows +=
          '<rect x="' + (102 + i * 24) + '" y="' + y + '" width="14" height="16" fill="#F59E0B"/>';
      });
    });
    return [
      '<rect width="320" height="180" fill="' + sky + '"/>',
      '<rect y="150" width="320" height="30" fill="#9FB3CC"/>',
      '<rect x="90" y="30" width="140" height="125" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      '<rect x="85" y="22" width="150" height="10" fill="#3B4A63"/>',
      windows,
      '<rect x="145" y="118" width="30" height="37" fill="#2563EB"/>',
    ].join('');
  },
  // Скоростной поезд на рельсах
  train: function (sky) {
    var windows = '';
    [0, 1, 2, 3, 4].forEach(function (i) {
      windows +=
        '<rect x="' + (62 + i * 40) + '" y="82" width="28" height="22" rx="4" fill="#9FC3F0"/>';
    });
    return [
      '<rect width="320" height="180" fill="' + sky + '"/>',
      '<rect y="146" width="320" height="34" fill="#9FB3CC"/>',
      '<path d="M40 130V86q0-18 18-18h170q40 0 52 40l6 22z" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      '<rect x="40" y="112" width="240" height="8" fill="#2563EB"/>',
      windows,
      '<circle cx="90" cy="134" r="10" fill="#3B4A63"/><circle cx="230" cy="134" r="10" fill="#3B4A63"/>',
      '<path d="M0 148h320" stroke="#3B4A63" stroke-width="4"/>',
    ].join('');
  },
  // Музей: фронтон, колонны, ступени
  museum: function (sky) {
    var columns = '';
    [0, 1, 2, 3, 4, 5].forEach(function (i) {
      columns +=
        '<rect x="' +
        (66 + i * 38) +
        '" y="76" width="16" height="66" fill="#fff" stroke="#3B4A63" stroke-width="2"/>';
    });
    return [
      '<rect width="320" height="180" fill="' + sky + '"/>',
      '<polygon points="50,66 160,22 270,66" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      '<rect x="50" y="66" width="220" height="10" fill="#3B4A63"/>',
      columns,
      '<rect x="46" y="142" width="228" height="10" fill="#9FB3CC"/>',
      '<rect x="36" y="152" width="248" height="14" fill="#7C93B3"/>',
    ].join('');
  },
  // Прогулочный катер на воде
  boat: function (sky) {
    return [
      '<rect width="320" height="180" fill="' + sky + '"/>',
      '<rect y="110" width="320" height="70" fill="#7FB0EA"/>',
      '<path d="M0 128q20-10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="3"/>',
      '<path d="M0 152q20-10 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="3"/>',
      '<polygon points="80,96 240,96 214,128 106,128" fill="#2563EB"/>',
      '<rect x="120" y="66" width="70" height="30" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      '<rect x="130" y="74" width="14" height="12" fill="#9FC3F0"/><rect x="156" y="74" width="14" height="12" fill="#9FC3F0"/>',
      '<path d="M205 96V54" stroke="#3B4A63" stroke-width="3"/><polygon points="205,54 226,62 205,70" fill="#F59E0B"/>',
    ].join('');
  },
  // Собор с колоннадой и золотым куполом
  dome: function (sky) {
    var columns = '';
    [0, 1, 2, 3, 4, 5].forEach(function (i) {
      columns +=
        '<rect x="' +
        (78 + i * 32) +
        '" y="98" width="12" height="46" fill="#fff" stroke="#3B4A63" stroke-width="2"/>';
    });
    return [
      '<rect width="320" height="180" fill="' + sky + '"/>',
      '<rect x="120" y="58" width="80" height="34" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      '<path d="M120 58a40 40 0 0 1 80 0z" fill="#F59E0B" stroke="#3B4A63" stroke-width="3"/>',
      '<path d="M160 18v-12M154 11h12" stroke="#3B4A63" stroke-width="3"/>',
      '<polygon points="64,98 160,78 256,98" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      columns,
      '<rect x="64" y="144" width="192" height="12" fill="#7C93B3"/>',
    ].join('');
  },
  // Парк с фонтаном и золотой статуей
  fountain: function (sky) {
    return [
      '<rect width="320" height="180" fill="' + sky + '"/>',
      '<rect y="140" width="320" height="40" fill="#8FC9A0"/>',
      '<rect x="60" y="70" width="200" height="50" fill="#fff" stroke="#3B4A63" stroke-width="3"/>',
      '<polygon points="60,70 160,40 260,70" fill="#F59E0B" stroke="#3B4A63" stroke-width="3"/>',
      '<ellipse cx="160" cy="146" rx="80" ry="16" fill="#7FB0EA" stroke="#3B4A63" stroke-width="3"/>',
      '<path d="M160 146V96M160 110q-30-30-52 6M160 110q30-30 52 6M160 120q-44-40-80 16M160 120q44-40 80 16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
      '<rect x="152" y="84" width="16" height="20" fill="#F59E0B" stroke="#3B4A63" stroke-width="2"/>',
    ].join('');
  },
};
// Картинка объекта: фото (если задано) или иллюстрация
function picture(it) {
  var photo = it.photos ? it.photos[0] : it.photo;
  if (photo) {
    return '<img class="pic" src="' + photo + '" alt="' + it.name + '" loading="lazy">';
  }
  var n = parseInt(it.id.replace(/\D/g, ''), 10) || 0;
  return (
    '<svg class="pic" viewBox="0 0 320 180" role="img" aria-label="Иллюстрация: ' +
    it.name +
    '">' +
    ART[it.pic](SKY[n % SKY.length]) +
    '</svg>'
  );
}

// Ряд маленьких фото под главным (если у объекта больше одного фото)
function thumbsHtml(it) {
  if (!it.photos || it.photos.length < 2) return '';
  return (
    '<div class="thumbs">' +
    it.photos
      .map(function (src, i) {
        return (
          '<button class="thumb" type="button" data-src="' +
          src +
          '" aria-label="Фото ' +
          (i + 1) +
          '"><img src="' +
          src +
          '" alt=""></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
// HTML карточки объекта для каталога
function cardHtml(it) {
  return (
    '<article class="card hc"><div class="ph">' +
    picture(it) +
    '</div><h3><a href="#/hotel/' +
    it.id +
    '">' +
    it.name +
    '</a></h3><p class="mut">' +
    it.addr +
    (it.rating ? ' · рейтинг ' + String(it.rating).replace('.', ',') : '') +
    '</p><div class="bottom"><b>' +
    (it.type === 'hotel' ? 'от ' + formatPrice(it.price) + ' / ночь' : formatPrice(it.price)) +
    '</b><button class="btn small" data-add="' +
    it.id +
    '">Добавить в план</button></div></article>'
  );
}

/* ---------- 3. КАРТА И ВХОД ---------- */
// Плитки карты (работают и при открытии файла с компьютера) и подписи значков
var TILES = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
var LETTERS = { hotel: 'О', ticket: 'Б', fun: 'Р' };

// Создать пустую карту Leaflet в элементе el (или показать сообщение, если Leaflet не загрузился)
function createMap(el) {
  if (!window.L) {
    el.innerHTML =
      '<p class="msg err">Не удалось загрузить карту. Проверьте подключение к интернету и обновите страницу.</p>';
    return null;
  }
  if (el._lm) {
    el._lm.remove();
  }
  var m = L.map(el).setView([59.9343, 30.3351], 12);
  el._lm = m;
  L.tileLayer(TILES, {
    maxZoom: 19,
    subdomains: 'abcd',
    attribution: '© участники OpenStreetMap, © CARTO',
  }).addTo(m);
  setTimeout(function () {
    m.invalidateSize();
  }, 0);
  return m;
}
// Круглый значок: label — номер или буква, cls — цвет (plan, t-hotel, t-ticket, t-fun)
function pinIcon(label, cls) {
  return L.divIcon({
    className: '',
    html: '<div class="pin ' + cls + '">' + label + '</div>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}
// Мини-карта для страницы отеля и плана; line=true нумерует точки и рисует маршрут
function mapInit(el, pts, line) {
  var m = createMap(el);
  if (!m) return null;
  var ll = pts.map(function (it, i) {
    var icon = line ? pinIcon(i + 1, 'plan') : pinIcon(LETTERS[it.type], 't-' + it.type);
    L.marker([it.lat, it.lng], { title: it.name, icon: icon })
      .addTo(m)
      .bindPopup('<b>' + it.name + '</b><br>' + it.addr);
    return [it.lat, it.lng];
  });
  if (line && ll.length > 1) {
    L.polyline(ll, { color: '#2563EB', weight: 4, dashArray: '10 6' }).addTo(m);
  }
  if (ll.length) m.fitBounds(ll, { padding: [40, 40], maxZoom: 15 });
  return m;
}
// Текст всплывающего окна точки на большой карте
function popupHtml(it, inPlan) {
  var price = it.type === 'hotel' ? formatPrice(it.price) + ' / ночь' : formatPrice(it.price);
  return (
    '<b>' +
    it.name +
    '</b><br>' +
    it.addr +
    '<br>' +
    price +
    '<br>' +
    (inPlan
      ? '<button class="btn btn2 small pop" data-del="' + it.id + '">Убрать из плана</button>'
      : '<button class="btn small pop" data-add="' + it.id + '">Добавить в план</button>')
  );
}
// Показать имя пользователя и кнопку «Выйти» вместо «Войти»
function authInit() {
  var u = readStorage(USER, null),
    a = $('#auth');
  if (!a) return;
  if (u) {
    a.innerHTML =
      '<span>' +
      String(u.name).replace(/[<>&]/g, '') +
      '</span><button class="btn btn2 small" id="out">Выйти</button>';
    $('#out').onclick = function () {
      localStorage.removeItem(USER);
      location.reload();
    };
  }
}

/* ---------- 4. ЛОГИКА РАЗДЕЛОВ ----------
   pages.<раздел>() запускается каждый раз, когда раздел открывается. */
var pages = {
  // Главная: форма создания поездки
  index: function () {
    var f = $('#tripForm'),
      err = $('#err'),
      p = getPlan();
    if (p.trip) {
      f.city.value = p.trip.city;
      f.start.value = p.trip.start;
      f.end.value = p.trip.end;
      f.guests.value = p.trip.guests;
    }
    f.onsubmit = function (e) {
      e.preventDefault();
      err.hidden = true;
      if (!f.city.value.trim() || !f.start.value || !f.end.value) {
        err.textContent = 'Заполните город и обе даты.';
        err.hidden = false;
        return;
      }
      if (f.end.value < f.start.value) {
        err.textContent = 'Дата окончания не может быть раньше даты начала.';
        err.hidden = false;
        return;
      }
      var q = getPlan();
      q.trip = {
        city: f.city.value.trim(),
        start: f.start.value,
        end: f.end.value,
        guests: Math.max(1, +f.guests.value || 1),
      };
      writeStorage(KEY, q);
      location.hash = '#/hotels';
    };
  },
  // Каталог отелей: поиск и фильтры
  hotels: function () {
    var g = $('#list'),
      f = $('#filters'),
      p = getPlan();
    if (p.trip) $('#q').value = p.trip.city;
    function draw() {
      var q = $('#q').value.trim().toLowerCase(),
        mx = +$('#price').value,
        rt = +$('#rating').value;
      $('#pv').textContent = formatPrice(mx);
      var r = DATA.filter(function (x) {
        return (
          x.type === 'hotel' &&
          x.price <= mx &&
          x.rating >= rt &&
          (!q || (x.name + ' ' + x.addr + ' санкт-петербург').toLowerCase().indexOf(q) > -1)
        );
      });
      g.innerHTML = r.length
        ? r.map(cardHtml).join('')
        : '<p class="msg">По вашему запросу ничего не найдено. Измените фильтры.</p>';
    }
    f.oninput = draw;
    f.onsubmit = function (e) {
      e.preventDefault();
      draw();
    };
    draw();
  },
  // Страница одного отеля (id берётся из адреса #/hotel/<id>)
  hotel: function (id) {
    var it = findById(id),
      box = $('#box');
    if (!it) {
      box.innerHTML =
        '<p class="msg err">Объект не найден. Вернитесь в <a href="#/hotels"><u>каталог</u></a>.</p>';
      return;
    }
    document.title = it.name + ' — TripMix';
    box.innerHTML =
      '<div class="split"><div class="main"><div class="ph" id="mainPhoto">' +
      picture(it) +
      '</div>' +
      thumbsHtml(it) +
      '</div><aside class="card side wide"><h1 style="font-size:28px">' +
      it.name +
      '</h1><p class="mut">' +
      it.addr +
      (it.rating ? ' · рейтинг ' + String(it.rating).replace('.', ',') : '') +
      '</p><p>' +
      it.desc +
      '</p><b style="font-size:24px">' +
      (it.type === 'hotel' ? formatPrice(it.price) + ' / ночь' : formatPrice(it.price)) +
      '</b><p class="mut" id="calc"></p><button class="btn" data-add="' +
      it.id +
      '">Добавить в план</button><div id="hm" class="map s"></div></aside></div>';
    var p = getPlan();
    if (p.trip && it.type === 'hotel')
      $('#calc').textContent =
        'Проживание ' + countNights(p.trip) + ' ноч.: ' + formatPrice(itemCost(it, p));
    mapInit($('#hm'), [it], false);
  },
  // Билеты и развлечения
  tickets: function () {
    ['ticket', 'fun'].forEach(function (t) {
      $('#' + t).innerHTML = DATA.filter(function (x) {
        return x.type === t;
      })
        .map(cardHtml)
        .join('');
    });
  },
  // Карта: все объекты каталога, мой маршрут, фильтры, «Где я»
  map: function () {
    var m = createMap($('#map'));
    if (!m) return;
    var layer = L.layerGroup().addTo(m),
      here = null,
      show = { hotel: true, ticket: true, fun: true };

    // Перерисовать маркеры, маршрут и список слева
    function draw() {
      var p = getPlan(),
        its = p.ids.map(findById).filter(Boolean),
        line = [];
      layer.clearLayers();
      DATA.forEach(function (it) {
        if (!show[it.type] || p.ids.indexOf(it.id) > -1) return;
        L.marker([it.lat, it.lng], {
          title: it.name,
          icon: pinIcon(LETTERS[it.type], 't-' + it.type),
        })
          .addTo(layer)
          .bindPopup(popupHtml(it, false));
      });
      its.forEach(function (it, i) {
        L.marker([it.lat, it.lng], {
          title: it.name,
          icon: pinIcon(i + 1, 'plan'),
          zIndexOffset: 1000,
        })
          .addTo(layer)
          .bindPopup(popupHtml(it, true));
        line.push([it.lat, it.lng]);
      });
      if (line.length > 1) {
        L.polyline(line, { color: '#2563EB', weight: 4, dashArray: '10 6' }).addTo(layer);
      }
      $('#items').innerHTML = its.length
        ? its
            .map(function (x, i) {
              return (
                '<div class="card it"><span class="num">' +
                (i + 1) +
                '</span><div class="t"><b>' +
                x.name +
                '</b><p class="mut">' +
                TYPES[x.type] +
                '</p></div></div>'
              );
            })
            .join('') +
          '<div class="card"><p class="mut">Расстояние: ' +
          routeLength(p).toFixed(1).replace('.', ',') +
          ' км</p><b>Итого: ' +
          formatPrice(totalCost(p)) +
          '</b></div>'
        : '<p class="msg">В плане пока нет объектов. Нажмите на точку на карте и выберите «Добавить в план».</p>';
    }
    // Приблизить карту к маршруту (или ко всем объектам, если план пуст)
    function fit() {
      var its = getPlan().ids.map(findById).filter(Boolean);
      var pts = (its.length ? its : DATA).map(function (it) {
        return [it.lat, it.lng];
      });
      m.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
    }
    // Галочки «Показать на карте»
    document.querySelectorAll('#mapFilters input').forEach(function (c) {
      show[c.value] = c.checked;
      c.onchange = function () {
        show[c.value] = c.checked;
        draw();
      };
    });
    $('#fitRoute').onclick = fit;
    // Кнопка «Где я» (GPS браузера)
    $('#locate').onclick = function () {
      var msg = $('#locMsg');
      msg.hidden = false;
      if (!navigator.geolocation) {
        msg.textContent = 'Ваш браузер не умеет определять местоположение.';
        return;
      }
      msg.textContent = 'Определяем местоположение…';
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          var ll = [pos.coords.latitude, pos.coords.longitude];
          if (here) here.remove();
          here = L.circleMarker(ll, {
            radius: 9,
            color: '#fff',
            weight: 3,
            fillColor: '#111827',
            fillOpacity: 1,
          })
            .addTo(m)
            .bindPopup('Вы здесь');
          m.setView(ll, 14);
          msg.hidden = true;
        },
        function () {
          msg.textContent =
            'Не удалось определить местоположение. Разрешите доступ в браузере (нужен HTTPS или localhost).';
        },
        { timeout: 10000 },
      );
    };
    // Если план изменили (кнопки во всплывающих окнах), перерисовать карту, не сбрасывая масштаб
    window.onPlanChange = draw;
    draw();
    fit();
  },
  // Мой план: список, кнопки Вверх/Вниз/Удалить, сохранение
  plan: function () {
    var box = $('#plan');
    function draw() {
      var p = getPlan(),
        its = p.ids.map(findById).filter(Boolean);
      if (!p.trip) {
        box.innerHTML =
          '<p class="msg">Сначала <a href="#/"><u>создайте поездку</u></a>: укажите город и даты.</p>';
        return;
      }
      var h =
        '<div class="split"><div class="main" style="display:flex;flex-direction:column;gap:12px"><h1 style="font-size:28px">Мой план: ' +
        '<span id="c"></span></h1><p class="mut" id="d"></p>';
      h += its.length
        ? its
            .map(function (x, i) {
              return (
                '<div class="card it"><span class="num">' +
                (i + 1) +
                '</span><div class="t"><b>' +
                x.name +
                '</b><p class="mut">' +
                TYPES[x.type] +
                '</p></div><b>' +
                formatPrice(itemCost(x, p)) +
                '</b><button class="btn btn2 small" data-act="up" data-i="' +
                i +
                '"' +
                (i === 0 ? ' disabled' : '') +
                '>Вверх</button><button class="btn btn2 small" data-act="down" data-i="' +
                i +
                '"' +
                (i === its.length - 1 ? ' disabled' : '') +
                '>Вниз</button><button class="btn btn2 small" data-act="del" data-i="' +
                i +
                '">Удалить</button></div>'
              );
            })
            .join('')
        : '<p class="msg">План пуст. Добавьте отель, билеты и развлечения.</p>';
      h +=
        '<div class="row"><a class="btn" href="#/hotels">Добавить объект</a></div></div><aside class="card side"><h3>Сводка</h3><div id="m" class="map s"></div><p class="mut">Расстояние между точками: ' +
        routeLength(p).toFixed(1).replace('.', ',') +
        ' км</p><b style="font-size:24px">' +
        formatPrice(totalCost(p)) +
        '</b><p class="mut">Отель считается за ночь, билеты и развлечения — на каждого путешественника.</p><button class="btn" id="save">Сохранить план</button><p class="msg" id="ok" hidden></p></aside></div><section><h2 style="font-size:22px;margin-bottom:12px">Сохранённые планы</h2><div id="saved" style="display:flex;flex-direction:column;gap:10px"></div></section>';
      box.innerHTML = h;
      $('#c').textContent = p.trip.city;
      $('#d').textContent =
        p.trip.start.split('-').reverse().join('.') +
        ' — ' +
        p.trip.end.split('-').reverse().join('.') +
        ', путешественников: ' +
        p.trip.guests;
      mapInit($('#m'), its, true);
      $('#save').onclick = function () {
        if (!its.length) {
          var o = $('#ok');
          o.hidden = false;
          o.textContent = 'Добавьте хотя бы один объект, чтобы сохранить план.';
          return;
        }
        var s = readStorage(SAVED, []);
        s.push({ name: p.trip.city + ', ' + p.trip.start, trip: p.trip, ids: p.ids.slice() });
        writeStorage(SAVED, s);
        var o = $('#ok');
        o.hidden = false;
        o.textContent = 'План сохранён. Он появится в списке ниже.';
        drawSaved();
      };
      drawSaved();
    }
    function drawSaved() {
      var s = readStorage(SAVED, []),
        b = $('#saved');
      if (!b) return;
      b.innerHTML = s.length ? '' : '<p class="mut">Пока нет сохранённых планов.</p>';
      s.forEach(function (x, i) {
        var d = document.createElement('div');
        d.className = 'card it';
        d.innerHTML =
          '<div class="t"><b></b><p class="mut">Объектов: ' +
          x.ids.length +
          '</p></div><button class="btn btn2 small" data-open="' +
          i +
          '">Открыть</button><button class="btn btn2 small" data-rm="' +
          i +
          '">Удалить</button>';
        d.querySelector('b').textContent = x.name;
        b.appendChild(d);
      });
    }
    box.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var p = getPlan(),
        i = +b.dataset.i;
      if (b.dataset.act === 'up' && i > 0) {
        var t = p.ids[i];
        p.ids[i] = p.ids[i - 1];
        p.ids[i - 1] = t;
      } else if (b.dataset.act === 'down' && i < p.ids.length - 1) {
        var t2 = p.ids[i];
        p.ids[i] = p.ids[i + 1];
        p.ids[i + 1] = t2;
      } else if (b.dataset.act === 'del') {
        p.ids.splice(i, 1);
      } else if (b.dataset.open !== undefined) {
        var s = readStorage(SAVED, [])[+b.dataset.open];
        p = { trip: s.trip, ids: s.ids.slice() };
      } else if (b.dataset.rm !== undefined) {
        var s2 = readStorage(SAVED, []);
        s2.splice(+b.dataset.rm, 1);
        writeStorage(SAVED, s2);
        drawSaved();
        return;
      } else return;
      writeStorage(KEY, p);
      draw();
    };
    draw();
  },
  // Вход и регистрация (учебный вариант, без сервера)
  login: function () {
    var mode = $('#mode');
    document.querySelectorAll('form').forEach(function (f) {
      f.onsubmit = function (e) {
        e.preventDefault();
        var er = f.querySelector('.msg');
        er.hidden = true;
        var em = f.email.value.trim(),
          pw = f.password.value,
          nm = f.name ? f.name.value.trim() : '';
        if (!/^\S+@\S+\.\S+$/.test(em)) {
          er.textContent = 'Введите корректный адрес электронной почты.';
          er.hidden = false;
          return;
        }
        if (pw.length < 6) {
          er.textContent = 'Пароль должен быть не короче 6 символов.';
          er.hidden = false;
          return;
        }
        if (f.name && !nm) {
          er.textContent = 'Введите имя.';
          er.hidden = false;
          return;
        }
        writeStorage(USER, { name: nm || em.split('@')[0], email: em });
        location.hash = '#/';
      };
    });
  },
};

// Любая кнопка с data-add добавляет объект в план
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-add]');
  if (b) addToPlan(b.dataset.add);
  // Клик по маленькому фото меняет главное
  var th = e.target.closest('.thumb');
  if (th) $('#mainPhoto img').src = th.dataset.src;
  // Кнопка «Убрать из плана» во всплывающем окне карты
  var d = e.target.closest('[data-del]');
  if (d) {
    var p = getPlan();
    p.ids = p.ids.filter(function (id) {
      return id !== d.dataset.del;
    });
    writeStorage(KEY, p);
    showToast('Убрано из плана');
    if (window.onPlanChange) window.onPlanChange();
  }
});

/* ---------- 5. ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ ----------
   Адрес вида #/hotels показывает нужный раздел без перезагрузки страницы. */
var VIEWS = ['index', 'hotels', 'hotel', 'tickets', 'map', 'plan', 'login'];
// Определить раздел по адресу, показать его и запустить его логику
function route() {
  window.onPlanChange = null; // сбросить обработчик карты предыдущего раздела
  var parts = location.hash.replace(/^#\/?/, '').split('/'),
    v = parts[0] || 'index';
  if (VIEWS.indexOf(v) < 0) v = 'index';
  VIEWS.forEach(function (n) {
    $('[data-view="' + n + '"]').hidden = n !== v;
  });
  document.querySelectorAll('.hd nav a').forEach(function (a) {
    if (a.dataset.v === v) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  if (pages[v]) pages[v](parts[1]);
}
window.addEventListener('hashchange', route);
document.addEventListener('DOMContentLoaded', function () {
  authInit();
  route();
});
