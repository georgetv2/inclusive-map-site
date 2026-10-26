(function () {
  'use strict';

  var TILE = 256;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function project(lat, lng, zoom) {
    var size = TILE * Math.pow(2, zoom);
    var sine = Math.sin(Math.max(-85.0511, Math.min(85.0511, Number(lat))) * Math.PI / 180);
    return { x: (Number(lng) + 180) / 360 * size, y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * size };
  }

  function layer(name) {
    var element = document.createElement('div');
    element.className = name;
    Object.assign(element.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
    return element;
  }

  function DesignPreviewMap(container, options) {
    this.container = container;
    this.onSelect = options && options.onSelect;
    this.level = 14;
    this.center = project(41.705, 44.791, this.level);
    this.places = [];
    this.route = [];
    this.tiles = new Map();
    this.markers = [];
    this.selectedId = null;
    this.insets = { left: 0, top: 0, right: 0, bottom: 0 };
    this.frame = 0;
    this.drag = null;
    this.disposed = false;
    this.originalStyle = container.getAttribute('style');
    this.originalTabindex = container.getAttribute('tabindex');
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    Object.assign(container.style, { overflow: 'hidden', touchAction: 'none', backgroundColor: '#e8ede9' });
    if (!container.hasAttribute('tabindex')) container.tabIndex = 0;

    this.tileLayer = layer('dp-map-tiles');
    this.routeLayer = document.createElementNS(SVG_NS, 'svg');
    this.routeLayer.classList.add('dp-map-routes');
    this.routeLayer.setAttribute('aria-hidden', 'true');
    Object.assign(this.routeLayer.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    this.routeLine = document.createElementNS(SVG_NS, 'polyline');
    this.routeLine.classList.add('dp-map-route');
    this.routeLine.setAttribute('fill', 'none');
    this.routeLine.setAttribute('stroke', '#167c91');
    this.routeLine.setAttribute('stroke-width', '5');
    this.routeLine.setAttribute('stroke-linecap', 'round');
    this.routeLine.setAttribute('stroke-linejoin', 'round');
    this.routeLayer.appendChild(this.routeLine);
    this.markerLayer = layer('dp-map-markers');
    this.attribution = document.createElement('div');
    this.attribution.className = 'dp-map-attribution';
    Object.assign(this.attribution.style, { position: 'absolute', right: '0', bottom: '0', zIndex: '5', padding: '3px 7px', background: 'rgba(255,255,255,.94)', color: '#334155', font: '10px/1.4 Arial,sans-serif', pointerEvents: 'auto' });
    [['© OpenStreetMap', 'https://www.openstreetmap.org/copyright']].forEach(function (item, index) {
      if (index) this.attribution.appendChild(document.createTextNode(' · '));
      var link = document.createElement('a');
      link.textContent = item[0];
      link.href = item[1];
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.color = 'inherit';
      this.attribution.appendChild(link);
    }, this);
    container.append(this.tileLayer, this.routeLayer, this.markerLayer, this.attribution);

    this.pointerDown = function (event) {
      if (event.button !== 0 || event.target.closest('button,a')) return;
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, centerX: this.center.x, centerY: this.center.y };
      container.setPointerCapture(event.pointerId);
      container.style.cursor = 'grabbing';
      container.focus({ preventScroll: true });
    }.bind(this);
    this.pointerMove = function (event) {
      if (!this.drag || this.drag.id !== event.pointerId) return;
      this.center.x = this.drag.centerX - event.clientX + this.drag.x;
      this.center.y = this.drag.centerY - event.clientY + this.drag.y;
      this.schedule();
    }.bind(this);
    this.pointerUp = function (event) {
      if (!this.drag || this.drag.id !== event.pointerId) return;
      this.drag = null;
      container.style.cursor = '';
      if (container.hasPointerCapture(event.pointerId)) container.releasePointerCapture(event.pointerId);
    }.bind(this);
    this.keyDown = function (event) {
      if (event.target !== container) return;
      var offsets = { ArrowLeft: [-90, 0], ArrowRight: [90, 0], ArrowUp: [0, -90], ArrowDown: [0, 90] };
      if (offsets[event.key]) {
        event.preventDefault();
        this.center.x += offsets[event.key][0];
        this.center.y += offsets[event.key][1];
        this.schedule();
      } else if (event.key === '+' || event.key === '=' || event.key === '-') {
        event.preventDefault();
        this.zoom(event.key === '-' ? -1 : 1);
      }
    }.bind(this);
    container.addEventListener('pointerdown', this.pointerDown);
    container.addEventListener('pointermove', this.pointerMove);
    container.addEventListener('pointerup', this.pointerUp);
    container.addEventListener('pointercancel', this.pointerUp);
    container.addEventListener('lostpointercapture', this.pointerUp);
    container.addEventListener('keydown', this.keyDown);
    this.resizeObserver = new ResizeObserver(this.schedule.bind(this));
    this.resizeObserver.observe(container);
    this.schedule();
  }

  DesignPreviewMap.prototype.schedule = function () {
    if (this.disposed || this.frame) return;
    this.frame = requestAnimationFrame(function () {
      this.frame = 0;
      this.render();
    }.bind(this));
  };

  DesignPreviewMap.prototype.screenPoint = function (lat, lng) {
    var point = project(lat, lng, this.level);
    var size = TILE * Math.pow(2, this.level);
    var dx = point.x - this.center.x;
    dx -= Math.round(dx / size) * size;
    return { x: dx + this.anchorX, y: point.y - this.center.y + this.anchorY };
  };

  DesignPreviewMap.prototype.render = function () {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    if (!this.width || !this.height) return;
    var horizontal = this.insets.left + this.insets.right;
    var vertical = this.insets.top + this.insets.bottom;
    var xScale = horizontal ? Math.min(1, Math.max(0, this.width - 32) / horizontal) : 1;
    var yScale = vertical ? Math.min(1, Math.max(0, this.height - 32) / vertical) : 1;
    this.anchorX = (this.width + (this.insets.left - this.insets.right) * xScale) / 2;
    this.anchorY = (this.height + (this.insets.top - this.insets.bottom) * yScale) / 2;
    this.attribution.style.right = this.insets.right * xScale + 'px';
    this.attribution.style.bottom = this.insets.bottom * yScale + 'px';
    var count = Math.pow(2, this.level);
    var size = count * TILE;
    this.center.x = ((this.center.x % size) + size) % size;
    this.center.y = Math.max(0, Math.min(size, this.center.y));
    var left = this.center.x - this.anchorX;
    var top = this.center.y - this.anchorY;
    var used = new Set();
    for (var x = Math.floor(left / TILE); x <= Math.floor((left + this.width) / TILE); x++) {
      for (var y = Math.max(0, Math.floor(top / TILE)); y <= Math.min(count - 1, Math.floor((top + this.height) / TILE)); y++) {
        var key = this.level + '/' + x + '/' + y;
        used.add(key);
        var tile = this.tiles.get(key);
        if (!tile) {
          tile = document.createElement('img');
          tile.className = 'dp-map-tile';
          tile.alt = '';
          tile.draggable = false;
          tile.setAttribute('aria-hidden', 'true');
          tile.width = TILE;
          tile.height = TILE;
          Object.assign(tile.style, { position: 'absolute', width: TILE + 'px', height: TILE + 'px', maxWidth: 'none', userSelect: 'none' });
          tile.onerror = function () { this.style.visibility = 'hidden'; };
          tile.src = 'https://tile.openstreetmap.org/' + this.level + '/' + ((x % count + count) % count) + '/' + y + '.png';
          this.tileLayer.appendChild(tile);
          this.tiles.set(key, tile);
        }
        tile.style.left = Math.round(x * TILE - left) + 'px';
        tile.style.top = Math.round(y * TILE - top) + 'px';
      }
    }
    this.tiles.forEach(function (tile, key) {
      if (!used.has(key)) { tile.remove(); this.tiles.delete(key); }
    }, this);
    this.markers.forEach(function (marker) {
      var point = this.screenPoint(marker.place.lat, marker.place.lng);
      marker.button.style.left = point.x + 'px';
      marker.button.style.top = point.y + 'px';
      marker.button.hidden = point.x < -40 || point.x > this.width + 40 || point.y < -40 || point.y > this.height + 40;
    }, this);
    this.routeLayer.setAttribute('viewBox', '0 0 ' + this.width + ' ' + this.height);
    this.routeLine.setAttribute('points', this.route.map(function (coordinates) {
      var point = this.screenPoint(coordinates[0], coordinates[1]);
      return point.x + ',' + point.y;
    }, this).join(' '));
  };

  DesignPreviewMap.prototype.setPlaces = function (places, selectedId) {
    this.places = (Array.isArray(places) ? places : []).filter(function (place) {
      return place && Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng));
    });
    this.markerLayer.replaceChildren();
    this.markers = this.places.map(function (place) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'dp-map-marker' + (place.status === 'unknown' ? ' status-unknown' : '');
      button.setAttribute('aria-label', String(place.name || 'Place'));
      button.title = String(place.name || 'Place');
      button.dataset.placeId = String(place.id);
      Object.assign(button.style, { position: 'absolute', pointerEvents: 'auto', translate: '-50% -50%' });
      var icon = document.createElementNS(SVG_NS, 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('width', '21');
      icon.setAttribute('height', '21');
      icon.setAttribute('fill', 'none');
      icon.setAttribute('stroke', 'currentColor');
      icon.setAttribute('stroke-width', '1.8');
      icon.setAttribute('stroke-linecap', 'round');
      icon.setAttribute('stroke-linejoin', 'round');
      icon.setAttribute('aria-hidden', 'true');
      var head = document.createElementNS(SVG_NS, 'circle');
      head.setAttribute('cx', '13');
      head.setAttribute('cy', '4');
      head.setAttribute('r', '2');
      var body = document.createElementNS(SVG_NS, 'path');
      body.setAttribute('d', 'm12 7-1 6h6l3 6m-9-9h6M8 10a6 6 0 1 0 7 9');
      icon.append(head, body);
      button.appendChild(icon);
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        this.setSelected(place.id);
        if (typeof this.onSelect === 'function') this.onSelect(place.id);
      }.bind(this));
      this.markerLayer.appendChild(button);
      return { place: place, button: button };
    }, this);
    this.setSelected(selectedId === undefined ? this.selectedId : selectedId);
    this.schedule();
  };

  DesignPreviewMap.prototype.setSelected = function (id) {
    this.selectedId = id;
    this.markers.forEach(function (marker) {
      var selected = id !== null && id !== undefined && String(marker.place.id) === String(id);
      marker.button.classList.toggle('is-selected', selected);
      marker.button.setAttribute('aria-pressed', String(selected));
      marker.button.style.zIndex = selected ? '2' : '1';
    });
  };

  DesignPreviewMap.prototype.focus = function (lat, lng) {
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return;
    this.center = project(lat, lng, this.level);
    this.schedule();
  };

  DesignPreviewMap.prototype.setInsets = function (insets) {
    ['left', 'top', 'right', 'bottom'].forEach(function (edge) {
      var value = Number(insets && insets[edge]);
      this.insets[edge] = Number.isFinite(value) ? Math.max(0, value) : 0;
    }, this);
    this.schedule();
  };

  DesignPreviewMap.prototype.zoom = function (delta) {
    var next = Math.max(3, Math.min(19, this.level + Math.round(Number(delta) || 0)));
    var scale = Math.pow(2, next - this.level);
    this.center.x *= scale;
    this.center.y *= scale;
    this.level = next;
    this.schedule();
  };

  DesignPreviewMap.prototype.setRoute = function (coordinates) {
    this.route = (Array.isArray(coordinates) ? coordinates : []).filter(function (point) {
      return Array.isArray(point) && point.length >= 2 && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1]));
    });
    this.schedule();
  };

  DesignPreviewMap.prototype.clearRoute = function () { this.setRoute([]); };

  DesignPreviewMap.prototype.destroy = function () {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    var container = this.container;
    container.removeEventListener('pointerdown', this.pointerDown);
    container.removeEventListener('pointermove', this.pointerMove);
    container.removeEventListener('pointerup', this.pointerUp);
    container.removeEventListener('pointercancel', this.pointerUp);
    container.removeEventListener('lostpointercapture', this.pointerUp);
    container.removeEventListener('keydown', this.keyDown);
    [this.tileLayer, this.routeLayer, this.markerLayer, this.attribution].forEach(function (element) { element.remove(); });
    if (this.originalStyle === null) container.removeAttribute('style'); else container.setAttribute('style', this.originalStyle);
    if (this.originalTabindex === null) container.removeAttribute('tabindex'); else container.setAttribute('tabindex', this.originalTabindex);
    this.tiles.clear();
  };

  window.DesignPreviewMap = DesignPreviewMap;
}());
