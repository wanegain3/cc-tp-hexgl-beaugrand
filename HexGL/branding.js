// Branding de l'écran d'accueil (étape 1 du menu).
// Point de configuration unique : textes, logo et couleurs de l'écran d'accueil.
// Chargé avant launch.js ; ne modifie ni le gameplay ni les autres écrans.
(function () {
  var BRANDING = {
    name: 'ACME',
    welcome: 'Bienvenue au ACME Racing Challenge',
    startLabel: 'Démarrer la course',
    logo: { src: 'css/acme-logo.png', alt: 'ACME Racing Challenge' },
    colors: {
      bg: '#08090D',
      bgEnd: '#2A1470',
      accent: '#7628FF',
      accentDigital: '#315BFF',
      cyan: '#00C4E8',
      text: '#FFFFFF',
      surface: '#E6E8EE'
    }
  };

  function applyBranding(doc, cfg) {
    var root = doc.documentElement;
    var start = doc.getElementById('start');
    var welcome = doc.getElementById('brand-welcome');
    var logo = doc.getElementById('brand-logo');
    var name;

    for (name in cfg.colors) {
      if (cfg.colors.hasOwnProperty(name)) {
        root.style.setProperty('--brand-' + name, cfg.colors[name]);
      }
    }
    if (start) {
      start.textContent = cfg.startLabel;
    }
    if (welcome) {
      welcome.textContent = cfg.welcome;
    }
    if (logo) {
      logo.src = cfg.logo.src;
      logo.alt = cfg.logo.alt;
    }
  }

  try {
    applyBranding(document, BRANDING);
  } catch (e) {
    // En cas d'échec, l'écran d'accueil garde ses textes HTML d'origine.
    if (window.console) {
      console.error('branding: ' + e);
    }
  }
}());
