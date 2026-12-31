// Where the NPCs are kept: this site's own API, which answers only the GM. The sign-in is the one the main page made.
const store = (() => {
  const session = () => { try { return JSON.parse(localStorage.getItem('player-site:session')) || {}; } catch { return {}; } };
  /* Answers {ok, status, ...what the site sent}. No connection is status 0. */
  async function call(path, method = 'GET', body) {
    const file = body instanceof Blob, text = body && !file ? JSON.stringify(body) : body;
    try {
      const r = await fetch('/api/' + path, {method, body: text, cache: 'no-store', keepalive: method !== 'GET' && !file && (text || '').length < 60000, headers: {Authorization: 'Bearer ' + session().token}});
      return {...await r.json().catch(() => ({})), ok: r.ok, status: r.status};
    } catch { return {ok: false, status: 0, error: 'You are offline.'}; }
  }
  // The last changes also stay on this device until the site has them.
  const mark = 'npc-changes:';
  return {
    call, isGm: () => session().role === 'gm',
    keep: (id, x) => { try { x ? localStorage.setItem(mark + id, JSON.stringify(x)) : localStorage.removeItem(mark + id); } catch { /* no room, or not allowed */ } },
    kept: () => { try { return Object.keys(localStorage).filter(k => k.startsWith(mark)).map(k => [k.slice(mark.length), JSON.parse(localStorage.getItem(k))]); } catch { return []; } }
  };
})();
