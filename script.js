'use strict';
/* ============================================================
   TripMix — планировщик поездок (учебный проект)
   Данные хранятся на сервере (FastAPI + БД), в браузере остаётся только токен входа.
   Карта — Google Maps JavaScript API (ключ приходит с сервера: /api/config).
   Структура файла:
   1. Обращения к серверу (API) и вход
   2. Вспомогательные функции
   2а. Картинки объектов
   3. Карта Google
   4. Логика каждого раздела сайта
   5. Переключение разделов (маршрутизатор)
   ============================================================ */

/* ---------- 1. СЕРВЕР (API) И ВХОД ---------- */
// Адрес API: по умолчанию тот же сервер, что отдаёт сайт. Если сайт открыт отдельно (Live Server),
// задайте в config.js:  window.TRIPMIX_API = 'http://localhost:8000';
var API = (window.TRIPMIX_API || '') + '/api';
var TOKEN = 'tripmix_token', // токен входа
  USER = 'tripmix_user', // имя и почта для шапки
  TRIP = 'tripmix_trip'; // номер текущей поездки

var DATA = []; // каталог объектов (приходит с сервера)
var CUR = null; // текущая поездка со всеми объектами, стоимостью и расстояниями (ответ сервера)

var TYPES = { hotel: 'Отель', ticket: 'Билет', fun: 'Развлечение' };
var LETTERS = { hotel: 'О', ticket: 'Б', fun: 'Р' };

// Короткий поиск элемента на странице
function $(s, r) {
  return (r || document).querySelector(s);
}
// Экранирование текста перед вставкой в HTML (защита от внедрения кода)
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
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
function isLoggedIn() {
  return !!readStorage(TOKEN, null);
}
// Забыть вход (токен истёк или пользователь вышел)
function clearAuth() {
  [TOKEN, USER, TRIP].forEach(function (k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  });
  CUR = null;
}
// Запрос к серверу. Возвращает Promise с данными; при ошибке — Error с понятным текстом на русском
function api(method, path, body) {
  var opts = { method: method, headers: {} },
    t = readStorage(TOKEN, null);
  if (t) opts.headers.Authorization = 'Bearer ' + t;
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  return fetch(API + path, opts).then(
    function (r) {
      return r
        .json()
        .catch(function () {
          return null;
        })
        .then(function (data) {
          if (!r.ok) {
            var e = new Error(
              data && typeof data.detail === 'string'
                ? data.detail
                : 'Ошибка сервера. Попробуйте ещё раз позже.',
            );
            e.status = r.status;
            if (r.status === 401 && t) {
              clearAuth(); // токен недействителен
              authInit();
            }
            throw e;
          }
          return data;
        });
    },
    function () {
      var e = new Error('Нет связи с сервером. Проверьте подключение и обновите страницу.');
      e.status = 0;
      throw e;
    },
  );
}
// Загрузить текущую поездку с сервера в CUR (если пользователь вошёл и поездка создана)
function refreshTrip() {
  var id = readStorage(TRIP, null);
  if (!id || !isLoggedIn()) {
    CUR = null;
    return Promise.resolve(null);
  }
  return api('GET', '/trips/' + id).then(
    function (t) {
      CUR = t;
      return t;
    },
    function (e) {
      if (e.status === 404 || e.status === 401) {
        CUR = null;
        try {
          localStorage.removeItem(TRIP);
        } catch (x) {}
        return null;
      }
      throw e;
    },
  );
}
// Показать имя пользователя и кнопку «Выйти» вместо «Регистрация / Войти»
var AUTH_DEFAULT = null;
function authInit() {
  var a = $('#auth');
  if (!a) return;
  if (AUTH_DEFAULT === null) AUTH_DEFAULT = a.innerHTML;
  var u = readStorage(USER, null);
  if (isLoggedIn() && u) {
    a.innerHTML = '<span>' + esc(u.name) + '</span><button class="btn btn2 small" id="out">Выйти</button>';
    $('#out').onclick = function () {
      api('POST', '/auth/logout').catch(function () {});
      clearAuth();
      authInit();
      if (location.hash === '#/' || location.hash === '') route();
      else location.hash = '#/';
    };
  } else {
    a.innerHTML = AUTH_DEFAULT;
  }
}

