(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.PhotoStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var DB_NAME = "skincare-photos";
  var DB_VERSION = 1;

  function cleanAreaName(name) {
    var text = String(name || "").replace(/[\u2014\u2013]/g, "-").replace(/\s+/g, " ").trim();
    if (!text) return "";
    return text.slice(0, 40);
  }

  function weeksMissingPhotos(startDate, throughISO, weeksWithPhotos, weekNumberOf) {
    if (!startDate || !throughISO || typeof weekNumberOf !== "function") return [];
    var last = weekNumberOf(startDate, throughISO);
    if (!last || last < 1) return [];
    var seen = {};
    (weeksWithPhotos || []).forEach(function (week) { seen[week] = true; });
    var missing = [];
    for (var week = 1; week <= last; week += 1) {
      if (!seen[week]) missing.push(week);
    }
    return missing;
  }

  function buildPhotoBackup(areas, photos) {
    return {
      version: 1,
      kind: "skincare-photos",
      areas: (areas || []).map(function (area) {
        return { id: String(area.id), name: cleanAreaName(area.name) };
      }).filter(function (area) { return area.id && area.name; }),
      photos: (photos || []).map(function (photo) {
        return {
          id: String(photo.id),
          areaId: String(photo.areaId),
          weekNumber: Math.max(1, parseInt(photo.weekNumber, 10) || 1),
          createdAt: photo.createdAt || "",
          mime: "image/jpeg",
          dataBase64: String(photo.dataBase64 || "")
        };
      }).filter(function (photo) { return photo.id && photo.areaId && photo.dataBase64; })
    };
  }

  function parsePhotoBackup(data) {
    if (!data || typeof data !== "object" || data.kind !== "skincare-photos" || data.version !== 1) {
      return { ok: false, error: "That file is not a photos backup." };
    }
    var backup = buildPhotoBackup(data.areas, data.photos);
    return { ok: true, areas: backup.areas, photos: backup.photos };
  }

  function base64ToBlob(data, mime) {
    var binary = atob(data);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime || "image/jpeg" });
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === "undefined") {
        reject(new Error("Photos need a browser that can store them on this device."));
        return;
      }
      var request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains("areas")) db.createObjectStore("areas", { keyPath: "id" });
        if (!db.objectStoreNames.contains("photos")) {
          var store = db.createObjectStore("photos", { keyPath: "id" });
          store.createIndex("areaId", "areaId", { unique: false });
        }
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function txDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error); };
      tx.onabort = function () { reject(tx.error || new Error("Photo save was cancelled.")); };
    });
  }

  function loadAll() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(["areas", "photos"], "readonly");
        var areas = [];
        var photos = [];
        tx.objectStore("areas").openCursor().onsuccess = function (event) {
          var cursor = event.target.result;
          if (!cursor) return;
          areas.push({ id: cursor.value.id, name: cursor.value.name });
          cursor.continue();
        };
        tx.objectStore("photos").openCursor().onsuccess = function (event) {
          var cursor = event.target.result;
          if (!cursor) return;
          photos.push(cursor.value);
          cursor.continue();
        };
        tx.oncomplete = function () {
          db.close();
          areas.sort(function (a, b) { return a.name.localeCompare(b.name); });
          photos.sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); });
          resolve({ areas: areas, photos: photos });
        };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }

  function saveArea(area) {
    return openDb().then(function (db) {
      var tx = db.transaction("areas", "readwrite");
      tx.objectStore("areas").put(area);
      return txDone(tx).then(function () { db.close(); });
    });
  }

  function savePhoto(photo) {
    return openDb().then(function (db) {
      var tx = db.transaction("photos", "readwrite");
      tx.objectStore("photos").put(photo);
      return txDone(tx).then(function () { db.close(); });
    });
  }

  function deletePhoto(id) {
    return openDb().then(function (db) {
      var tx = db.transaction("photos", "readwrite");
      tx.objectStore("photos").delete(id);
      return txDone(tx).then(function () { db.close(); });
    });
  }

  function replaceAll(areas, photos) {
    return openDb().then(function (db) {
      var tx = db.transaction(["areas", "photos"], "readwrite");
      var areaStore = tx.objectStore("areas");
      var photoStore = tx.objectStore("photos");
      areaStore.clear();
      photoStore.clear();
      areas.forEach(function (area) { areaStore.put(area); });
      photos.forEach(function (photo) { photoStore.put(photo); });
      return txDone(tx).then(function () { db.close(); });
    });
  }

  return {
    cleanAreaName: cleanAreaName,
    weeksMissingPhotos: weeksMissingPhotos,
    buildPhotoBackup: buildPhotoBackup,
    parsePhotoBackup: parsePhotoBackup,
    base64ToBlob: base64ToBlob,
    loadAll: loadAll,
    saveArea: saveArea,
    savePhoto: savePhoto,
    deletePhoto: deletePhoto,
    replaceAll: replaceAll
  };
});
