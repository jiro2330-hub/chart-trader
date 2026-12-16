// 차트 트레이더 서비스 워커 — 한 번 연 뒤에는 인터넷 없이도 실행
const CORE = 'ct-core-v21';          // 게임 화면을 고쳐 올릴 때 이 숫자를 올리면 새 버전으로 바뀜
const DATA = 'ct-data-20261118-k1000';    // 주가 데이터 기준일 (tools/build_game_data.py 가 자동으로 바꿈)
const CORE_FILES = [
  './', './index.html', './manifest.webmanifest',
  './assets/app.css', './assets/fonts/PretendardVariable.subset.woff2',
  './data/index.js',
  './assets/ait-bridge.js', './assets/icons/icon-180.png', './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/icon-512-maskable.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CORE && k !== DATA).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // 게임 화면: 인터넷이 되면 최신판, 안 되면 저장해 둔 것
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const c = res.clone(); caches.open(CORE).then(cc => cc.put('./index.html', c)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 종목 데이터(300개): 처음 플레이할 때 받아서 보관 → 다음부터는 저장된 것 사용
  const bucket = req.url.includes('/data/stocks/') ? DATA : CORE;
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(bucket).then(cc => cc.put(req, c)); }
      return res;
    }))
  );
});