/* ---------- 2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---------- */
// 5200 -> «5 200 ₽»
function formatPrice(n) {
  return Number(n).toLocaleString('ru-RU') + ' ₽';
}
// 12.34 -> «12,3»
function formatKm(n) {
  return Number(n).toFixed(1).replace('.', ',');
}
// Найти объект в загруженном каталоге по коду (h1, t1, e1)
function findById(id) {
  return DATA.filter(function (x) {
    return x.id === id;
  })[0];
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
  }, 2400);
}
// Добавить объект в план (на сервере проверяется: вход, владелец поездки, дубли)
function addToPlan(id) {
  if (!isLoggedIn()) {
    showToast('Войдите в аккаунт, чтобы добавлять объекты в план');
    location.hash = '#/login';
    return;
  }
  var tid = readStorage(TRIP, null);
  if (!tid) {
    showToast('Сначала создайте поездку на главной странице');
    return;
  }
  api('POST', '/trips/' + tid + '/items', { ref: id }).then(
    function (t) {
      CUR = t;
      showToast('Добавлено в план: ' + t.items[t.items.length - 1].name);
      if (window.onPlanChange) window.onPlanChange();
    },
    function (e) {
      showToast(e.message);
      if (e.status === 404) {
        refreshTrip().catch(function () {});
      }
    },
  );
}
// Убрать объект из плана (по его коду)
function removeFromPlan(id) {
  var tid = readStorage(TRIP, null),
    pt = CUR
      ? CUR.items.filter(function (x) {
          return x.id === id;
        })[0]
      : null;
  if (!tid || !pt) return;
  api('DELETE', '/trips/' + tid + '/items/' + pt.point_id).then(
    function (t) {
      CUR = t;
      showToast('Убрано из плана');
      if (window.onPlanChange) window.onPlanChange();
    },
    function (e) {
      showToast(e.message);
    },
  );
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
    esc(it.name) +
    '</a></h3><p class="mut">' +
    esc(it.addr) +
    (it.rating ? ' · рейтинг ' + String(it.rating).replace('.', ',') : '') +
    '</p><div class="bottom"><b>' +
    (it.type === 'hotel' ? 'от ' + formatPrice(it.price) + ' / ночь' : formatPrice(it.price)) +
    '</b><button class="btn small" data-add="' +
    it.id +
    '">Добавить в план</button></div></article>'
  );
}
// Сообщение об ошибке в виде блока
function errHtml(e) {
  return '<p class="msg err" role="alert">' + esc(e.message || e) + '</p>';
}

/* ---------- 3. КАРТА GOOGLE ---------- */
var GM_ID = 'DEMO_MAP_ID',
  GM_PROMISE = null,
  GM_FAILED = false;
var MAP_ERR =
  '<p class="msg err" role="alert">Не удалось загрузить карту Google. Проверьте подключение к интернету и ключ Google Maps, затем обновите страницу. Остальные функции сайта работают.</p>';

