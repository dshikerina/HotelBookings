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
   price: для отеля цена за ночь, для остальных — цена за человека. */
var DATA = [
  {
    id: 'h1',
    type: 'hotel',
    name: 'Отель «Невский»',
    addr: 'Невский пр., 24',
    rating: 4.6,
    price: 5200,
    lat: 59.9343,
    lng: 30.3351,
    desc: 'Номера в центре города, завтрак включён, десять минут до метро.',
  },
  {
    id: 'h2',
    type: 'hotel',
    name: 'Хостел «Мост»',
    addr: 'наб. р. Мойки, 8',
    rating: 4.3,
    price: 1900,
    lat: 59.94,
    lng: 30.317,
    desc: 'Недорогой хостел рядом с Дворцовой площадью, общая кухня.',
  },
  {
    id: 'h3',
    type: 'hotel',
    name: 'Гранд Отель «Петроградский»',
    addr: 'Каменноостровский пр., 40',
    rating: 4.8,
    price: 8700,
    lat: 59.965,
    lng: 30.3115,
    desc: 'Просторные номера, спа и ресторан, тихий район у парка.',
  },
  {
    id: 'h4',
    type: 'hotel',
    name: 'Отель «Парк»',
    addr: 'ул. Блохина, 12',
    rating: 4.4,
    price: 3400,
    lat: 59.9535,
    lng: 30.304,
    desc: 'Уютный отель у Александровского парка, парковка для гостей.',
  },
  {
    id: 'h5',
    type: 'hotel',
    name: 'Апарт-отель «Канал»',
    addr: 'наб. Грибоедова, 30',
    rating: 4.5,
    price: 4600,
    lat: 59.933,
    lng: 30.329,
    desc: 'Апартаменты с кухней, подходят для семей и долгих поездок.',
  },
  {
    id: 'h6',
    type: 'hotel',
    name: 'Отель «Северный»',
    addr: 'Лиговский пр., 55',
    rating: 4.1,
    price: 2800,
    lat: 59.9275,
    lng: 30.36,
    desc: 'Простые чистые номера рядом с Московским вокзалом.',
  },
  {
    id: 't1',
    type: 'ticket',
    name: 'Поезд Москва — Санкт-Петербург',
    addr: 'Московский вокзал',
    rating: 0,
    price: 3200,
    lat: 59.9303,
    lng: 30.3623,
    desc: 'Дневной скоростной поезд, время в пути около четырёх часов.',
  },
  {
    id: 't2',
    type: 'ticket',
    name: 'Поезд Санкт-Петербург — Москва',
    addr: 'Московский вокзал',
    rating: 0,
    price: 3100,
    lat: 59.9303,
    lng: 30.3623,
    desc: 'Обратный билет, вечерний рейс.',
  },
  {
    id: 'e1',
    type: 'fun',
    name: 'Эрмитаж',
    addr: 'Дворцовая пл., 2',
    rating: 0,
    price: 700,
    lat: 59.9398,
    lng: 30.3146,
    desc: 'Один из крупнейших музеев мира. Время работы: 10:30–18:00.',
  },
  {
    id: 'e2',
    type: 'fun',
    name: 'Речная прогулка',
    addr: 'наб. р. Мойки, пристань',
    rating: 0,
    price: 1100,
    lat: 59.936,
    lng: 30.32,
    desc: 'Часовая прогулка по рекам и каналам. Время работы: 10:00–21:00.',
  },
  {
    id: 'e3',
    type: 'fun',
    name: 'Исаакиевский собор',
    addr: 'Исаакиевская пл., 4',
    rating: 0,
    price: 400,
    lat: 59.9343,
    lng: 30.3061,
    desc: 'Колоннада собора с видом на город. Время работы: 10:30–18:00.',
  },
  {
    id: 'e4',
    type: 'fun',
    name: 'Петергоф',
    addr: 'г. Петергоф, Разводная ул., 2',
    rating: 0,
    price: 1500,
    lat: 59.883,
    lng: 29.9086,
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
}
// HTML карточки объекта для каталога
function cardHtml(it) {
  return (
    '<article class="card hc"><div class="ph" role="img" aria-label="Фото: ' +
    it.name +
    '">Фото</div><h3><a href="#/hotel/' +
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
// Создать карту Leaflet с маркерами; line=true рисует линию маршрута и нумерует точки
function mapInit(el, pts, line) {
  if (!window.L) {
    el.innerHTML =
      '<p class="msg err">Не удалось загрузить карту. Проверьте подключение к интернету и обновите страницу.</p>';
    return null;
  }
  if (el._lm) {
    el._lm.remove();
  }
  var m = L.map(el);
  el._lm = m;
  m.setView([59.9343, 30.3351], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(m);
  var ll = pts.map(function (it, i) {
    L.marker([it.lat, it.lng], {
      title: it.name,
      icon: L.divIcon({
        className: '',
        html: '<div class="pin">' + (line ? i + 1 : '') + '</div>',
        iconSize: [30, 30],
      }),
    })
      .addTo(m)
      .bindPopup('<b>' + it.name + '</b><br>' + it.addr);
    return [it.lat, it.lng];
  });
  if (line && ll.length > 1)
    L.polyline(ll, { color: '#2563EB', weight: 4, dashArray: '10 6' }).addTo(m);
  if (ll.length) m.fitBounds(ll, { padding: [40, 40], maxZoom: 15 });
  return m;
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
      '<div class="split"><div class="main"><div class="ph" role="img" aria-label="Главное фото">Главное фото</div></div><aside class="card side" style="width:420px"><h1 style="font-size:28px">' +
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
  // Карта: список выбранных мест и маршрут
  map: function () {
    var p = getPlan(),
      its = p.ids.map(findById).filter(Boolean),
      L2 = $('#items');
    if (!its.length) {
      L2.innerHTML =
        '<p class="msg">В плане пока нет объектов. Добавьте их в <a href="#/hotels"><u>каталоге отелей</u></a> или в разделе <a href="#/tickets"><u>билетов и развлечений</u></a>.</p>';
    } else
      L2.innerHTML =
        its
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
        '</b></div>';
    mapInit($('#map'), its, true);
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
});

/* ---------- 5. ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ ----------
   Адрес вида #/hotels показывает нужный раздел без перезагрузки страницы. */
var VIEWS = ['index', 'hotels', 'hotel', 'tickets', 'map', 'plan', 'login'];
// Определить раздел по адресу, показать его и запустить его логику
function route() {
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
