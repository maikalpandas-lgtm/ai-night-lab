(function () {
  var AGE_KEY = 'nightlab_age_ok_v1';
  var AUTH_KEY = 'nightlab_auth_v1';
  var API = '';
  var gate = document.getElementById('age-gate');
  var app = document.getElementById('app');
  var yes = document.getElementById('age-yes');
  var no = document.getElementById('age-no');
  var y = document.getElementById('y');
  if (y) y.textContent = String(new Date().getFullYear());

  var allItems = [];
  var cat = 'all';
  var query = '';
  var swReady = null;

  function ensureSw() {
    if (swReady) return swReady;
    if (!('serviceWorker' in navigator)) {
      swReady = Promise.resolve(false);
      return swReady;
    }
    swReady = navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then(function () { return navigator.serviceWorker.ready; })
      .then(function () { return true; })
      .catch(function () { return false; });
    return swReady;
  }

  function enter() {
    try { localStorage.setItem(AGE_KEY, '1'); } catch (_) {}
    if (gate) gate.classList.add('hidden');
    if (app) app.classList.remove('hidden');
    bootFeed();
  }

  try {
    if (localStorage.getItem(AGE_KEY) === '1') enter();
  } catch (_) {}

  if (yes) yes.addEventListener('click', enter);
  if (no) no.addEventListener('click', function () {
    if (gate) gate.innerHTML = '<div class="age-card"><h1>18+</h1><p style="color:var(--muted)">NightLab только для взрослых.</p></div>';
  });

  function loadAuth() {
    try {
      var raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.telegram_id || !o.auth_token) return null;
      return o;
    } catch (_) { return null; }
  }

  function headers() {
    var h = { 'X-Night-Age': '18', 'X-Client': 'nightlab' };
    var auth = loadAuth();
    if (auth) h['Authorization'] = 'Bearer ' + auth.telegram_id + ':' + auth.auth_token;
    return h;
  }

  async function apiFetch(path, opts) {
    opts = opts || {};
    await ensureSw();
    try {
      return await fetch(API + path, opts);
    } catch (e) {
      var msg = (e && e.message) || String(e);
      if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
        throw new Error('Нет связи с сервером. Обнови страницу.');
      }
      throw e;
    }
  }

  function itemMode(it) {
    var m = (it.mode || it.scriptMode || '').toLowerCase();
    if (m === 'i2v' || m === 't2v') return m;
    // heuristic from prompt / model id
    var style = String(it.style || it.model || '').toLowerCase();
    if (style.indexOf('t2v') >= 0) return 't2v';
    if (style.indexOf('budget') >= 0 || style.indexOf('standard') >= 0) return 'i2v';
    return '';
  }

  function matchesCat(it, c) {
    if (c === 'all' || c === 'new') return true;
    var mode = itemMode(it);
    if (c === 'photo') return mode === 'i2v';
    if (c === 'text') return mode === 't2v' || mode === '';
    if (c === 'vertical') return !it.aspect || it.aspect === '9:16' || it.aspect === 'auto';
    if (c === 'horizontal') return it.aspect === '16:9';
    return true;
  }

  function matchesQuery(it, q) {
    if (!q) return true;
    var hay = String(it.prompt || '').toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function filtered() {
    var list = allItems.slice();
    if (cat === 'new') {
      list.sort(function (a, b) {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
    }
    return list.filter(function (it) {
      return matchesCat(it, cat) && matchesQuery(it, query);
    });
  }

  function render() {
    var grid = document.getElementById('feed-grid');
    var empty = document.getElementById('feed-empty');
    var count = document.getElementById('feed-count');
    var title = document.getElementById('feed-title');
    var list = filtered();

    var titles = {
      all: 'Все ролики',
      new: 'Новое',
      photo: 'С фото',
      text: 'Только текст',
      vertical: 'Вертикаль',
      horizontal: 'Горизонталь',
    };
    if (title) title.textContent = query ? ('Поиск: «' + query + '»') : (titles[cat] || 'Ролики');
    if (count) count.textContent = list.length ? (list.length + ' видео') : '';

    grid.innerHTML = '';
    if (!list.length) {
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    list.forEach(function (it) {
      var card = document.createElement('article');
      card.className = 'ph-card';
      var thumb = document.createElement('div');
      thumb.className = 'ph-thumb';
      var v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'metadata';
      v.src = it.url;
      v.setAttribute('playsinline', '');
      thumb.appendChild(v);
      var dur = document.createElement('span');
      dur.className = 'dur';
      dur.textContent = 'AI';
      thumb.appendChild(dur);

      card.addEventListener('mouseenter', function () {
        try { v.currentTime = 0; v.play(); } catch (_) {}
      });
      card.addEventListener('mouseleave', function () {
        try { v.pause(); v.currentTime = 0; } catch (_) {}
      });

      var meta = document.createElement('div');
      meta.className = 'ph-meta';
      var t = document.createElement('div');
      t.className = 'ph-title';
      t.textContent = it.prompt || 'Без описания';
      var s = document.createElement('div');
      s.className = 'ph-sub';
      var mode = itemMode(it);
      s.textContent = (mode === 'i2v' ? 'С фото' : mode === 't2v' ? 'Только текст' : 'AI') +
        (it.createdAt ? ' · ' + formatDate(it.createdAt) : '');
      meta.appendChild(t);
      meta.appendChild(s);

      card.appendChild(thumb);
      card.appendChild(meta);
      card.onclick = function () { openLb(it); };
      grid.appendChild(card);
    });
  }

  function formatDate(d) {
    try {
      var dt = new Date(d);
      if (isNaN(dt.getTime())) return '';
      return dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    } catch (_) { return ''; }
  }

  function openLb(it) {
    var lb = document.getElementById('lightbox');
    var v = document.getElementById('lb-video');
    var cap = document.getElementById('lb-cap');
    v.src = it.url;
    cap.textContent = it.prompt || '';
    lb.classList.remove('hidden');
  }
  document.getElementById('lb-close').onclick = function () {
    var lb = document.getElementById('lightbox');
    var v = document.getElementById('lb-video');
    v.pause();
    v.removeAttribute('src');
    v.load();
    lb.classList.add('hidden');
  };
  document.getElementById('lightbox').addEventListener('click', function (e) {
    if (e.target.id === 'lightbox') document.getElementById('lb-close').click();
  });

  async function loadFeed() {
    var st = document.getElementById('feed-status');
    var er = document.getElementById('feed-err');
    st.textContent = 'Загрузка…';
    er.textContent = '';
    try {
      var r = await apiFetch('/api/night/gallery', { headers: headers() });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok && r.status !== 401) {
        // 401 without auth is ok for older API — show empty
        if (r.status === 401) {
          allItems = [];
          st.textContent = '';
          render();
          return;
        }
        throw new Error(d.error || ('Ошибка ' + r.status));
      }
      allItems = (d.items || []).map(function (it) {
        var sd = it.scriptData || it.script_data || {};
        if (typeof sd === 'string') {
          try { sd = JSON.parse(sd); } catch (_) { sd = {}; }
        }
        return {
          id: it.id,
          prompt: it.prompt || '',
          url: it.url || it.result_url,
          createdAt: it.createdAt || it.created_at,
          mode: (sd && sd.mode) || it.mode || '',
          style: it.style || (sd && sd.model) || '',
          aspect: (sd && sd.aspect_ratio) || '',
        };
      }).filter(function (it) { return !!it.url; });
      st.textContent = '';
      render();
    } catch (e) {
      st.textContent = '';
      er.textContent = e.message || String(e);
      document.getElementById('feed-empty').classList.remove('hidden');
    }
  }

  // categories
  var cats = document.getElementById('cats');
  if (cats) {
    cats.addEventListener('click', function (e) {
      var btn = e.target.closest('.cat');
      if (!btn) return;
      cat = btn.getAttribute('data-cat') || 'all';
      Array.prototype.forEach.call(cats.querySelectorAll('.cat'), function (b) {
        b.classList.toggle('on', b === btn);
      });
      render();
    });
  }

  // search
  var form = document.getElementById('search-form');
  var input = document.getElementById('search-input');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      query = (input && input.value || '').trim().toLowerCase();
      render();
    });
  }
  if (input) {
    var t = null;
    input.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        query = (input.value || '').trim().toLowerCase();
        render();
      }, 200);
    });
  }

  function bootFeed() {
    ensureSw().then(function () { return loadFeed(); });
  }

  // if already entered via storage, enter() called bootFeed
})();
