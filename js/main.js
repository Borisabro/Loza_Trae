/* ==========================================================================
   ЛОЗА — «моторчик» сайта
   Этот файл читает данные из папки data и рисует карточки, меню,
   разделы «Обо мне», «Изготовление», «Уход», отзывы и подставляет
   ваши контакты во все страницы.
   Вам сюда заглядывать не нужно. Правки делаются в папке data.
   ========================================================================== */

(function () {
  'use strict';

  var items   = window.SITE_ITEMS    || [];
  var info    = window.SITE_CONTACTS || {};
  var about   = window.SITE_ABOUT    || {};
  var process = window.SITE_PROCESS  || {};
  var care    = window.SITE_CARE     || {};
  var reviews = window.SITE_REVIEWS  || [];

  // Ссылки на каналы лежат в data/contacts.js с именами «ссылка_…».
  // Здесь короткие подписи из разметки переводятся в эти имена.
  var MESSENGER_KEYS = {
    telegram:      'ссылка_telegram',
    vk:            'ссылка_vk',
    max:           'ссылка_max',
    whatsapp:      'ссылка_whatsapp',
    одноклассники: 'ссылка_одноклассники'
  };

  /* ------------------------ вспомогательные штуки ------------------------ */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isFilled(v) { return v && String(v).trim() !== ''; }

  // Ищем фото: если в данных указан полный путь или ссылка — используем как есть,
  // если только имя файла — берём его из папки images/works/
  function photoSrc(name) {
    if (!name) return '';
    if (/^(https?:|images\/|\.\/)/.test(name)) return name;
    return 'images/works/' + name;
  }

  var PHOTO_PLACEHOLDER =
    '<div class="no-photo">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">' +
        '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/>' +
        '<path d="M21 16l-5-5-3.5 3.5L10 12l-7 7"/>' +
      '</svg>' +
      '<span>Фото скоро появится</span>' +
    '</div>';

  function mediaHTML(item) {
    var src = photoSrc(item.фото);
    if (!src) return PHOTO_PLACEHOLDER;
    return '<img src="' + esc(src) + '" alt="' + esc(item.название || 'Изделие из бумажной лозы') +
           '" loading="lazy" decoding="async">';
  }

  // Строка списка: первая фраза до точки выделяется жирным.
  // Например: "Честность. Называю цену." → «Честность.» + пояснение.
  function principleLi(text) {
    var s = String(text == null ? '' : text);
    var m = s.match(/^([^.?!]{1,60}[.?!])\s*(.*)$/);
    if (m && m[2]) return '<li><b>' + esc(m[1]) + '</b> ' + esc(m[2]) + '</li>';
    return '<li>' + esc(s) + '</li>';
  }

  /* ----------------------------- КОНТАКТЫ -------------------------------- */

  function applyContacts() {
    // Базовые контакты: название, мастер, город, телефон, почта и т.д.
    $$('[data-site]').forEach(function (el) {
      var key = el.getAttribute('data-site');
      var val = info[key];
      if (!isFilled(val)) { el.style.display = 'none'; return; }
      if (el.tagName === 'IMG') {
        el.setAttribute('src', val);
      } else if (el.tagName === 'A') {
        var href = val;
        if (key === 'почта') href = 'mailto:' + val;
        else if (key === 'телефон') href = 'tel:' + String(val).replace(/[^+\d]/g, '');
        el.setAttribute('href', href);

        var custom = el.getAttribute('data-text');
        if (custom === 'скрыть') { /* текст уже написан в разметке */ }
        else { el.textContent = custom || val; }
      } else {
        el.textContent = val;
      }
    });

    // Текущий год в подвале
    var y = $('#year');
    if (y) y.textContent = new Date().getFullYear();

    // Кнопки/ссылки мессенджеров прячем, пока адрес не заполнен
    $$('[data-messenger]').forEach(function (el) {
      var key = MESSENGER_KEYS[el.getAttribute('data-messenger')] || el.getAttribute('data-messenger');
      var val = info[key];
      if (!isFilled(val)) { el.style.display = 'none'; }
      else { el.setAttribute('href', val); }
    });

    // Текст телефона там, где нужен просто номер
    $$('[data-phone-text]').forEach(function (el) {
      el.textContent = isFilled(info.телефон) ? info.телефон : 'телефон уточняется';
    });

    // Блок «Самозанятость, оплата, согласие»
    var legal = $('#legal');
    if (legal) {
      var rows = [];
      if (isFilled(info.юр_статус)) rows.push('<li><b>Официальный статус:</b> ' + esc(info.юр_статус) + '</li>');
      if (isFilled(info.инн))       rows.push('<li><b>ИНН:</b> ' + esc(info.инн) + '</li>');
      if (isFilled(info.оплата))    rows.push('<li><b>Оплата:</b> ' + esc(info.оплата) + '</li>');
      if (!rows.length) { legal.style.display = 'none'; }
      else {
        legal.innerHTML =
          '<ul class="ticks">' + rows.join('') + '</ul>' +
          '<p class="form__note">Отправляя заявку, вы соглашаетесь на обработку ваших данных,' +
          ' чтобы мастер могла ответить. Данные никому не передаются.</p>';
      }
    }
  }

  /* --------------------------- ОБО МНЕ ---------------------------------- */

  function renderAbout() {
    if (!window.SITE_ABOUT) return;

    $$('[data-about]').forEach(function (el) {
      var val = about[el.getAttribute('data-about')];
      if (el.tagName === 'IMG') {
        if (isFilled(val)) el.setAttribute('src', photoSrc(val));
        else el.style.display = 'none';
        return;
      }
      if (!isFilled(val)) { el.style.display = 'none'; return; }
      el.textContent = val;
    });

    var par = $('#about-paragraphs');
    if (par) {
      par.innerHTML = (about.абзацы || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
    }

    var pr = $('#about-principles');
    if (pr) {
      pr.innerHTML = (about.принципы || []).map(principleLi).join('');
    }

    var mat = $('#about-materials');
    if (mat) {
      mat.innerHTML = (about.материалы || []).map(function (m) {
        return '<div class="feature"><h3>' + esc(m.заголовок) + '</h3>' +
               '<p>' + esc(m.текст) + '</p></div>';
      }).join('');
    }
  }

  /* ------------------------ КАК РОЖДАЕТСЯ ИЗДЕЛИЕ ------------------------ */

  function renderProcess() {
    if (!window.SITE_PROCESS) return;

    $$('[data-process]').forEach(function (el) {
      var val = process[el.getAttribute('data-process')];
      if (!isFilled(val)) { el.style.display = 'none'; return; }
      el.textContent = val;
    });

    var box = $('#process-steps');
    if (!box) return;

    var steps = process.шаги || [];
    if (!steps.length) {
      box.innerHTML = '<div class="empty-note">Здесь скоро появятся шаги с фотографиями.</div>';
      return;
    }

    box.innerHTML = steps.map(function (s, i) {
      var src = photoSrc(s.фото);
      var media = src
        ? '<img src="' + esc(src) + '" alt="' + esc(s.название || 'Изготовление изделия из бумажной лозы') +
          '" loading="lazy" decoding="async">'
        : PHOTO_PLACEHOLDER;
      return '<div class="process__item">' +
        '<div class="process__media">' + media + '</div>' +
        '<div class="process__body">' +
          '<span class="process__num">Шаг ' + (i + 1) + '</span>' +
          '<h3>' + esc(s.название) + '</h3>' +
          '<p>' + esc(s.описание) + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ------------------------------- УХОД --------------------------------- */

  function renderCare() {
    if (!window.SITE_CARE) return;

    $$('[data-care]').forEach(function (el) {
      var val = care[el.getAttribute('data-care')];
      if (!isFilled(val)) { el.style.display = 'none'; return; }
      el.textContent = val;
    });

    var can = $('#care-can');
    if (can) can.innerHTML = (care.можно || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    var cant = $('#care-cannot');
    if (cant) cant.innerHTML = (care.нельзя || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    var faq = $('#care-faq');
    if (faq) {
      faq.innerHTML = (care.вопросы || []).map(function (q, i) {
        return '<details' + (i === 0 ? ' open' : '') + '>' +
          '<summary>' + esc(q.вопрос) + '</summary>' +
          '<p>' + esc(q.ответ) + '</p>' +
        '</details>';
      }).join('');
    }
  }

  /* ------------------------- МЕНЮ НА ТЕЛЕФОНЕ ---------------------------- */

  function initMenu() {
    var burger = $('.burger');
    var mobile = $('.mobile-nav');
    if (!burger || !mobile) return;
    burger.addEventListener('click', function () {
      var open = mobile.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('.mobile-nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        mobile.classList.remove('is-open');
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------------------------- КАРТОЧКИ -------------------------------- */

  function cardHTML(item, index) {
    var status = isFilled(item.наличие)
      ? '<span class="card__badge">' + esc(item.наличие) + '</span>' : '';
    var meta = [];
    if (isFilled(item.раздел)) meta.push(esc(item.раздел));
    if (isFilled(item.размер)) meta.push(esc(item.размер));

    return '<article class="card">' +
      '<div class="card__media">' + status + mediaHTML(item) + '</div>' +
      '<div class="card__body">' +
        '<h3 class="card__title">' + esc(item.название) + '</h3>' +
        (meta.length ? '<p class="card__meta">' + meta.join(' · ') + '</p>' : '') +
        '<p class="card__price">' + esc(item.цена || 'Цена по запросу') + '</p>' +
        '<button class="card__more" type="button" data-item="' + index + '">Подробнее и заказ</button>' +
      '</div>' +
    '</article>';
  }

  function renderGrid(container, list, withIndexFrom) {
    if (!list.length) {
      container.innerHTML = '<div class="empty-note">Здесь пока пусто. Скоро появятся новые изделия.</div>';
      return;
    }
    container.innerHTML = list.map(function (it) {
      return cardHTML(it, withIndexFrom ? items.indexOf(it) : it.__i);
    }).join('');
  }

  function renderHomeWorks() {
    var box = $('#home-works');
    if (!box) return;
    var featured = items.filter(function (it) { return String(it.на_главной).toLowerCase() === 'да'; });
    if (!featured.length) featured = items.slice(0, 6);
    featured = featured.slice(0, 6);
    featured.forEach(function (it) { it.__i = items.indexOf(it); });
    renderGrid(box, featured, false);
  }

  function renderGallery() {
    var box = $('#works-grid');
    var filters = $('#filters');
    if (!box) return;

    if (!items.length) {
      box.innerHTML = '<div class="empty-note">В файле данных пока нет изделий. ' +
        'Откройте <b>data/items.js</b> и добавьте первое изделие по образцу.</div>';
      if (filters) filters.innerHTML = '';
      return;
    }

    items.forEach(function (it, i) { it.__i = i; });

    var sections = ['Все'];
    items.forEach(function (it) {
      var s = (it.раздел || '').trim();
      if (s && sections.indexOf(s) === -1) sections.push(s);
    });

    if (filters) {
      filters.innerHTML = sections.map(function (s, i) {
        return '<button class="filter' + (i === 0 ? ' is-active' : '') +
               '" type="button" data-filter="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('');

      filters.addEventListener('click', function (e) {
        var btn = e.target.closest('.filter');
        if (!btn) return;
        $$('.filter', filters).forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        var f = btn.getAttribute('data-filter');
        var list = f === 'Все' ? items : items.filter(function (it) { return (it.раздел || '') === f; });
        renderGrid(box, list, false);
      });
    }

    renderGrid(box, items, false);
  }

  /* ---------------------------- ОТЗЫВЫ ---------------------------------- */

  function renderReviews() {
    var box = $('#reviews');
    if (!box) return;
    var list = Array.isArray(reviews) ? reviews : [];
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = list.map(function (r) {
      return '<div class="review">' +
        '<p class="review__text">' + esc(r.текст) + '</p>' +
        '<p class="review__author">' + esc(r.имя) + '</p>' +
      '</div>';
    }).join('');
  }

  /* --------------------------- ОКНО ИЗДЕЛИЯ ------------------------------ */

  function initModal() {
    var modal = $('#item-modal');
    if (!modal) return;
    var boxMedia = $('.modal__media', modal);
    var boxBody  = $('.modal__body', modal);

    function open(index) {
      var it = items[index];
      if (!it) return;

      var src = photoSrc(it.фото);
      boxMedia.innerHTML = src
        ? '<img src="' + esc(src) + '" alt="' + esc(it.название) + '">'
        : PHOTO_PLACEHOLDER;

      var specs = '';
      if (isFilled(it.раздел))  specs += '<li><b>Раздел:</b> ' + esc(it.раздел) + '</li>';
      if (isFilled(it.размер))  specs += '<li><b>Размеры:</b> ' + esc(it.размер) + '</li>';
      if (isFilled(it.материал)) specs += '<li><b>Материал:</b> ' + esc(it.материал) + '</li>';
      if (isFilled(it.срок))    specs += '<li><b>Срок изготовления:</b> ' + esc(it.срок) + '</li>';
      if (isFilled(it.наличие)) specs += '<li><b>Наличие:</b> ' + esc(it.наличие) + '</li>';

      var orderUrl = 'contacts.html?izdelie=' + encodeURIComponent(it.название) + '#forma';

      boxBody.innerHTML =
        '<h2>' + esc(it.название) + '</h2>' +
        '<p class="modal__price">' + esc(it.цена || 'Цена по запросу') + '</p>' +
        (it.описание ? '<p class="modal__desc">' + esc(it.описание) + '</p>' : '') +
        (specs ? '<ul class="modal__specs">' + specs + '</ul>' : '') +
        '<a class="btn btn--primary btn--wide" href="' + orderUrl + '">Заказать это изделие</a>';

      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-item]');
      if (btn) { open(Number(btn.getAttribute('data-item'))); return; }
      if (e.target.closest('.modal__close') || e.target.classList.contains('modal__overlay')) close();
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ------------------------- ФОРМА ЗАЯВКИ -------------------------------- */

  function initForm() {
    var form = $('#zayavka-form');
    if (!form) return;

    // Подставляем название изделия, если пришли из карточки
    try {
      var p = new URLSearchParams(window.location.search).get('izdelie');
      var select = form.querySelector('[name="item"]');
      if (p && select) {
        var opt = document.createElement('option');
        opt.value = p; opt.textContent = p; opt.selected = true;
        select.insertBefore(opt, select.firstChild);
      }
    } catch (e) { /* старые браузеры — не страшно */ }

    // Отправка через сервис Web3Forms (если он включён в data/contacts.js)
    var service = String(info.форма_сервис || '').toLowerCase();
    var key = info.web3forms_ключ;

    if (service === 'web3forms' && isFilled(key)) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = form.querySelector('button[type="submit"]');
        var old = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

        var data = new FormData(form);
        data.append('access_key', key);
        data.append('subject', 'Новая заявка с сайта');

        fetch('https://api.web3forms.com/submit', { method: 'POST', body: data })
          .then(function (r) { return r.json(); })
          .then(function () { window.location.href = 'spasibo.html'; })
          .catch(function () {
            alert('Не удалось отправить заявку. Напишите, пожалуйста, напрямую в мессенджер или позвоните.');
            if (btn) { btn.disabled = false; btn.textContent = old; }
          });
      });
    }

    // Отправка уведомления в Telegram (если включено в data/contacts.js)
    if (isFilled(info.telegram_токен) && isFilled(info.telegram_чат)) {
      form.addEventListener('submit', function () {
        function val(n) {
          var el = form.elements[n];
          return el && el.value ? el.value : '—';
        }
        var text =
          'Новая заявка с сайта\n' +
          'Имя: ' + val('name') + '\n' +
          'Связь: ' + val('contact') + '\n' +
          'Удобно: ' + val('channel') + '\n' +
          'Изделие: ' + val('item') + '\n' +
          'Пожелания: ' + val('message');
        try {
          fetch('https://api.telegram.org/bot' + info.telegram_токен + '/sendMessage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: info.telegram_чат, text: text })
          });
        } catch (e) { /* уведомление не критично */ }
      });
    }
  }

  /* --------------------------- ЯНДЕКС.МЕТРИКА ---------------------------- */

  function initMetrika() {
    var id = String(info.метрика_номер || '').trim();
    if (!id || id === '0' || id === '00000000') return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(Number(id), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
  }

  /* ------------------------------- СТАРТ --------------------------------- */

  document.addEventListener('DOMContentLoaded', function () {
    applyContacts();
    renderAbout();
    renderProcess();
    renderCare();
    initMenu();
    renderHomeWorks();
    renderGallery();
    renderReviews();
    initModal();
    initForm();
    initMetrika();
  });
})();