// Подключить Google Maps JavaScript API один раз (ключ берём с сервера)
function loadGoogle() {
  if (window.google && google.maps && google.maps.marker) return Promise.resolve();
  if (GM_PROMISE) return GM_PROMISE;
  GM_PROMISE = api('GET', '/config')
    .then(function (cfg) {
      GM_ID = cfg.google_map_id || 'DEMO_MAP_ID';
      if (!cfg.google_maps_key) throw new Error('Ключ Google Maps не задан');
      return new Promise(function (resolve, reject) {
        window.__gmReady = resolve;
        // Google вызывает эту функцию, если ключ неверный или не разрешён для сайта
        window.gm_authFailure = function () {
          GM_FAILED = true;
          document.querySelectorAll('.map').forEach(function (el) {
            el.innerHTML = MAP_ERR;
          });
        };
        var s = document.createElement('script');
        s.src =
          'https://maps.googleapis.com/maps/api/js?key=' +
          encodeURIComponent(cfg.google_maps_key) +
          '&language=ru&libraries=marker&v=weekly&callback=__gmReady';
        s.async = true;
        s.onerror = function () {
          reject(new Error('Скрипт карты не загрузился'));
        };
        document.head.appendChild(s);
        setTimeout(function () {
          reject(new Error('Карта слишком долго загружается'));
        }, 15000);
      });
    })
    .catch(function (e) {
      GM_PROMISE = null; // при следующем открытии карты попробуем снова
      throw e;
    });
  return GM_PROMISE;
}
// Создать пустую карту в элементе el. Promise: карта или null (если Google Maps недоступен)
function createMap(el) {
  el.innerHTML = '<p class="mut" style="padding:16px">Загрузка карты…</p>';
  return loadGoogle().then(
    function () {
      if (GM_FAILED) {
        el.innerHTML = MAP_ERR;
        return null;
      }
      el.innerHTML = '';
      var m = new google.maps.Map(el, {
        center: { lat: 59.9343, lng: 30.3351 },
        zoom: 12,
        mapId: GM_ID,
        mapTypeControl: false,
        streetViewControl: false,
        clickableIcons: false,
      });
      m._iw = new google.maps.InfoWindow();
      return m;
    },
    function () {
      el.innerHTML = MAP_ERR;
      return null;
    },
  );
}
// Круглый значок на карте: label — номер или буква, cls — цвет (plan, t-hotel, t-ticket, t-fun);
// html — содержимое всплывающего окна. Возвращает функцию, убирающую значок с карты.
function addPin(m, it, label, cls, html, z) {
  var d = document.createElement('div');
  d.className = 'pin ' + cls;
  d.textContent = label;
  d.style.transform = 'translateY(50%)'; // центр значка — в точке объекта
  var mk = new google.maps.marker.AdvancedMarkerElement({
    map: m,
    position: { lat: it.lat, lng: it.lng },
    content: d,
    title: it.name,
    zIndex: z || 0,
  });
  mk.addListener('click', function () {
    m._iw.setContent(html);
    m._iw.open({ map: m, anchor: mk });
  });
  return function () {
    mk.map = null;
  };
}
// Пунктирная линия маршрута; возвращает функцию, убирающую линию
function addRoute(m, pts) {
  var line = new google.maps.Polyline({
    map: m,
    path: pts,
    strokeOpacity: 0,
    icons: [
      {
        icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: '#2563EB', scale: 3 },
        offset: '0',
        repeat: '14px',
      },
    ],
  });
  return function () {
    line.setMap(null);
  };
}
// Приблизить карту так, чтобы были видны все точки (pts — список {lat, lng})
function fitTo(m, pts) {
  if (!pts.length) return;
  if (pts.length === 1) {
    m.setCenter(pts[0]);
    m.setZoom(15);
    return;
  }
  var b = new google.maps.LatLngBounds();
  pts.forEach(function (p) {
    b.extend(p);
  });
  m.fitBounds(b, 40);
  google.maps.event.addListenerOnce(m, 'idle', function () {
    if (m.getZoom() > 15) m.setZoom(15);
  });
}
// Мини-карта для страницы отеля и плана; line=true нумерует точки и рисует маршрут
function mapInit(el, pts, line) {
  return createMap(el).then(function (m) {
    if (!m) return null;
    var ll = [];
    pts.forEach(function (it, i) {
      var html = '<b>' + esc(it.name) + '</b><br>' + esc(it.addr);
      addPin(m, it, line ? i + 1 : LETTERS[it.type], line ? 'plan' : 't-' + it.type, html);
      ll.push({ lat: it.lat, lng: it.lng });
    });
    if (line && ll.length > 1) addRoute(m, ll);
    fitTo(m, ll);
    return m;
  });
}
// Текст всплывающего окна точки на большой карте
function popupHtml(it, inPlan) {
  var price = it.type === 'hotel' ? formatPrice(it.price) + ' / ночь' : formatPrice(it.price);
  return (
    '<b>' +
    esc(it.name) +
    '</b><br>' +
    esc(it.addr) +
    '<br>' +
    price +
    '<br>' +
    (inPlan
      ? '<button class="btn btn2 small pop" data-del="' + it.id + '">Убрать из плана</button>'
      : '<button class="btn small pop" data-add="' + it.id + '">Добавить в план</button>')
  );
}

