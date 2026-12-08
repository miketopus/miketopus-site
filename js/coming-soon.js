(function () {

  // ── Typewriter ─────────────────────────────────────────────────
  function typewriter(el, text, charDelay, onDone) {
    el.textContent = '';
    el.classList.add('is-typing');
    var i = 0;
    function tick() {
      i++;
      el.textContent = text.slice(0, i);
      if (i < text.length) {
        setTimeout(tick, charDelay);
      } else {
        el.classList.remove('is-typing');
        el.classList.add('is-typed');
        if (onDone) onDone();
      }
    }
    setTimeout(tick, charDelay);
  }

  // ── Reveal sequence ────────────────────────────────────────────
  function revealSequence() {
    var commit  = document.querySelector('.cs-commit');
    var sub     = document.querySelector('.cs-sub');
    var content = document.querySelector('.cs-content');

    if (commit) typewriter(commit, commit.textContent.trim(), 38);

    setTimeout(function () { if (sub) sub.classList.add('is-visible'); }, 2000);
    setTimeout(function () { if (content) content.classList.add('is-visible'); }, 2300);
    // Once the form has finished fading in (2.3s + 0.6s), the header lines leave together
    setTimeout(function () {
      if (commit) commit.classList.add('is-gone');
      if (sub) sub.classList.add('is-gone');
    }, 3200);
  }

  // ── Subscribe form ─────────────────────────────────────────────
  // No email provider wired yet: validate, then go to the thank-you page.
  function initForm() {
    var form  = document.querySelector('.cs-field');
    if (!form) return;
    var input = form.querySelector('.cs-input');

    // Coming back with the browser's Back button restores the page from
    // cache: clear the sending state so the form is usable again.
    window.addEventListener('pageshow', function () {
      form.classList.remove('is-loading');
      input.readOnly = false;
      form.querySelector('.cs-send').removeAttribute('aria-label');
    });

    input.addEventListener('input', function () {
      form.classList.remove('is-invalid');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.checkValidity() || !input.value.trim()) {
        form.classList.add('is-invalid');
        input.focus();
        return;
      }
      if (form.classList.contains('is-loading')) return;
      // Fake "sending" beat so it feels like it went somewhere.
      form.classList.add('is-loading');
      input.readOnly = true;
      form.querySelector('.cs-send').setAttribute('aria-label', 'Sending…');
      setTimeout(function () {
        window.location.href = form.getAttribute('action');
      }, 1400);
    });
  }

  // ── Init ───────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    revealSequence();
    initForm();
  });

}());
