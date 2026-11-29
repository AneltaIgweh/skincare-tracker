var CACHE = "skincare-routine-v3";
var ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./routine.js",
  "./app.js",
  "./photos.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(ASSETS);
  }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key !== CACHE;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () {
    return self.clients.claim();
  }));
});

function isTutorialVideo(url) {
  return /\.mp4(?:$|\?)/.test(url);
}

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var video = isTutorialVideo(event.request.url);
  event.respondWith(fetch(event.request).then(function (response) {
    var sameOrigin = response && response.type === "basic" && response.status === 200;
    if (sameOrigin) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) {
        cache.put(event.request, copy);
      });
    }
    return response;
  }).catch(function () {
    return caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      if (video) return new Response("", { status: 504, statusText: "Offline" });
      return caches.match("./index.html");
    });
  }));
});
