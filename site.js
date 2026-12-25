// مشترك في كل الصفحات: الوضع الفاتح/الداكن + جلسة الحساب + مزامنة النتائج.
(() => {
  const get = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const drop = k => { try { localStorage.removeItem(k); } catch {} };

  // ---- theme
  const btn = document.querySelector('#theme');
  let theme = get('whatif-theme', 'dark');
  const paint = () => { document.documentElement.dataset.theme = theme; if (btn) btn.textContent = theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'; };
  paint();
  if (btn) btn.onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; set('whatif-theme', theme); paint(); };

  // ---- account (Supabase REST)
  const cfg = window.WHATIF_CONFIG || {};
  const base = (cfg.supabaseUrl || '').replace(/\/+$/, '');
  const enabled = Boolean(base && cfg.supabaseKey);
  const SESSION = 'whatif-session';
  const stateKey = id => 'whatif-profile-' + id;

  async function api(path, { method = 'GET', body, token, headers = {} } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { apikey: cfg.supabaseKey, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) { const err = new Error(data?.msg || data?.message || data?.error_description || 'HTTP ' + res.status); err.status = res.status; err.code = data?.error_code || data?.code; throw err; }
    return data;
  }
  function keep(d) {
    const s = { access: d.access_token, refresh: d.refresh_token, expires: Date.now() + (d.expires_in || 3600) * 1000, user: d.user };
    set(SESSION, s); return s;
  }
  async function session() {
    let s = get(SESSION, null);
    if (!enabled || !s) return null;
    if (s.expires - Date.now() > 60000) return s;
    try { return keep(await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh } })); }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) signOutLocal(); return null; }
  }

  async function push(state) {
    const s = await session(); if (!s) return;
    await api('/rest/v1/user_state?on_conflict=user_id', {
      method: 'POST', token: s.access, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: { user_id: s.user.id, state, updated_at: new Date().toISOString() }
    });
  }
  let timer, pending;
  function cloudPush(state) {
    if (!enabled || !get(SESSION, null)) return;
    pending = state; clearTimeout(timer);
    timer = setTimeout(flush, 800);
  }
  function flush() { if (!pending) return; clearTimeout(timer); const s = pending; pending = null; return push(s).catch(() => {}); }
  addEventListener('pagehide', flush);

  // الأحدث بيكسب: لو النسخة السحابية أجدد من المحلية ننزلها.
  async function pull() {
    const s = await session(); if (!s) return false;
    const rows = await api('/rest/v1/user_state?select=state&user_id=eq.' + encodeURIComponent(s.user.id), { token: s.access });
    const local = get(stateKey(s.user.id), null), cloud = rows?.[0]?.state;
    if (cloud && (cloud.updatedAt || 0) > (local?.updatedAt || 0)) { set(stateKey(s.user.id), cloud); return true; }
    return false;
  }

  async function adopt(data) {
    const s = keep(data), id = s.user.id;
    try { localStorage.setItem('whatif-active', id); } catch {}
    await pull().catch(() => {});
    // حساب جديد من غير بيانات: ننقل له تقدم الضيف على الجهاز ده.
    if (!get(stateKey(id), null)) { const guest = get('whatif-egypt-v1', null); if (guest) { set(stateKey(id), { ...guest, updatedAt: Date.now() }); await push(get(stateKey(id), {})).catch(() => {}); } }
    return s;
  }
  function signOutLocal() {
    const s = get(SESSION, null);
    if (s?.user?.id) drop(stateKey(s.user.id)); // مانسيبش نتايج الحساب على جهاز مشترك
    drop(SESSION); drop('whatif-active');
  }

  window.WI = { enabled, api, session, adopt, pull, cloudPush, flush, signOutLocal, get, set };
  if (enabled && get(SESSION, null) && !sessionStorage.getItem('whatif-pulled')) {
    sessionStorage.setItem('whatif-pulled', '1');
    pull().then(changed => { if (changed) location.reload(); }).catch(() => {});
  }
})();
