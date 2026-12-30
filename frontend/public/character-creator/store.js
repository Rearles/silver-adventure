// Where the characters are kept: this site's own API. The sign-in is the one the main page made, and the site decides from it whose character is whose.
const store = (() => {
  const session = () => { try { return JSON.parse(localStorage.getItem('player-site:session')) || {}; } catch { return {}; } };
  /* Answers {ok, status, ...what the site sent}. No connection is status 0. */
  async function call(path, method = 'GET', body) {
    const text = body && JSON.stringify(body);
    try {
      const r = await fetch('/api/' + path, {method, body: text, cache: 'no-store', keepalive: method !== 'GET' && (text || '').length < 60000, headers: {Authorization: 'Bearer ' + session().token}});
      return {...await r.json().catch(() => ({})), ok: r.ok, status: r.status};
    } catch { return {ok: false, status: 0, error: 'You are offline.'}; }
  }
  // The last changes also stay on this device until the site has them.
  const key = id => 'character-creator:' + id;
  return {
    call, signedIn: () => !!session().token, isGm: () => session().role === 'gm', name: () => session().name || '',
    act: (id, action, body = {}) => call(`characters/${id}/${action}`, 'POST', body),
    keep: (id, x) => { try { x ? localStorage.setItem(key(id), JSON.stringify(x)) : localStorage.removeItem(key(id)); } catch { /* no room, or not allowed */ } },
    kept: id => { try { return JSON.parse(localStorage.getItem(key(id))); } catch { return null; } }
  };
})();
