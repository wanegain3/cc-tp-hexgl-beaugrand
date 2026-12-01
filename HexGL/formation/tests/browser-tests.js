/* Tests du code existant HexGL, sans Node.js. QUnit est chargé localement. */
(function () {
  "use strict";
  if (typeof QUnit === "undefined") {
    document.documentElement.dataset.testStatus = "fail";
    document.documentElement.dataset.testCount = "0";
    document.documentElement.dataset.testFailures = "1";
    document.body.insertAdjacentHTML("afterbegin", "<p style='color:red'>QUnit introuvable : vérifiez le fichier vendor/qunit-2.26.0.js</p>");
    return;
  }

  // Compatible avec le script Chrome headless existant : état mesurable dans le DOM.
  QUnit.done(function (result) {
    const count = result.total;
    const failed = result.failed;
    const root = document.documentElement;
    root.setAttribute("data-test-count", String(count));
    root.setAttribute("data-test-failures", String(failed));
    root.setAttribute("data-test-status", failed === 0 && count >= 4 ? "pass" : "fail");
    let summary = document.getElementById("summary");
    if (!summary) {
      summary = document.createElement("p");
      summary.id = "summary";
      document.body.appendChild(summary);
    }
    summary.textContent = count + " test(s) : " + (count - failed) + " réussi(s), " + failed + " échec(s).";
  });

  const U = window.bkcore && window.bkcore.Utils;
  QUnit.module("HexGL — bkcore.Utils", function () {
    QUnit.test("updateClass ajoute une classe", function (assert) {
      assert.ok(U, "Utils.js chargé");
      const e = document.createElement("div");
      e.id = "test-hexgl-add";
      document.getElementById("qunit-fixture").appendChild(e);
      U.updateClass(e.id, "active", true);
      assert.true(e.classList.contains("active"));
    });
    QUnit.test("updateClass supprime une classe", function (assert) {
      assert.ok(U, "Utils.js chargé");
      const e = document.createElement("div");
      e.id = "test-hexgl-remove";
      e.className = "active";
      document.getElementById("qunit-fixture").appendChild(e);
      U.updateClass(e.id, "active", false);
      assert.false(e.classList.contains("active"));
    });
    QUnit.test("getOffsetTop additionne les décalages parent/enfant", function (assert) {
      const parent = {
        offsetTop: 37,
        offsetParent: null
      };
      const enfant = {
        offsetTop: 13,
        offsetParent: parent
      };
      assert.strictEqual(U.getOffsetTop(enfant), 50);
    });
    QUnit.test("getURLParameter lit les paramètres d'URL", function (assert) {
      assert.ok(U, "Utils.js chargé");
      U.URLParameters = null;
      const url = new URL(window.location.href);
      url.searchParams.set("hexgl_poc", "ok");
      // Le lanceur fournit hexgl_poc=ok ; en ouverture directe, on teste l'absence ou la présence.
      const expected = window.location.search.includes("hexgl_poc=ok") ? "ok" : null;
      assert.strictEqual(U.getURLParameter("hexgl_poc"), expected);
    });
    QUnit.test("getURLParameter renvoie undefined pour un paramètre absent", function (assert) {
      // Non-régression : launch.js teste `!= null` sur la valeur lue.
      assert.strictEqual(U.getURLParameter("hexgl_parametre_absent"), undefined);
    });
    QUnit.test("getOffsetTop sans parent renvoie le décalage propre", function (assert) {
      assert.strictEqual(U.getOffsetTop({ offsetTop: 21, offsetParent: null }), 21);
    });
    QUnit.test("isTouchDevice renvoie un booléen", function (assert) {
      // Utilisé par launch.js pour choisir le contrôle par défaut (0 clavier, 1 tactile).
      assert.strictEqual(typeof U.isTouchDevice(), "boolean");
    });
  });

  // Timer : formatage du chrono (utilisé par HUD et par l'écran de fin).
  const T = window.bkcore && window.bkcore.Timer;
  QUnit.module("HexGL — bkcore.Timer", function () {
    QUnit.test("msToTime décompose une durée en h, m, s, ms", function (assert) {
      assert.ok(T, "Timer.js chargé");
      const t = T.msToTime(3723456);
      assert.deepEqual([t.h, t.m, t.s, t.ms], [1, 2, 3, 456]);
    });
    QUnit.test("msToTime(0) renvoie uniquement des zéros", function (assert) {
      assert.ok(T, "Timer.js chargé");
      const t = T.msToTime(0);
      assert.deepEqual([t.h, t.m, t.s, t.ms], [0, 0, 0, 0]);
    });
    QUnit.test("msToTimeString complète les champs par des zéros", function (assert) {
      assert.ok(T, "Timer.js chargé");
      const a = T.msToTimeString(59999);
      assert.deepEqual([a.h, a.m, a.s, a.ms], ["00", "00", "59", "0999"]);
      const b = T.msToTimeString(3600005);
      assert.deepEqual([b.h, b.m, b.s, b.ms], ["01", "00", "00", "0005"]);
    });
    QUnit.test("zfill ne tronque jamais une valeur trop longue", function (assert) {
      assert.strictEqual(T.zfill(7, 3), "007");
      assert.strictEqual(T.zfill(12345, 2), "12345");
    });
    QUnit.test("un timer neuf est inactif et sans temps écoulé", function (assert) {
      const t = new T();
      assert.false(t.active);
      assert.strictEqual(t.time.elapsed, 0);
    });
    QUnit.test("pause(true) arrête et pause(false) relance le timer", function (assert) {
      const t = new T();
      t.active = true;
      t.pause(true);
      assert.false(t.active);
      t.pause(false);
      assert.true(t.active);
    });
    QUnit.test("update ne modifie rien tant que le timer est inactif", function (assert) {
      const t = new T();
      t.update();
      assert.strictEqual(t.time.elapsed, 0);
    });
    QUnit.test("getElapsedTime formate le temps écoulé courant", function (assert) {
      const t = new T();
      t.time.elapsed = 61500;
      const e = t.getElapsedTime();
      assert.deepEqual([e.m, e.s, e.ms], [1, 1, 500]);
    });
  });

  // ImageData : lecture des pixels. Objet fabriqué à la main, sans chargement d'image ni WebGL.
  const I = window.bkcore && window.bkcore.ImageData;
  function fauxImage(width, height, octets) {
    const img = Object.create(I.prototype);
    img.pixels = { width: width, height: height, data: new Uint8ClampedArray(octets) };
    return img;
  }
  QUnit.module("HexGL — bkcore.ImageData", function () {
    QUnit.test("getPixel lit les canaux RGBA du pixel demandé", function (assert) {
      assert.ok(I, "ImageData.js chargé");
      const img = fauxImage(2, 1, [1, 2, 3, 4, 10, 20, 30, 40]);
      const p = img.getPixel(1, 0);
      assert.deepEqual([p.r, p.g, p.b, p.a], [10, 20, 30, 40]);
    });
    QUnit.test("getPixel hors de l'image renvoie un pixel nul", function (assert) {
      assert.ok(I, "ImageData.js chargé");
      const img = fauxImage(2, 1, [1, 2, 3, 4, 10, 20, 30, 40]);
      [[2, 0], [-1, 0], [0, 1]].forEach(function (xy) {
        const p = img.getPixel(xy[0], xy[1]);
        assert.deepEqual([p.r, p.g, p.b, p.a], [0, 0, 0, 0], "pixel " + xy);
      });
    });
    QUnit.test("getPixel sans image chargée renvoie un pixel nul", function (assert) {
      assert.ok(I, "ImageData.js chargé");
      const img = Object.create(I.prototype);
      img.pixels = null;
      const p = img.getPixel(0, 0);
      assert.deepEqual([p.r, p.g, p.b, p.a], [0, 0, 0, 0]);
    });
    QUnit.test("getPixelF combine les canaux en entier 24 bits", function (assert) {
      // Utilisé pour lire la carte de collision ; 1 + 2*255 + 3*255*255 = 195586.
      assert.ok(I, "ImageData.js chargé");
      const img = fauxImage(2, 1, [1, 2, 3, 4, 10, 20, 30, 40]);
      assert.strictEqual(img.getPixelF(0, 0), 195586);
    });
  });
})();
