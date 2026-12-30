const PRE = 'patinhas.';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(PRE+k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(PRE+k, JSON.stringify(v)); } catch {} };

export { load, store };
