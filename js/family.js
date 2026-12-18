// Ein lokales Elternkonto pro Browser. Die PIN ist eine Kindersicherung.
const family = (() => {
  const accountKey = 'entdeckerland.familie';
  const selectionKey = 'entdeckerland.auswahl';
  const retryKey = 'entdeckerland.pinPause';
  const newPinLength = 6;
  const avatars = ['fox', 'owl'];

  function read() {
    const data = JSON.parse(localStorage.getItem(accountKey));
    if (data && (!Array.isArray(data.children) || !data.hash || !data.salt)) {
      throw new Error('Ungültige Kontodaten');
    }
    // Die früher gewählte Sonne wird durch das neue Tierbild ersetzt.
    for (const child of data?.children || []) {
      if (child.avatar === 'sonne') {
        child.avatar = 'hase';
        child.chosePortrait = true;
      }
    }
    return data;
  }

  async function fingerprint(pin, salt) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
    const result = await crypto.subtle.deriveBits({
      name: 'PBKDF2', salt: encoder.encode(salt), iterations: 600000, hash: 'SHA-256'
    }, key, 256);
    return btoa(String.fromCharCode(...new Uint8Array(result)));
  }

  async function create(username, pin) {
    if (!username.trim() || username.length > 24 || !/^\d{6}$/.test(pin)) throw new Error('Unvollständige Anmeldung');
    const salt = crypto.randomUUID();
    const hash = await fingerprint(pin, salt);
    if (localStorage.getItem(accountKey) !== null) throw new Error('Konto existiert bereits');
    localStorage.setItem(accountKey, JSON.stringify({username: username.trim(), salt, hash, pinLength: newPinLength, children: []}));
  }

  // Die Pause wird lokal gespeichert. Sie gilt auch nach einem Neuladen.
  function retryState() {
    const state = JSON.parse(localStorage.getItem(retryKey));
    if (!Number.isInteger(state?.failures) || !Number.isFinite(state.until)) {
      return {failures: 0, until: 0};
    }
    return state;
  }

  function waitSeconds() {
    return Math.max(0, Math.ceil((retryState().until - Date.now()) / 1000));
  }

  async function checkPin(username, pin) {
    const account = read();
    if (!account || waitSeconds()) return false;
    const hash = await fingerprint(pin, account.salt);
    if (read()?.salt !== account.salt || waitSeconds()) return false;
    if (hash === account.hash && username === account.username) {
      localStorage.removeItem(retryKey);
      return true;
    }
    const failures = Math.min(10, retryState().failures + 1);
    const seconds = failures < 5 ? 0 : Math.min(900, 30 * 2 ** (failures - 5));
    localStorage.setItem(retryKey, JSON.stringify({failures, until: Date.now() + seconds * 1000}));
    return false;
  }

  async function verify(username, pin) {
    // Bei mehreren offenen Tabs immer nur eine Anmeldung gleichzeitig prüfen.
    if (globalThis.navigator?.locks) {
      return navigator.locks.request('entdeckerland.pin', () => checkPin(username, pin));
    }
    return checkPin(username, pin);
  }

  function today() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  }

  function addChild(name, birthday, avatar) {
    const account = read();
    const date = new Date(birthday);
    if (!name.trim() || name.length > 20 || birthday < '1900-01-01' || !avatars.includes(avatar) || !Number.isFinite(date.getTime()) ||
        birthday > today() || date.toISOString().slice(0,10) !== birthday) {
      throw new Error('Ungültiges Kinderprofil');
    }
    const child = {id: crypto.randomUUID(), name: name.trim(), birthday, avatar};
    account.children.push(child);
    localStorage.setItem(accountKey, JSON.stringify(account));
    return child;
  }

  function selected() {
    const id = localStorage.getItem(selectionKey);
    const child = read()?.children.find(item => item.id === id);
    if (!child && id) localStorage.removeItem(selectionKey);
    return child;
  }

  function select(id) {
    if (!read()?.children.some(child => child.id === id)) throw new Error('Unbekanntes Profil');
    localStorage.setItem(selectionKey, id);
  }

  function updateSelected(id, change) {
    const account = read();
    const child = account?.children.find(item => item.id === id);
    if (!child || localStorage.getItem(selectionKey) !== id) {
      throw new Error('Das aktive Profil hat sich geändert');
    }
    change(child);
    localStorage.setItem(accountKey, JSON.stringify(account));
    return child;
  }

  return {read, create, verify, waitSeconds, newPinLength, addChild, select, selected, today, updateSelected};
})();
