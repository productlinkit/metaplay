// Clone-only: the real Laravel backend is not part of this static clone, so register/login
// are simulated in the browser. A valid phone number goes to the OTP screen (/otp); the right code
// marks this browser as subscribed (localStorage "mp_subscribed" = "1"), which unlocks the non-free HTML5 games.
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

  // Error text under a field (WCAG 3.3.1 / 3.3.3): linked with aria-describedby, read out politely.
  function errorFor(input, id, after) {
    const err = document.createElement('p');
    err.className = 'auth-error'; err.id = id; err.setAttribute('aria-live', 'polite');
    after.insertAdjacentElement('afterend', err);
    const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    input.setAttribute('aria-describedby', [id, ...ids].join(' '));
    return msg => {
      err.textContent = '';
      if (msg) {
        // Icon is decoration only: the message text says what is wrong
        const ic = document.createElement('span');
        ic.className = 'err-ic'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = '!';
        const t = document.createElement('span'); t.textContent = msg;
        err.append(ic, t);
      }
      msg ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
      after.classList.toggle('bad', !!msg);
    };
  }

  const input = form.querySelector('[name=phone_no]');
  const setPhoneErr = errorFor(input, 'phoneError', input.closest('.auth-field'));
  input.addEventListener('input', () => { if (input.getAttribute('aria-invalid')) setPhoneErr(''); });

  // 3.3.7 redundant entry: the number used to subscribe is filled in on Log in
  const known = localStorage.getItem('mp_phone');
  if (!isRegister && known && !input.value) {
    input.value = known;
    const hint = document.createElement('p');
    hint.className = 'auth-hint'; hint.id = 'phoneHint';
    hint.textContent = 'We filled in the number you subscribed with.';
    input.closest('.auth-field').insertAdjacentElement('beforebegin', hint);
    input.setAttribute('aria-describedby', input.getAttribute('aria-describedby') + ' phoneHint');
  }

  // Terms checkbox on Subscribe
  const agree = form.querySelector('[name=agree]');
  const setAgreeErr = agree ? errorFor(agree, 'agreeError', agree.closest('.auth-check')) : () => {};
  if (agree) agree.addEventListener('change', () => { if (agree.checked) setAgreeErr(''); });

  // Indonesian mobile numbers: 08 + 8 to 11 more digits (10 to 13 in total). Spaces and dashes are fine.
  const PHONE_RE = /^08\d{8,11}$/;
  const PHONE_MSG = 'Number must start with 08 and have 10 to 13 digits, for example 0812 3456 7890.';
  // Check the number as soon as the user leaves the field (an empty field is only flagged on submit).
  // Not when the user is tapping the submit button: the error would push the button down and the tap would miss it.
  let tappingSubmit = false;
  form.querySelectorAll('[type=submit]').forEach(btn => btn.addEventListener('pointerdown', () => { tappingSubmit = true; setTimeout(() => { tappingSubmit = false; }, 600); }));
  input.addEventListener('blur', () => {
    if (tappingSubmit) return;
    const d = (input.value || '').replace(/[\s-]/g, '');
    if (d && !PHONE_RE.test(d)) setPhoneErr(PHONE_MSG);
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const digits = (input.value || '').replace(/[\s-]/g, '');
    let firstBad = null;
    if (!digits) { setPhoneErr('Enter your phone number.'); firstBad = input; }
    else if (!PHONE_RE.test(digits)) { setPhoneErr(PHONE_MSG); firstBad = input; }
    else setPhoneErr('');
    if (agree && !agree.checked) { setAgreeErr('Agree to the terms and conditions to subscribe.'); firstBad = firstBad || agree; }
    if (firstBad) { firstBad.focus(); return; }
    const pk = form.querySelector('[name=package]:checked');
    sessionStorage.setItem('mp_pending', JSON.stringify({ phone: digits, pack: pk && pk.value, mode: isRegister ? 'register' : 'login', next: safeNext }));
    location.href = '/otp';
  });
})();
