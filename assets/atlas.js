"use strict";
const mapElement = document.getElementById("atlas-map");
const periodFilter = document.getElementById("atlas-period");
const mapStatus = document.getElementById("atlas-status");
const baseControl = document.getElementById("atlas-base");
const allPoints = JSON.parse(mapElement.dataset.places);
const filterState = new URLSearchParams(location.search);
const markers = new Map();
const places = [...document.querySelectorAll("[data-place]")];
const events = [...document.querySelectorAll("[data-event-period]")];
let atlasMap;
let centerPoint = filterState.get("place") ?? "";

if (window.L && allPoints.length) {
  atlasMap = L.map(mapElement,{scrollWheelZoom:false});
  atlasMap.fitBounds(L.latLngBounds(allPoints.map(place=>place.coordinates)),{padding:[35,35],maxZoom:15});
  L.control.scale({imperial:false}).addTo(atlasMap);
  for (const place of allPoints) {
    const popup = document.createElement("a");
    popup.href = "place-" + place.id + ".html";
    popup.textContent = place.title;
    const marker = L.circleMarker(place.coordinates,{radius:9,color:"#fff",weight:3,fillColor:"#205674",fillOpacity:1});
    marker.bindPopup(popup);
    marker.bindTooltip(place.title,{direction:"top"});
    marker.addTo(atlasMap);
    marker.on("click",() => {
      centerPoint = place.id;
      setAtlasState();
    });
    markers.set(place.id, marker);
  }
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
    maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  tiles.on("tileerror",() => {
    if (!atlasMap.hasLayer(tiles)) return;
    atlasMap.removeLayer(tiles);
    mapStatus.textContent = "تعذّر تحميل خريطة الأساس. بقيت النقاط ودليل المواضع متاحين.";
    baseControl.textContent = "أعد محاولة إظهار خريطة OpenStreetMap";
  });
  baseControl.hidden = false;
  baseControl.addEventListener("click",() => {
    const enabled = atlasMap.hasLayer(tiles);
    if (enabled) atlasMap.removeLayer(tiles);
    else tiles.addTo(atlasMap);
    baseControl.textContent = enabled ? "أظهر خريطة OpenStreetMap الحديثة" : "أخفِ خريطة الأساس";
    mapStatus.textContent = enabled ? "تُعرض النقاط على شبكة إحداثيات." : "الخريطة الأساسية حديثة. تُذكر مصادر كلّ نقطة في دليل المواضع.";
  });
  for (const button of document.querySelectorAll("[data-focus-place]")) {
    button.hidden = false;
    button.addEventListener("click",() => {
      centerPoint = button.dataset.focusPlace;
      showPoint();
      setAtlasState();
    });
  }
}

function showPoint() {
  const marker = markers.get(centerPoint);
  if (!marker || !atlasMap.hasLayer(marker)) return;
  atlasMap.panTo(marker.getLatLng());
  marker.openPopup();
}

function applyPeriod() {
  const filter = periodFilter.value;
  for (const item of places) {
    item.hidden = !!filter && item.dataset.period !== filter;
    const marker = markers.get(item.dataset.place);
    if (!marker) continue;
    if (item.hidden) atlasMap.removeLayer(marker);
    else marker.addTo(atlasMap);
  }
  for (const event of events) event.hidden = !!filter && event.dataset.eventPeriod !== filter;
}

function setAtlasState() {
  const params = new URLSearchParams();
  if (centerPoint) params.set("place",centerPoint);
  if (periodFilter.value) params.set("period",periodFilter.value);
  const path = "explore.html" + (params.size ? "?" + params : "");
  history.replaceState(null,"",path + location.hash);
  try {
    sessionStorage.setItem("raqqa-history:atlas",path);
  } catch {
    // Filtering remains available when session storage is disabled.
  }
}

periodFilter.value = filterState.get("period") ?? "";
periodFilter.addEventListener("change",() => {
  applyPeriod();
  showPoint();
  setAtlasState();
});
applyPeriod();
showPoint();
setAtlasState();

