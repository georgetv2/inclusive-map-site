(function () {
  "use strict";

  var TOKEN = "pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA";
  var CENTER = [44.7831, 41.7151];
  var markers = [];
  var userMarker = null;
  var map = null;

  mapboxgl.accessToken = TOKEN;
  if (!mapboxgl.supported()) {
    document.documentElement.classList.add("mapbox-fallback");
    return;
  }

  function markerElement(help, item) {
    var tour = help && item && item.is_tour;
    var el = document.createElement("button");
    el.className = "mapbox-premium-pin" + (help ? " help" : "") + (tour ? " tour" : "");
    el.type = "button";
    el.setAttribute("aria-label", tour ? "ტურის მეგზურის მოთხოვნა" : (help ? "დახმარების მოთხოვნა" : "ადაპტირებული ადგილი"));
    el.innerHTML = "<span>" + (tour ? "🌐" : (help ? "♡" : "♿")) + "</span>";
    return el;
  }

  function ensureMap() {
    if (map) return map;
    map = window.mapboxMap = new mapboxgl.Map({
      container: "mapboxMap",
      style: "mapbox://styles/mapbox/standard",
      center: CENTER,
      zoom: 12.8,
      pitch: 38,
      bearing: -8,
      attributionControl: true
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: true }), "bottom-right");
    return map;
  }

  function clearMarkers() {
    markers.forEach(function (marker) { marker.remove(); });
    markers = [];
  }

  window.mapboxRenderMap = function (items, help, onSelect) {
    var activeMap = ensureMap();
    clearMarkers();
    var bounds = new mapboxgl.LngLatBounds();
    var valid = 0;

    (items || []).slice(0, 140).forEach(function (item) {
      var lat = Number(item.lat || item.latitude || (item.meeting_location && item.meeting_location.lat) || item.start_lat);
      var lng = Number(item.lng || item.lon || item.longitude || (item.meeting_location && item.meeting_location.lng) || item.start_lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) return;
      var el = markerElement(help, item);
      el.addEventListener("click", function () { onSelect(item); });
      markers.push(new mapboxgl.Marker({ element: el, anchor: "bottom" }).setLngLat([lng, lat]).addTo(activeMap));
      bounds.extend([lng, lat]);
      valid += 1;
    });

    if (valid) {
      activeMap.fitBounds(bounds, {
        padding: { top: 190, right: 34, bottom: 270, left: 34 },
        maxZoom: 14.2,
        duration: 850
      });
    }
  };

  window.mapboxLocate = function () {
    var activeMap = ensureMap();
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) return reject(new Error("მდებარეობა მიუწვდომელია"));
      navigator.geolocation.getCurrentPosition(function (pos) {
        var at = [pos.coords.longitude, pos.coords.latitude];
        if (userMarker) userMarker.remove();
        var el = document.createElement("div");
        el.className = "mapbox-user-dot";
        userMarker = new mapboxgl.Marker({ element: el }).setLngLat(at).addTo(activeMap);
        activeMap.easeTo({ center: at, zoom: 15.6, pitch: 48, duration: 900 });
        resolve(at);
      }, reject, { enableHighAccuracy: true, timeout: 9000 });
    });
  };

  function setRouteData(route) {
    var activeMap = ensureMap();
    var data = { type: "Feature", properties: {}, geometry: route.geometry };
    if (activeMap.getSource("inclusive-route")) {
      activeMap.getSource("inclusive-route").setData(data);
    } else {
      activeMap.addSource("inclusive-route", { type: "geojson", data: data });
      activeMap.addLayer({
        id: "inclusive-route-shadow",
        type: "line",
        source: "inclusive-route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 11, "line-opacity": 0.95 }
      });
      activeMap.addLayer({
        id: "inclusive-route-line",
        type: "line",
        source: "inclusive-route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#087cf0", "line-width": 6, "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, "#087cf0", 1, "#08bfd5"] }
      });
    }
  }

  function showRouteCard(route) {
    var old = document.getElementById("routeSummary");
    if (old) old.remove();
    var card = document.createElement("section");
    card.id = "routeSummary";
    card.className = "route-summary";
    var minutes = Math.max(1, Math.round(route.duration / 60));
    var distance = route.distance < 1000 ? Math.round(route.distance) + " მ" : (route.distance / 1000).toFixed(1) + " კმ";
    var steps = ((route.legs && route.legs[0] && route.legs[0].steps) || []).slice(0, 3);
    card.innerHTML =
      '<button class="route-close" aria-label="მარშრუტის დახურვა">×</button>' +
      '<span class="route-kicker">MAPBOX NAVIGATION</span>' +
      "<div class=\"route-metrics\"><strong>" + minutes + " წთ</strong><span>" + distance + "</span></div>" +
      '<div class="route-steps">' + steps.map(function (step) {
        return "<p>" + escapeHtml(step.maneuver.instruction || "გააგრძელეთ მარშრუტით") + "</p>";
      }).join("") + "</div>";
    document.getElementById("phone").appendChild(card);
    card.querySelector(".route-close").onclick = function () {
      card.remove();
      if (map.getLayer("inclusive-route-line")) map.removeLayer("inclusive-route-line");
      if (map.getLayer("inclusive-route-shadow")) map.removeLayer("inclusive-route-shadow");
      if (map.getSource("inclusive-route")) map.removeSource("inclusive-route");
    };
  }

  function escapeHtml(value) {
    var node = document.createElement("div");
    node.textContent = String(value || "");
    return node.innerHTML;
  }

  window.mapboxRoute = async function (destination) {
    var activeMap = ensureMap();
    var origin;
    try {
      origin = await window.mapboxLocate();
    } catch (error) {
      var center = activeMap.getCenter();
      origin = [center.lng, center.lat];
    }
    var dest = [Number(destination[1]), Number(destination[0])];
    var url = "https://api.mapbox.com/directions/v5/mapbox/walking/" +
      origin.join(",") + ";" + dest.join(",") +
      "?alternatives=true&geometries=geojson&overview=full&steps=true&language=ka&access_token=" + encodeURIComponent(TOKEN);
    var response = await fetch(url);
    var payload = await response.json();
    if (!response.ok || !payload.routes || !payload.routes[0]) throw new Error("მარშრუტი ვერ მოიძებნა");
    var route = payload.routes[0];
    setRouteData(route);
    showRouteCard(route);
    var bounds = new mapboxgl.LngLatBounds();
    route.geometry.coordinates.forEach(function (coord) { bounds.extend(coord); });
    activeMap.fitBounds(bounds, { padding: { top: 180, right: 40, bottom: 330, left: 40 }, duration: 900 });
    return route;
  };

  ensureMap();
})();
