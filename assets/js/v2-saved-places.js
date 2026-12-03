(function () {
  'use strict';
  const normalize = ids => [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter(id => Number.isInteger(id) && id > 0))];
  const accountId = () => {
    try { return String(JSON.parse(localStorage.getItem('inclusivehub_user') || 'null')?.id || ''); }
    catch (error) { return ''; }
  };
  const key = user => user?.id ? 'inclusive_user_saved_places_' + user.id : 'inclusive_guest_saved_places';
  const read = storageKey => {
    try { return normalize(JSON.parse(localStorage.getItem(storageKey) || '[]')); }
    catch (error) { return []; }
  };
  const write = (storageKey, ids) => localStorage.setItem(storageKey, JSON.stringify(normalize(ids)));
  let syncId = '', syncPromise = null, syncComplete = false, saveQueue = Promise.resolve();
  async function request(method, fields) {
    const response = await fetch('/saved_places.php', {
      method, credentials: 'same-origin', cache: 'no-store',
      headers: method === 'POST' ? {'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest'} : {},
      ...(method === 'POST' ? {body: JSON.stringify(fields)} : {})
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error('Saved places unavailable');
    return normalize(data.ids);
  }
  function sync(user, refresh = false) {
    if (!user?.id) return Promise.resolve(true);
    const id = String(user.id);
    if (syncId === id && syncPromise && (!refresh || !syncComplete)) return syncPromise;
    syncId = id;
    syncComplete = false;
    syncPromise = (async () => {
      const server = await request('GET');
      const migrationKey = 'inclusive_saved_places_migrated_' + id;
      const guest = read('inclusive_guest_saved_places');
      const legacy = localStorage.getItem(migrationKey) === '1' ? [] : read(key(user));
      const additions = normalize([...legacy, ...guest]);
      if (accountId() !== id) return false;
      const merged = additions.some(place => !server.includes(place))
        ? await request('POST', {add_ids: additions}) : server;
      if (accountId() !== id) return false;
      write(key(user), merged);
      localStorage.setItem(migrationKey, '1');
      if (guest.length) localStorage.removeItem('inclusive_guest_saved_places');
      syncComplete = true;
      return true;
    })().catch(() => {
      if (syncId === id) syncPromise = null;
      return false;
    });
    return syncPromise;
  }
  function toggle(user, placeId) {
    const place = Number(placeId), id = String(user?.id || '');
    if (!Number.isInteger(place) || place <= 0) return Promise.resolve(null);
    const job = saveQueue.catch(() => {}).then(async () => {
      if (id && (!await sync(user, true) || accountId() !== id)) return null;
      const current = read(key(user)), wasSaved = current.includes(place);
      let next = wasSaved ? current.filter(value => value !== place) : [...current, place];
      if (id) {
        next = await request('POST', {place_id: place, saved: !wasSaved});
        if (accountId() !== id) return null;
      }
      write(key(user), next);
      return !wasSaved;
    });
    saveQueue = job;
    return job;
  }
  window.v2SavedPlaces = {ids: user => read(key(user)), sync, toggle};
})();
