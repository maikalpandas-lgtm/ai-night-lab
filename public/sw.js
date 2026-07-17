/* NightLab API proxy: browser stays on night.* — backend call is hidden from page URLs */
var BACKEND = 'https://app.' + 'ai-super-app.ru';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/api/')) return;

  event.respondWith(proxyApi(event.request, url));
});

function proxyApi(request, url) {
  var target = BACKEND + url.pathname + url.search;
  var method = request.method || 'GET';

  // Clone headers; drop hop-by-hop
  var headers = new Headers();
  request.headers.forEach(function (v, k) {
    var lk = k.toLowerCase();
    if (lk === 'host' || lk === 'origin' || lk === 'referer') return;
    headers.set(k, v);
  });
  // Backend CORS expects night origin — set explicitly
  headers.set('Origin', self.location.origin);

  var init = {
    method: method,
    headers: headers,
    mode: 'cors',
    credentials: 'omit',
    redirect: 'follow',
  };

  if (method !== 'GET' && method !== 'HEAD') {
    return request.arrayBuffer().then(function (buf) {
      if (buf && buf.byteLength) init.body = buf;
      return fetch(target, init).then(stripCors).catch(networkError);
    });
  }
  return fetch(target, init).then(stripCors).catch(networkError);
}

/** Response is same-origin to the page — no CORS headers needed for client */
function stripCors(res) {
  var h = new Headers(res.headers);
  // Avoid confusing double CORS when page reads response as same-origin
  h.delete('access-control-allow-origin');
  h.delete('access-control-allow-credentials');
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: h,
  });
}

function networkError(err) {
  return new Response(JSON.stringify({
    error: 'Нет связи с сервером. Обнови страницу или попробуй позже.',
    detail: String(err && err.message || err),
  }), {
    status: 502,
    headers: { 'Content-Type': 'application/json' },
  });
}
