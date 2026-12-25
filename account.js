(() => {
  const box = document.querySelector('#profiles'), hist = document.querySelector('#history');
  const { enabled, api, session, adopt, flush, signOutLocal, get, set } = window.WI;
  const el = (tag, text, attrs = {}) => { const e = document.createElement(tag); if (text) e.textContent = text; Object.assign(e, attrs); return e; };
  const button = (t, fn, cls) => { const b = el('button', t, { type: 'button' }); if (cls) b.className = cls; b.onclick = fn; return b; };
  const here = () => location.origin + location.pathname;

  function field(form, label, attrs) {
    const l = el('label', ''), i = el('input', '', attrs);
    l.append(el('span', label), i); form.append(l); return i;
  }
  function message(form) { const p = el('p', '', { className: 'form-msg' }); p.setAttribute('role', 'status'); form.append(p); return p; }
  function explain(e) {
    const m = (e.code || '') + ' ' + e.message;
    if (/invalid.credentials|Invalid login/i.test(m)) return 'الإيميل أو كلمة السر غلط.';
    if (/not.confirmed/i.test(m)) return 'لازم تأكد الإيميل الأول من الرسالة اللي وصلتك.';
    if (/already.(registered|exists)/i.test(m)) return 'الإيميل ده متسجل بالفعل.';
    if (/weak.password|Password should/i.test(m)) return 'كلمة السر ضعيفة. استخدم ٨ حروف على الأقل.';
    if (e.status === 429) return 'محاولات كتير. استنى شوية وجرب تاني.';
    return 'حصلت مشكلة. تأكد من النت وجرب تاني.';
  }
  function onSubmit(form, out, fn) {
    form.onsubmit = async ev => {
      ev.preventDefault(); const b = form.querySelector('button[type=submit]'); b.disabled = true; out.textContent = 'لحظة…';
      try { await fn(out); } catch (e) { out.textContent = explain(e); } finally { b.disabled = false; }
    };
  }

  function signupForm() {
    const f = el('form', '', { className: 'auth' }); f.id = 'signup'; f.append(el('h2', 'تسجيل حساب جديد'));
    const name = field(f, 'الاسم', { name: 'name', required: true, minLength: 2, maxLength: 40, autocomplete: 'nickname' });
    const mail = field(f, 'الإيميل', { name: 'email', type: 'email', required: true, autocomplete: 'email', dir: 'ltr' });
    const pass = field(f, 'كلمة السر (٨ على الأقل)', { name: 'password', type: 'password', required: true, minLength: 8, autocomplete: 'new-password', dir: 'ltr' });
    const pass2 = field(f, 'تأكيد كلمة السر', { name: 'password2', type: 'password', required: true, minLength: 8, autocomplete: 'new-password', dir: 'ltr' });
    const l = el('label', '', { className: 'agree' }), c = el('input', '', { type: 'checkbox', required: true, name: 'agree' }), t = el('span');
    t.innerHTML = 'سني ١٣ سنة أو أكتر، وموافق على <a href="privacy.html">سياسة الخصوصية</a> و<a href="terms.html">الشروط</a>.';
    l.append(c, t); f.append(l, el('button', 'إنشاء الحساب', { type: 'submit', className: 'primary' }));
    const out = message(f);
    onSubmit(f, out, async () => {
      if (pass.value !== pass2.value) { out.textContent = 'كلمتين السر مش زي بعض.'; return; }
      const d = await api('/auth/v1/signup?redirect_to=' + encodeURIComponent(here()), { method: 'POST', body: { email: mail.value.trim(), password: pass.value, data: { display_name: name.value.trim() } } });
      if (d.access_token) { await adopt(d); location.reload(); }
      else { f.reset(); out.textContent = 'تمام! افتح الإيميل واضغط على رابط التأكيد. لو الإيميل متسجل قبل كده جرب تسجل الدخول.'; }
    });
    return f;
  }
  function loginForm() {
    const f = el('form', '', { className: 'auth' }); f.id = 'login'; f.append(el('h2', 'تسجيل الدخول'));
    const mail = field(f, 'الإيميل', { name: 'email', type: 'email', required: true, autocomplete: 'email', dir: 'ltr' });
    const pass = field(f, 'كلمة السر', { name: 'password', type: 'password', required: true, autocomplete: 'current-password', dir: 'ltr' });
    f.append(el('button', 'دخول', { type: 'submit', className: 'primary' }));
    const out = el('p', '', { className: 'form-msg' }); out.setAttribute('role', 'status');
    f.append(button('نسيت كلمة السر؟', async () => {
      if (!mail.value || !mail.checkValidity()) { out.textContent = 'اكتب إيميلك في الخانة الأول.'; return; }
      try { await api('/auth/v1/recover?redirect_to=' + encodeURIComponent(here()), { method: 'POST', body: { email: mail.value.trim() } }); out.textContent = 'لو الإيميل متسجل هيوصلك رابط تغيير كلمة السر.'; }
      catch (e) { out.textContent = explain(e); }
    }, 'link'), out);
    onSubmit(f, out, async () => { await adopt(await api('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: mail.value.trim(), password: pass.value } })); location.reload(); });
    return f;
  }
  function newPasswordForm() {
    const f = el('form', '', { className: 'auth' }); f.append(el('h2', 'اختار كلمة سر جديدة'));
    const pass = field(f, 'كلمة السر الجديدة', { type: 'password', required: true, minLength: 8, autocomplete: 'new-password', dir: 'ltr' });
    f.append(el('button', 'حفظ', { type: 'submit', className: 'primary' }));
    onSubmit(f, message(f), async out => { const s = await session(); await api('/auth/v1/user', { method: 'PUT', token: s.access, body: { password: pass.value } }); out.textContent = 'اتغيرت كلمة السر.'; });
    return f;
  }

  // روابط التأكيد واستعادة كلمة السر بترجع بالتوكن في الـ hash
  async function fromLink() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.get('access_token') && !h.get('error')) return {};
    history.replaceState(null, '', location.pathname);
    if (h.get('error')) return { note: 'الرابط منتهي أو غير صالح. اطلب رابط جديد.' };
    const access_token = h.get('access_token');
    const user = await api('/auth/v1/user', { token: access_token });
    await adopt({ access_token, refresh_token: h.get('refresh_token'), expires_in: Number(h.get('expires_in')), user });
    return { recovery: h.get('type') === 'recovery' };
  }

  async function cloudAccount() {
    let link = {};
    try { link = await fromLink(); } catch { link = { note: 'تعذر فتح الرابط. جرب تاني.' }; }
    const s = await session();
    box.replaceChildren();
    if (link.note) box.append(el('p', link.note, { className: 'form-msg' }));
    if (!s) { const g = el('div', '', { className: 'auth-grid' }); g.append(signupForm(), loginForm()); box.append(g); return; }
    box.append(el('p', 'أهلًا ' + (s.user.user_metadata?.display_name || s.user.email) + ' · ' + s.user.email));
    if (link.recovery) box.append(newPasswordForm());
    box.append(button('تسجيل الخروج', async () => {
      await flush(); try { await api('/auth/v1/logout', { method: 'POST', token: s.access }); } catch {}
      signOutLocal(); location.reload();
    }), button('حذف الحساب نهائيًا', async () => {
      if (!confirm('هيتمسح الحساب وكل نتايجك. متأكد؟')) return;
      try { await api('/rest/v1/rpc/delete_my_account', { method: 'POST', token: s.access, body: {} }); signOutLocal(); location.reload(); }
      catch (e) { alert(explain(e)); }
    }, 'danger'));
  }

  // من غير Supabase: ملفات محلية على نفس المتصفح (بدون كلمات سر)
  function localAccount() {
    let profiles = get('whatif-profiles', []), active = localStorage.getItem('whatif-active') || '';
    const switchTo = id => { if (id) localStorage.setItem('whatif-active', id); else localStorage.removeItem('whatif-active'); location.reload(); };
    box.replaceChildren(el('p', 'التسجيل بالإيميل لسه مش مفعّل. تقدر تعمل ملف محلي على الجهاز ده من غير كلمة سر.'),
      el('p', 'الملف الحالي: ' + (profiles.find(p => p.id === active)?.name || 'ضيف')));
    const form = el('form'), input = el('input', '', { placeholder: 'اسم الملف', required: true, maxLength: 40 });
    input.setAttribute('aria-label', 'اسم الملف');
    form.append(input, el('button', 'إنشاء ملف محلي', { type: 'submit' }));
    form.onsubmit = e => {
      e.preventDefault(); const name = input.value.trim(); if (!name) return;
      if (profiles.some(p => p.name === name)) { alert('الاسم موجود بالفعل'); return; }
      const id = 'local-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); // يشتغل كمان من غير HTTPS
      profiles.push({ id, name }); set('whatif-profiles', profiles); switchTo(id);
    };
    box.append(form);
    profiles.forEach(p => { if (p.id !== active) box.append(button('الدخول: ' + p.name, () => switchTo(p.id))); });
    if (active) box.append(button('الرجوع للضيف', () => switchTo('')), button('مسح الملف الحالي', () => {
      if (!confirm('هيتمسح الملف ونتايجه. متأكد؟')) return;
      set('whatif-profiles', profiles.filter(p => p.id !== active)); localStorage.removeItem('whatif-profile-' + active); switchTo('');
    }, 'danger'));
  }

  function renderHistory() {
    const active = localStorage.getItem('whatif-active') || '';
    const entries = get(active ? 'whatif-profile-' + active : 'whatif-egypt-v1', {}).history || [];
    hist.replaceChildren();
    if (!entries.length) hist.append(el('p', 'مفيش إجابات مسجلة لسه.'));
    entries.forEach(r => {
      const a = el('article', '', { className: 'result' });
      a.append(el('h3', r.title), el('p', new Date(r.date).toLocaleString('ar-EG')), el('p', 'القرار: ' + r.choice), el('p', 'النتيجة: ' + r.outcome));
      (r.followups || []).forEach(f => a.append(el('p', f.question + ' — ' + f.answer), el('p', f.outcome)));
      hist.append(a);
    });
  }

  if (enabled) cloudAccount().then(renderHistory); else { localAccount(); renderHistory(); }
})();
