/* Envoi réel du formulaire (Web3Forms) + compteur de visiteurs (GoatCounter) */
(function () {
  var cfg = window.SITE_CONFIG || {};
  var code = cfg.goatCounterCode;
  var base = code ? 'https://' + code + '.goatcounter.com' : '';
  var canTrack = !!code && location.protocol !== 'file:';
  var goatCounterReady = false;
  var pendingEvents = [];

  function trackEvent(path, title) {
    if (!canTrack) return false;
    var hit = { path: path, title: title, event: true, no_session: true };
    if (goatCounterReady && window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count(hit);
    } else {
      pendingEvents.push(hit);
    }
    return true;
  }

  function getEventCount(path) {
    if (!canTrack) return Promise.resolve(0);
    return fetch(base + '/counter/' + encodeURIComponent(path) + '.json')
      .then(function (r) {
        if (r.status === 404) return { count: 0 };
        if (!r.ok) throw new Error('GoatCounter: ' + r.status);
        return r.json();
      })
      .then(function (j) {
        var count = Number(j.count);
        if (!Number.isFinite(count) || count < 0) throw new Error('Réponse de compteur invalide');
        return count;
      });
  }

  window.SITE_EXTRAS = {
    canSend: function () { return !!cfg.web3formsKey; },
    // data : { nom, prenom, email, tel, sujet, message, botcheck }
    send: function (data) {
      var payload = {
        access_key: cfg.web3formsKey,
        subject: 'Portfolio : ' + (data.sujet || 'Nouveau message'),
        from_name: (data.prenom + ' ' + data.nom).trim(),
        name: (data.prenom + ' ' + data.nom).trim(),
        email: data.email,
        telephone: data.tel || '-',
        sujet: data.sujet,
        message: data.message,
        botcheck: data.botcheck || ''
      };
      return fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.success) throw new Error(j && j.message || 'Erreur');
        return true;
      });
    },
    trackVideoClick: function (id, title) {
      return trackEvent('video-click-' + id, title);
    },
    getVideoClickCount: function (id) {
      return getEventCount('video-click-' + id);
    },
    trackImageClick: function (id, title) {
      return trackEvent('image-click-' + id, title);
    },
    getImageClickCount: function (id) {
      return getEventCount('image-click-' + id);
    }
  };

  // Compteur de visiteurs
  var box = document.getElementById('visitCounter');
  if (!canTrack) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', base + '/count');
  s.onload = function () {
    goatCounterReady = true;
    pendingEvents.forEach(function (hit) { window.goatcounter.count(hit); });
    pendingEvents = [];
  };
  s.onerror = function () {
    console.error('Impossible de charger le suivi GoatCounter.');
    pendingEvents = [];
  };
  document.head.appendChild(s);
  if (!box) return;
  // Petit délai pour que la visite en cours soit comptée avant l'affichage
  setTimeout(function () {
    fetch(base + '/counter/TOTAL.json').then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) {
      var count = Number(j.count);
      if (!Number.isFinite(count)) count = Number(j.count_unique);
      if (!Number.isFinite(count) || count < 0) throw new Error('Réponse de compteur invalide');
      var n = box.querySelector('[data-count]');
      if (!n) throw new Error('Élément du compteur introuvable');
      n.textContent = String(count);
      box.hidden = false;
    }).catch(function (err) {
      console.error('Impossible de récupérer le compteur GoatCounter.', err);
    });
  }, 1200);
})();