/* ---------- 4. ЛОГИКА РАЗДЕЛОВ ----------
   pages.<раздел>() запускается каждый раз, когда раздел открывается. */
var pages = {
  // Главная: форма создания поездки
  index: function () {
    var f = $('#tripForm'),
      err = $('#err'),
      btn = f.querySelector('button[type="submit"]');
    refreshTrip()
      .then(function (t) {
        if (t) {
          f.city.value = t.city;
          f.start.value = t.start;
          f.end.value = t.end;
          f.guests.value = t.guests;
        }
      })
      .catch(function () {});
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
      if (!isLoggedIn()) {
        showToast('Войдите или зарегистрируйтесь, чтобы создать и сохранить поездку');
        location.hash = '#/login';
        return;
      }
      btn.disabled = true;
      api('POST', '/trips', {
        city: f.city.value.trim(),
        start: f.start.value,
        end: f.end.value,
        guests: Math.max(1, +f.guests.value || 1),
      })
        .then(function (t) {
          CUR = t;
          writeStorage(TRIP, t.id);
          location.hash = '#/hotels';
        })
        .catch(function (e) {
          err.textContent = e.message;
          err.hidden = false;
        })
        .then(function () {
          btn.disabled = false;
        });
    };
  },
  // Каталог отелей: поиск и фильтры выполняет сервер
  hotels: function () {
    var g = $('#list'),
      f = $('#filters'),
      seq = 0,
      timer = null;
    function draw() {
      var q = $('#q').value.trim(),
        mx = +$('#price').value,
        rt = +$('#rating').value,
        n = ++seq;
      g.innerHTML = '<p class="mut">Загрузка…</p>';
      api(
        'GET',
        '/catalog?type=hotel&q=' + encodeURIComponent(q) + '&max_price=' + mx + '&min_rating=' + rt,
      ).then(
        function (r) {
          if (n !== seq) return; // пришёл ответ на устаревший запрос
          DATA = r;
          g.innerHTML = r.length
            ? r.map(cardHtml).join('')
            : '<p class="msg">По вашему запросу ничего не найдено. Измените фильтры.</p>';
        },
        function (e) {
          if (n === seq) g.innerHTML = errHtml(e);
        },
      );
    }
    f.oninput = function () {
      $('#pv').textContent = formatPrice(+$('#price').value);
      clearTimeout(timer);
      timer = setTimeout(draw, 250);
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      draw();
    };
    $('#pv').textContent = formatPrice(+$('#price').value);
    refreshTrip()
      .catch(function () {})
      .then(function () {
        if (CUR) $('#q').value = CUR.city;
        draw();
      });
  },
  // Страница одного объекта (код берётся из адреса #/hotel/<id>)
  hotel: function (id) {
    var box = $('#box');
    box.innerHTML = '<p class="mut">Загрузка…</p>';
    Promise.all([api('GET', '/catalog/' + encodeURIComponent(id)), refreshTrip().catch(function () {})]).then(
      function (res) {
        var it = res[0];
        document.title = it.name + ' — TripMix';
        box.innerHTML =
          '<div class="split"><div class="main"><div class="ph" id="mainPhoto">' +
          picture(it) +
          '</div>' +
          thumbsHtml(it) +
          '</div><aside class="card side wide"><h1 style="font-size:28px">' +
          esc(it.name) +
          '</h1><p class="mut">' +
          esc(it.addr) +
          (it.rating ? ' · рейтинг ' + String(it.rating).replace('.', ',') : '') +
          '</p><p>' +
          esc(it.desc) +
          '</p><b style="font-size:24px">' +
          (it.type === 'hotel' ? formatPrice(it.price) + ' / ночь' : formatPrice(it.price)) +
          '</b><p class="mut" id="calc"></p><button class="btn" data-add="' +
          it.id +
          '">Добавить в план</button><div id="hm" class="map s"></div></aside></div>';
        if (CUR && it.type === 'hotel')
          $('#calc').textContent = 'Проживание ' + CUR.nights + ' ноч.: ' + formatPrice(it.price * CUR.nights);
        mapInit($('#hm'), [it], false);
      },
      function (e) {
        box.innerHTML = errHtml(e) + '<p>Вернитесь в <a href="#/hotels"><u>каталог</u></a>.</p>';
      },
    );
  },
  // Билеты и развлечения
  tickets: function () {
    ['ticket', 'fun'].forEach(function (t) {
      var box = $('#' + t);
      box.innerHTML = '<p class="mut">Загрузка…</p>';
      api('GET', '/catalog?type=' + t).then(
        function (r) {
          box.innerHTML = r.map(cardHtml).join('');
        },
        function (e) {
          box.innerHTML = errHtml(e);
        },
      );
    });
  },
  // Карта: все объекты каталога, мой маршрут, фильтры, «Где я»
  map: function () {
    var items = $('#items');
    items.innerHTML = '<p class="mut">Загрузка…</p>';
    Promise.all([
      createMap($('#map')),
      api('GET', '/catalog'),
      refreshTrip().catch(function () {}),
    ]).then(
      function (res) {
        var m = res[0];
        DATA = res[1];
        if (!m) {
          items.innerHTML = '';
          return;
        }
        var layer = [], // функции, убирающие значки и линию с карты
          here = null,
          show = { hotel: true, ticket: true, fun: true };

        // Перерисовать маркеры, маршрут и список слева
        function draw() {
          var its = CUR ? CUR.items : [],
            inPlan = {},
            line = [];
          m._iw.close();
          layer.forEach(function (rm) {
            rm();
          });
          layer = [];
          its.forEach(function (x) {
            inPlan[x.id] = true;
          });
          DATA.forEach(function (it) {
            if (!show[it.type] || inPlan[it.id]) return;
            layer.push(addPin(m, it, LETTERS[it.type], 't-' + it.type, popupHtml(it, false)));
          });
          its.forEach(function (it, i) {
            layer.push(addPin(m, it, i + 1, 'plan', popupHtml(it, true), 1000));
            line.push({ lat: it.lat, lng: it.lng });
          });
          if (line.length > 1) layer.push(addRoute(m, line));
          if (!isLoggedIn())
            items.innerHTML =
              '<p class="msg"><a href="#/login"><u>Войдите</u></a>, чтобы собирать маршрут и сохранять план.</p>';
          else if (!CUR)
            items.innerHTML =
              '<p class="msg">Сначала <a href="#/"><u>создайте поездку</u></a>: укажите город и даты.</p>';
          else
            items.innerHTML = its.length
              ? its
                  .map(function (x, i) {
                    return (
                      '<div class="card it"><span class="num">' +
                      (i + 1) +
                      '</span><div class="t"><b>' +
                      esc(x.name) +
                      '</b><p class="mut">' +
                      TYPES[x.type] +
                      '</p></div></div>'
                    );
                  })
                  .join('') +
                '<div class="card"><p class="mut">Расстояние: ' +
                formatKm(CUR.distance_km) +
                ' км</p><b>Итого: ' +
                formatPrice(CUR.total_cost) +
                '</b></div>'
              : '<p class="msg">В плане пока нет объектов. Нажмите на точку на карте и выберите «Добавить в план».</p>';
        }
        // Приблизить карту к маршруту (или ко всем объектам, если план пуст)
        function fit() {
          var its = CUR && CUR.items.length ? CUR.items : DATA;
          fitTo(
            m,
            its.map(function (it) {
              return { lat: it.lat, lng: it.lng };
            }),
          );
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
              var ll = { lat: pos.coords.latitude, lng: pos.coords.longitude },
                d = document.createElement('div');
              d.style.cssText =
                'width:18px;height:18px;border-radius:50%;background:#111827;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translateY(50%)';
              if (here) here.map = null;
              here = new google.maps.marker.AdvancedMarkerElement({
                map: m,
                position: ll,
                content: d,
                title: 'Вы здесь',
              });
              m.setCenter(ll);
              m.setZoom(14);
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
      function (e) {
        items.innerHTML = errHtml(e);
      },
    );
  },
  // Мой план: список, кнопки Вверх/Вниз/Удалить, сохранение, «Мои поездки»
  plan: function () {
    var box = $('#plan');
    if (!isLoggedIn()) {
      box.innerHTML =
        '<p class="msg">План и сохранённые поездки доступны после входа. <a href="#/login"><u>Войдите или зарегистрируйтесь</u></a>.</p>';
      return;
    }
    box.innerHTML = '<p class="mut">Загрузка…</p>';
    function load() {
      refreshTrip().then(draw, function (e) {
        box.innerHTML = errHtml(e);
      });
    }
    function draw() {
      var p = CUR,
        its = p ? p.items : [],
        h = '';
      if (p) {
        h =
          '<div class="split"><div class="main" style="display:flex;flex-direction:column;gap:12px"><h1 style="font-size:28px">Мой план: ' +
          '<span id="c"></span></h1><p class="mut" id="d"></p>';
        h += its.length
          ? its
              .map(function (x, i) {
                return (
                  '<div class="card it"><span class="num">' +
                  (i + 1) +
                  '</span><div class="t"><b>' +
                  esc(x.name) +
                  '</b><p class="mut">' +
                  TYPES[x.type] +
                  (x.leg_km !== null ? ' · ' + formatKm(x.leg_km) + ' км от предыдущей точки' : '') +
                  '</p></div><b>' +
                  formatPrice(x.cost) +
                  '</b><button class="btn btn2 small" data-act="up" data-pid="' +
                  x.point_id +
                  '"' +
                  (i === 0 ? ' disabled' : '') +
                  '>Вверх</button><button class="btn btn2 small" data-act="down" data-pid="' +
                  x.point_id +
                  '"' +
                  (i === its.length - 1 ? ' disabled' : '') +
                  '>Вниз</button><button class="btn btn2 small" data-act="del" data-pid="' +
                  x.point_id +
                  '">Удалить</button></div>'
                );
              })
              .join('')
          : '<p class="msg">План пуст. Добавьте отель, билеты и развлечения.</p>';
        h +=
          '<div class="row"><a class="btn" href="#/hotels">Добавить объект</a></div></div><aside class="card side"><h3>Сводка</h3><div id="m" class="map s"></div><p class="mut">Расстояние между точками: ' +
          formatKm(p.distance_km) +
          ' км</p><b style="font-size:24px">' +
          formatPrice(p.total_cost) +
          '</b><p class="mut">Отель считается за ночь, билеты и развлечения — на каждого путешественника.</p>' +
          '<label class="in">Название поездки<input id="tname" maxlength="150"></label>' +
          '<button class="btn" id="save">Сохранить поездку</button><p class="msg" id="ok" role="status" hidden></p></aside></div>';
      } else {
        h =
          '<p class="msg">Сначала <a href="#/"><u>создайте поездку</u></a> или откройте одну из сохранённых ниже.</p>';
      }
      h +=
        '<section><h2 style="font-size:22px;margin-bottom:12px">Мои поездки</h2><div id="saved" style="display:flex;flex-direction:column;gap:10px"><p class="mut">Загрузка…</p></div></section>';
      box.innerHTML = h;
      if (p) {
        $('#c').textContent = p.city;
        $('#d').textContent =
          p.start.split('-').reverse().join('.') +
          ' — ' +
          p.end.split('-').reverse().join('.') +
          ', путешественников: ' +
          p.guests;
        $('#tname').value = p.name;
        mapInit($('#m'), its, true);
        $('#save').onclick = function () {
          var o = $('#ok'),
            name = $('#tname').value.trim();
          o.hidden = false;
          o.classList.remove('err');
          if (!its.length) {
            o.textContent = 'Добавьте хотя бы один объект, чтобы сохранить поездку.';
            return;
          }
          api('PATCH', '/trips/' + p.id, { name: name || p.name }).then(
            function (t) {
              CUR = t;
              o.textContent = 'Поездка сохранена: «' + t.name + '». Она в списке «Мои поездки».';
              drawTrips();
            },
            function (e) {
              o.classList.add('err');
              o.textContent = e.message;
            },
          );
        };
      }
      drawTrips();
    }
    function drawTrips() {
      var b = $('#saved');
      api('GET', '/trips').then(
        function (s) {
          if (!b) return;
          b.innerHTML = s.length ? '' : '<p class="mut">Пока нет сохранённых поездок.</p>';
          s.forEach(function (x) {
            var d = document.createElement('div');
            d.className = 'card it';
            d.innerHTML =
              '<div class="t"><b></b><p class="mut"></p></div><button class="btn btn2 small" data-open="' +
              x.id +
              '">Открыть</button><button class="btn btn2 small" data-rm="' +
              x.id +
              '">Удалить</button>';
            d.querySelector('b').textContent = x.name;
            d.querySelector('p').textContent =
              'Объектов: ' + x.items_count + ' · ' + formatPrice(x.total_cost) + (CUR && CUR.id === x.id ? ' · открыта' : '');
            b.appendChild(d);
          });
        },
        function (e) {
          if (b) b.innerHTML = errHtml(e);
        },
      );
    }
    box.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var tid = readStorage(TRIP, null),
        req;
      if (b.dataset.act === 'up' || b.dataset.act === 'down') {
        req = api('POST', '/trips/' + tid + '/items/' + b.dataset.pid + '/move', { direction: b.dataset.act });
      } else if (b.dataset.act === 'del') {
        req = api('DELETE', '/trips/' + tid + '/items/' + b.dataset.pid);
      } else if (b.dataset.open !== undefined) {
        writeStorage(TRIP, +b.dataset.open);
        load();
        return;
      } else if (b.dataset.rm !== undefined) {
        if (!window.confirm('Удалить поездку? Это действие нельзя отменить.')) return;
        api('DELETE', '/trips/' + b.dataset.rm).then(function () {
          if (+b.dataset.rm === +tid) {
            try {
              localStorage.removeItem(TRIP);
            } catch (x) {}
            CUR = null;
          }
          showToast('Поездка удалена');
          load();
        }, function (er) {
          showToast(er.message);
        });
        return;
      } else return;
      req.then(
        function (t) {
          CUR = t;
          draw();
        },
        function (er) {
          showToast(er.message);
        },
      );
    };
    load();
  },
  // Вход и регистрация (запросы к серверу, пароль хранится в БД только в виде хэша)
  login: function () {
    document.querySelectorAll('[data-view="login"] form').forEach(function (f) {
      var isReg = !!f.elements.namedItem('name');
      f.onsubmit = function (e) {
        e.preventDefault();
        var er = f.querySelector('.msg'),
          btn = f.querySelector('button'),
          em = f.email.value.trim(),
          pw = f.password.value,
          nm = isReg ? f.elements.namedItem('name').value.trim() : '';
        er.hidden = true;
        function fail(t) {
          er.textContent = t;
          er.hidden = false;
        }
        if (!/^\S+@\S+\.\S+$/.test(em)) return fail('Введите корректный адрес электронной почты.');
        if (pw.length < 6) return fail('Пароль должен быть не короче 6 символов.');
        if (isReg && !nm) return fail('Введите имя.');
        btn.disabled = true;
        api('POST', isReg ? '/auth/register' : '/auth/login', isReg ? { name: nm, email: em, password: pw } : { email: em, password: pw })
          .then(function (r) {
            writeStorage(TOKEN, r.token);
            writeStorage(USER, r.user);
            f.reset();
            authInit();
            location.hash = '#/';
          })
          .catch(function (x) {
            fail(x.message);
          })
          .then(function () {
            btn.disabled = false;
          });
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
  if (d) removeFromPlan(d.dataset.del);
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
  // Проверить, что сохранённый вход ещё действителен
  if (isLoggedIn())
    api('GET', '/auth/me').then(
      function (u) {
        writeStorage(USER, u);
        authInit();
      },
      function () {},
    );
});
