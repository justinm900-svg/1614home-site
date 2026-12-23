/* 1614 Home Co. request forms. Posts to Web3Forms, then sends the visitor to /thanks.html.
   Without JavaScript the form still posts normally and Web3Forms redirects to thanks.html. */
(function () {
  var params = new URLSearchParams(window.location.search);
  function val(form, name) { var el = form.elements[name]; return el && el.value ? el.value.trim() : ''; }

  function stepControls(step) {
    return step.querySelectorAll('input, select, textarea');
  }
  function firstInvalid(step) {
    var nodes = stepControls(step), i, el;
    for (i = 0; i < nodes.length; i++) {
      el = nodes[i];
      if (el.closest('[hidden]')) continue;
      if (!el.checkValidity()) return el;
    }
    return null;
  }
  function initSteps(form) {
    if (!form.hasAttribute('data-steps')) return;
    var steps = form.querySelectorAll('.f-step');
    var next = form.querySelector('.f-next');
    var back = form.querySelector('.f-back');
    var submit = form.querySelector('.f-submit');
    var progress = form.querySelector('.f-progress');
    var status = form.querySelector('.f-status');
    if (steps.length < 2 || !next || !back) return;
    var current = 0;
    form.classList.add('is-stepped');

    function show(i) {
      current = i;
      var s;
      for (s = 0; s < steps.length; s++) steps[s].hidden = s !== i;
      next.hidden = i !== 0;
      back.hidden = i === 0;
      if (submit) submit.hidden = i === 0;
      form.setAttribute('data-step-current', String(i + 1));
      if (progress) {
        progress.hidden = false;
        progress.textContent = (i === 0) ? 'Step 1 of 2' : 'Step 2 of 2';
      }
    }
    function validate(i) {
      var bad = firstInvalid(steps[i]);
      if (bad) {
        form.classList.add('was-validated');
        var d = bad.closest('details');
        if (d) d.open = true;
        if (status) {
          status.className = 'f-status err';
          status.textContent = 'Please fill in the highlighted fields.';
        }
        bad.focus();
        return false;
      }
      form.classList.remove('was-validated');
      if (status) { status.className = 'f-status'; status.textContent = ''; }
      return true;
    }
    form._hcShowInvalid = function (el) {
      var step = el.closest('.f-step');
      if (!step) return;
      var s;
      for (s = 0; s < steps.length; s++) if (steps[s] === step) show(s);
    };
    next.addEventListener('click', function () {
      if (!validate(current)) return;
      show(Math.min(current + 1, steps.length - 1));
      var focusable = steps[current].querySelector('select, input, textarea');
      if (focusable) focusable.focus();
    });
    back.addEventListener('click', function () {
      show(Math.max(current - 1, 0));
      var focusable = steps[current].querySelector('input, select, textarea');
      if (focusable) focusable.focus();
    });
    show(0);
  }


  // Email domain typo hint. Suggests a fix like "Did you mean name@gmail.com?" but never blocks the submit.
  var KNOWN_DOMAINS = ['gmail.com','yahoo.com','hotmail.com','icloud.com','outlook.com','aol.com','live.com','msn.com','me.com','mac.com','comcast.net','att.net','sbcglobal.net','protonmail.com','proton.me','ymail.com','rocketmail.com','verizon.net','columbus.rr.com','wowway.com','twc.com','roadrunner.com','bellsouth.net','charter.net','earthlink.net','cox.net','mail.com','gmx.com'];
  var DOMAIN_TYPOS = {
    'gmail.con':'gmail.com','gmail.co':'gmail.com','gmail.cm':'gmail.com','gmail.om':'gmail.com','gmail.cim':'gmail.com','gmail.vom':'gmail.com','gmail.xom':'gmail.com','gmail.comm':'gmail.com','gmail.cpm':'gmail.com','gmail.ocm':'gmail.com','gmail.col':'gmail.com','gmail.comp':'gmail.com','gmail.comi':'gmail.com','gmail.coml':'gmail.com','gmail.clm':'gmail.com','gmail.come':'gmail.com',
    'gmial.com':'gmail.com','gmai.com':'gmail.com','gamil.com':'gmail.com','gmal.com':'gmail.com','gmaill.com':'gmail.com','gmali.com':'gmail.com','gmil.com':'gmail.com','gnail.com':'gmail.com','gemail.com':'gmail.com','gmsil.com':'gmail.com','gmailcom':'gmail.com','gmaik.com':'gmail.com','hmail.com':'gmail.com',
    'yahoo.con':'yahoo.com','yahoo.co':'yahoo.com','yahoo.cm':'yahoo.com','yahoo.comm':'yahoo.com','yaho.com':'yahoo.com','yahooo.com':'yahoo.com','yhoo.com':'yahoo.com','tahoo.com':'yahoo.com',
    'hotmail.con':'hotmail.com','hotmail.co':'hotmail.com','hotmail.cm':'hotmail.com','hotmial.com':'hotmail.com','hotmal.com':'hotmail.com','hotmai.com':'hotmail.com','hotmali.com':'hotmail.com',
    'icloud.con':'icloud.com','icloud.co':'icloud.com','icloud.cm':'icloud.com','iclould.com':'icloud.com','icoud.com':'icloud.com','iclod.com':'icloud.com',
    'outlook.con':'outlook.com','outlook.co':'outlook.com','outlok.com':'outlook.com','outloo.com':'outlook.com',
    'aol.con':'aol.com','live.con':'live.com','comcast.com':'comcast.net','att.com':'att.net','sbcglobal.com':'sbcglobal.net'
  };
  var BAD_TLDS = { con:'com', cm:'com', om:'com', cim:'com', vom:'com', xom:'com', comm:'com', cpm:'com', ocm:'com', co:'com', clm:'com', come:'com', col:'com', ent:'net', ner:'net', nte:'net' };
  function editDistance(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) { d[0][j] = j; }
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  function suggestDomain(domain) {
    domain = domain.toLowerCase();
    if (KNOWN_DOMAINS.indexOf(domain) > -1) return null;
    if (DOMAIN_TYPOS[domain]) return DOMAIN_TYPOS[domain];
    var parts = domain.split('.'), i, best = null, bestD = 9;
    // A misspelled ending on a known provider, like gmail.con or yahoo.xom
    if (parts.length === 2 && BAD_TLDS[parts[1]]) {
      var fixed = parts[0] + '.' + BAD_TLDS[parts[1]];
      if (KNOWN_DOMAINS.indexOf(fixed) > -1) return fixed;
    }
    for (i = 0; i < KNOWN_DOMAINS.length; i++) {
      var k = KNOWN_DOMAINS[i], dist = editDistance(domain, k);
      var limit = k.length >= 9 ? 2 : 1;
      if (dist > 0 && dist <= limit && dist < bestD && domain.charAt(0) === k.charAt(0)) { best = k; bestD = dist; }
    }
    return best;
  }
  function suggestEmail(value) {
    var v = (value || '').trim();
    var at = v.lastIndexOf('@');
    if (at < 1 || at === v.length - 1) return null;
    var dom = suggestDomain(v.slice(at + 1));
    return dom ? v.slice(0, at) + '@' + dom : null;
  }
  function initEmailHint(form) {
    var inputs = form.querySelectorAll('input[type="email"]'), n;
    for (n = 0; n < inputs.length; n++) (function (input) {
      var hint = document.createElement('p');
      hint.className = 'f-help f-email-hint';
      hint.hidden = true;
      hint.setAttribute('aria-live', 'polite');
      var field = input.closest('.f-field') || input.parentNode;
      field.appendChild(hint);
      var current = null;
      function refresh() {
        var s = suggestEmail(input.value);
        if (!s || s === current && !hint.hidden) { if (!s) { hint.hidden = true; current = null; } return; }
        current = s;
        hint.textContent = 'Did you mean ';
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'f-email-fix';
        b.textContent = s;
        b.addEventListener('click', function () {
          input.value = s;
          hint.hidden = true;
          current = null;
          input.focus();
          input.dispatchEvent(new Event('change', { bubbles: true }));
        });
        hint.appendChild(b);
        hint.appendChild(document.createTextNode('?'));
        hint.hidden = false;
      }
      input.addEventListener('blur', refresh);
      input.addEventListener('input', function () { if (!hint.hidden) refresh(); });
      form.addEventListener('submit', refresh);
      var next = form.querySelector('.f-next');
      if (next) next.addEventListener('click', refresh);
    })(inputs[n]);
  }
  document.querySelectorAll('form.hc-form[data-w3]').forEach(function (form) {
    initSteps(form);
    initEmailHint(form);
    // Source tag (?src=mailer, ?utm_source=...) so Justin knows where the lead came from.
    var src = form.elements['Source'];
    if (src) {
      var dflt = form.getAttribute('data-src-default') || 'web';
      var s = params.get('src') || params.get('utm_source');
      var kind = form.getAttribute('data-kind');
      var seasonal = kind === 'freeze' || kind === 'winter';
      src.value = s ? (seasonal && !params.get('src') ? s + '_' + kind : s) : dflt;
    }
    // Show "where did you hear" detail only when relevant
    var heardOther = form.querySelector('[data-show-when]');
    if (heardOther) {
      var key = heardOther.getAttribute('data-show-when').split('=');
      var sync = function () {
        var c = form.querySelector('input[name="' + key[0] + '"]:checked');
        heardOther.hidden = !(c && key[1].split('|').indexOf(c.value) > -1);
      };
      form.addEventListener('change', sync); sync();
    }

    var status = form.querySelector('.f-status');
    var btn = form.querySelector('.f-submit');

    form.addEventListener('submit', function (e) {
      if (form.classList.contains('is-stepped') && form.getAttribute('data-step-current') !== '2') {
        e.preventDefault();
        var nxt = form.querySelector('.f-next');
        if (nxt) nxt.click();
        return;
      }
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        var bad = form.querySelector(':invalid');
        if (bad) {
          if (form._hcShowInvalid) form._hcShowInvalid(bad);
          var d = bad.closest('details');
          if (d) d.open = true;
          bad.focus();
        }
        status.className = 'f-status err';
        status.textContent = 'Please fill in the highlighted fields.';
        return;
      }
      if (form.elements['botcheck'] && form.elements['botcheck'].checked) return;
      // "At least one of" fields (for example phone or email)
      var oneOf = form.getAttribute('data-one-of');
      if (oneOf) {
        var names = oneOf.split(','), any = names.some(function (n) { return val(form, n) !== ''; });
        if (!any) {
          status.className = 'f-status err';
          status.textContent = 'Please add a phone number or an email so I can reach you.';
          form.elements[names[0]].focus();
          return;
        }
      }

      // Build payload; join multi-select checkbox groups into one line.
      var data = {}, fd = new FormData(form);
      fd.forEach(function (v, k) {
        v = typeof v === 'string' ? v.trim() : v;
        if (v === '') return;
        data[k] = data[k] ? data[k] + ', ' + v : v;
      });
      var name = (val(form, 'First name') + ' ' + val(form, 'Last name')).trim();
      data.name = name;
      var city = val(form, 'City');
      data.subject = (form.getAttribute('data-subject') || 'Website request') + ': ' + name + (city ? ' (' + city + ')' : '');
      if (form.querySelector('[name="Text message consent"]') && !data['Text message consent']) data['Text message consent'] = 'No';
      if (form.getAttribute('data-kind') === 'winter') data.type = 'winter';
      delete data.botcheck; delete data.redirect;

      // Copy to the Make lead automation (instant reply, Airtable, alert). Fire and forget; never blocks the submit, never sends the access key.
      try {
        var hook = Object.assign({}, data); delete hook.access_key;
        fetch('https://hook.us2.make.com/f8c6mtuv15a5jg1898zknc9ij1oszdlg', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hook), keepalive: true }).catch(function () {});
      } catch (x) {}

      btn.disabled = true; var label = btn.textContent; btn.textContent = 'Sending…';
      status.className = 'f-status'; status.textContent = '';

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok && res.j.success) {
            if (window.gtag) gtag('event', 'generate_lead', { form: form.getAttribute('data-kind') });
            var reveal = form.getAttribute('data-reveal');
            if (reveal) {
              try { localStorage.setItem('1614_' + form.getAttribute('data-kind'), '1'); } catch (x) {}
              if (window.fbq) fbq('track', 'Lead');
              document.dispatchEvent(new CustomEvent('hc:unlocked', { detail: reveal }));
              return;
            }
            var doneKind = form.getAttribute('data-kind');
            var leadName = (doneKind === 'freeze' || doneKind === 'winter') ? doneKind : 'quote';
            window.location.href = '/thanks.html?type=' + leadName;
          } else { throw new Error(res.j && res.j.message || 'error'); }
        })
        .catch(function () {
          btn.disabled = false; btn.textContent = label;
          status.className = 'f-status err';
          status.innerHTML = 'Sorry, that didn\u2019t go through. Please try again, or call or text <a href="tel:+16145859814">(614) 585-9814</a>.';
        });
    });
  });
})();
