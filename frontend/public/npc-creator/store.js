// Where the NPCs are kept: this site's own API, which answers only the GM. The sign-in is the one the main page made.
const store = (() => {
  const session = () => { try { return JSON.parse(localStorage.getItem('player-site:session')) || {}; } catch { return {}; } };
  async function call(path, method = 'GET', body) {
    const text = body && JSON.stringify(body);
    const r = await fetch('/api/' + path, {method, body: text, cache: 'no-store', keepalive: method !== 'GET' && (text || '').length < 60000, headers: {Authorization: 'Bearer ' + session().token}});
    if (!r.ok) throw Object.assign(Error('load'), {signin: r.status === 401 || r.status === 403});
    return r.json();
  }
  return {
    isGm: () => session().role === 'gm',
    // A house is known by its name here, so its name is its id.
    houses: async () => (await call('world/world/nations')).nations.flatMap(n => n.houses.map(h => ({id: h, name: h, king: n.name}))).sort((a, c) => a.name.localeCompare(c.name)),
    list: async () => new Map(Object.entries((await call('npcs')).npcs)),
    set: (id, doc) => call('npcs/' + id, 'PUT', doc),
    remove: id => call('npcs/' + id, 'DELETE'),
  };
})();
