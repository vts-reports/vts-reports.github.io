/* VTS EGYPT — تقرير شغل اليوم
   بيخزّن الأبلكيشن على الموبايل عشان يفتح حتى لو مفيش أي نت.
   لما يكون فيه نت بيجيب أحدث نسخة، ولما مايكونش بيفتح النسخة المتخزنة. */
var CACHE = 'vts-app-v10';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                                   // الرفع للسيرفر مالوش دعوة بالكاش
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                    // أي حاجة برّه الأبلكيشن (جوجل) زي ما هي

  // الصفحة نفسها: من النت لو موجود (عشان التحديثات توصل)، ولو النت مش موجود أو بطيء: من الموبايل
  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) === 0 && url.pathname.slice(scopePath.length).indexOf('/') >= 0) return;   // صفحات تانية في فولدرات (زي لوحة المتابعة) مالهاش دعوة بالأبلكيشن
  if (url.pathname === scopePath || url.pathname === scopePath + 'index.html') {
    e.respondWith(new Promise(function (resolve) {
      var done = false;
      var fromCache = function () {
        return caches.match('index.html').then(function (r) { return r || caches.match('./'); });
      };
      var t = setTimeout(function () { fromCache().then(function (r) { if (r && !done) { done = true; resolve(r); } }); }, 3500);
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {   // نسأل GitHub على طول (من غير كاش المتصفح) عشان التحديث يوصل فورًا
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
        }
        if (!done) { done = true; clearTimeout(t); resolve(res); }
      }).catch(function () {
        fromCache().then(function (r) { if (!done) { done = true; clearTimeout(t); resolve(r || Response.error()); } });
      });
    }));
    return;
  }

  // الأيقونات والملفات الثابتة: من الموبايل الأول
  e.respondWith(caches.match(req).then(function (r) {
    return r || fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
