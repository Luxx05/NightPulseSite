document.documentElement.classList.add('c360');   // voiture 360° : photos cachées d'avance (car360.js les remontre en secours)
(function () {
  // Langue (11/12/2026) : quand on arrive sur le site depuis ailleurs, un appareil qui n'est pas en français ouvre la page
  // anglaise ; le choix fait avec le bouton FR | EN de l'en-tête est retenu (nav.js) et passe avant. D'une page du site à
  // l'autre, jamais de saut : on reste dans la langue qu'on lit. Les robots des moteurs de recherche ne sont pas déplacés.
  var d = document.documentElement, en = d.getAttribute('data-en-url'), s = null;
  if (!en) return;
  try { s = localStorage.getItem('langue'); } catch (e) {}
  if (s === 'fr') return;
  if (s !== 'en') {
    var ref = document.referrer || '', l = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    if (ref.indexOf(location.origin + '/') === 0) return;
    if (!l || /^fr(-|_|$)/i.test(l) || /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent || '')) return;
  }
  var h = { '#conditions': '#terms', '#confidentialite': '#privacy', '#mentions-legales': '#legal-notice' }[location.hash];
  location.replace(en + location.search + (h || location.hash));
})();
(function () {
  // Toujours en mode sombre, quel que soit le réglage de l'appareil (sa demande, 03/11/2026). Le mode clair reste
  // dans le style (LIGHT_RULES) mais ne s'affiche plus : remettre data-mode selon l'appareil pour le retrouver.
  document.documentElement.setAttribute('data-mode', 'dark');
})();
(function () {
  // [mois, premier jour, dernier jour] ; le Nouvel An est à cheval sur deux années
  var T = { 'octobre-rose': [[10, 1, 19]], halloween: [[10, 20, 31]], noel: [[12, 1, 25]],
            'nouvel-an': [[12, 26, 31], [1, 1, 6]], paques: [[4, 1, 30]], 'saint-valentin': [[2, 7, 14]],
            'sunset-city': [[11, 19, 30]] }, t = null, q = null, kept = null;
  try { q = new URLSearchParams(location.search).get('theme'); } catch (e) {}
  try { if (q) sessionStorage.setItem('theme', q); kept = sessionStorage.getItem('theme'); } catch (e) { kept = q; }
  var ask = q || kept;
  if (ask === 'aucun') return;
  if (ask && Object.prototype.hasOwnProperty.call(T, ask)) t = ask;
  else {
    var d = new Date(), m = d.getMonth() + 1, j = d.getDate();
    for (var k in T) if (Object.prototype.hasOwnProperty.call(T, k))
      for (var i = 0; i < T[k].length; i++) if (T[k][i][0] === m && j >= T[k][i][1] && j <= T[k][i][2]) t = k;
  }
  if (t) document.documentElement.setAttribute('data-theme', t);
  if (t === 'noel') {
    var n = new Date();
    if (n.getMonth() === 11 && n.getDate() <= 23) {
      document.documentElement.style.setProperty('--avent', (n.getDate() / 24 * 100).toFixed(3) + '%');
      document.documentElement.style.setProperty('--noel-salut', document.documentElement.lang === 'en'
        ? '"CHRISTMAS IN ' + (25 - n.getDate()) + ' DAYS"' : '"NOËL DANS ' + (25 - n.getDate()) + ' JOURS"');   // page anglaise : en anglais
    }
  }
})();
