// Clone-only: the real Laravel backend is not part of this static clone, so register/login
// are simulated in the browser. A successful submit marks this browser as subscribed
// (localStorage "mp_subscribed" = "1"), which unlocks the non-free HTML5 games.
(function () {
  const form = document.querySelector('form.form');
  if (!form) return;
  const isRegister = form.getAttribute('action').includes('register');
  const next = new URLSearchParams(location.search).get('next');
  const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/home';

  const box = document.createElement('div');
  form.parentNode.insertBefore(box, form);
  function status() {
    if (localStorage.getItem('mp_subscribed') === '1') {
      box.innerHTML = `<div class="demo-status"><span>Logged in as <b>${(localStorage.getItem('mp_phone') || 'demo user').replace(/</g, '')}</b>. All games are unlocked.</span>
        <button type="button" id="demoLogout">Log out</button></div>`;
      box.querySelector('#demoLogout').onclick = () => {
        window.MP_ACC ? MP_ACC.logout() : localStorage.removeItem('mp_subscribed'); status();
      };
    } else box.innerHTML = '';
  }
  status();

  const note = document.createElement('p');
  note.className = 'demo-note';
  note.textContent = 'Demo clone: sign-up is simulated in this browser only. No data is sent anywhere.';
  form.appendChild(note);

  // Inline error under the phone field (WCAG 3.3.1), announced by screen readers
  const input = form.querySelector('[name=phone_no]');
  const err = document.createElement('p');
  err.className = 'auth-error'; err.id = 'phoneError'; err.setAttribute('role', 'alert');
  input.closest('.auth-field').insertAdjacentElement('afterend', err);
  const setErr = msg => {
    err.textContent = msg || '';
    msg ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
    msg ? input.setAttribute('aria-describedby', 'phoneError') : input.removeAttribute('aria-describedby');
    input.closest('.auth-field').classList.toggle('bad', !!msg);
  };
  input.addEventListener('input', () => { if (err.textContent) setErr(''); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const phone = (input.value || '').trim();
    if (phone.replace(/\D/g, '').length < 8) {
      setErr(phone ? 'Enter at least 8 digits, for example 0812 3456 7890.' : 'Enter your phone number.');
      input.focus(); return;
    }
    setErr('');
    const pk = form.querySelector('[name=package]:checked');
    if (window.MP_ACC) MP_ACC.signIn(phone, pk && pk.value);
    else { localStorage.setItem('mp_subscribed', '1'); localStorage.setItem('mp_phone', phone); }
    location.href = safeNext;
  });
})();
