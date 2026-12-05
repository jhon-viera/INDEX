/* Dulce Antojo — animación de entrada que se arma al bajar.
   Tres versiones (desayuno, detalles, ramo) que cambian en cada visita.
   Estilo: calcomanías con borde blanco, colores del letrero, letra Sour Gummy.
   Para probar una versión: index.html?intro=0 | 1 | 2 */
(function () {
    var sec = document.getElementById('intro');
    if (!sec) return;
    var reducir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducir) { sec.remove(); return; }

    var cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
    var pegado = sec.querySelector('.intro-pegado');
    var cierre = sec.querySelector('.intro-cierre');
    var logo = new Image(); logo.src = 'img/logo-chico.webp';
    var FOTOS = [1, 2, 3, 4].map(function (n) { var im = new Image(); im.src = 'img/intro/foto-' + n + '.jpg'; return im; });
    if (document.fonts && document.fonts.load) {
        document.fonts.load('800 30px "Sour Gummy"'); document.fonts.load('800 16px Nunito');
    }

    // ---------- elegir versión (no repetir la anterior) ----------
    var V, q = /[?&]intro=(\d)/.exec(location.search);
    if (q) V = +q[1] % 3;
    else {
        var ant = -1; try { ant = +(localStorage.getItem('introAnterior') || -1); } catch (e) {}
        do { V = Math.floor(Math.random() * 3); } while (V === ant);
        try { localStorage.setItem('introAnterior', V); } catch (e) {}
    }

    // ---------- utilidades ----------
    function cl(x, a, b) { a = a || 0; b = b === undefined ? 1 : b; return Math.max(a, Math.min(b, x)); }
    function lerp(a, b, k) { return a + (b - a) * k; }
    function seg(p, a, b) { return cl((p - a) / (b - a)); }
    function eo(x) { return 1 - Math.pow(1 - cl(x), 3); }
    function eio(x) { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function back(x) { x = cl(x); var c = 1.8; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
    function bounce(x) {
        x = cl(x); var n = 7.5625, d = 2.75;
        if (x < 1 / d) return n * x * x;
        if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
        if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375;
        return n * (x -= 2.625 / d) * x + .984375;
    }
    // colores del letrero
    var C = { uva: '#2a1145', uva2: '#4a2470', suave: '#6e6280', chicle: '#f2387f', chicleOsc: '#c81f63', chicleCl: '#ffe6f0',
              limon: '#ffc72c', mandarina: '#ff8a2a', cielo: '#22aeea', lavanda: '#f3edff', lavanda2: '#e1d2fb', violeta: '#8a5ae0',
              hoja: '#5fb94a', hojaOsc: '#3d8a33' };
    var DISPLAY = '"Sour Gummy", Nunito, system-ui, sans-serif';
    var TEXTO = 'Nunito, system-ui, sans-serif';
    function rr(x, y, w, h, r) {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
        else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    }
    function txt(s, x, y, font, fill, alpha) {
        ctx.save(); ctx.globalAlpha *= (alpha === undefined ? 1 : alpha); ctx.font = font; ctx.fillStyle = fill;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
    }
    function circ(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    function elip(x, y, rx, ry, rot, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7); ctx.fill(); }
    // mancha lila, como la del letrero
    function mancha(x, y, rx, ry, t, col) {
        ctx.fillStyle = col; ctx.beginPath();
        for (var i = 0; i <= 24; i++) {
            var a = i / 24 * Math.PI * 2, w = 1 + Math.sin(a * 3 + t * .8) * .05 + Math.cos(a * 2 - t * .6) * .04;
            var px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
    }

    // ---------- tamaño ----------
    var W, H, DPR, S, navH = 64;
    function medir() {
        var nav = document.querySelector('.barra');
        navH = nav ? nav.getBoundingClientRect().height : 64;
        sec.style.setProperty('--nav-h', navH + 'px');
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        var cw = pegado.clientWidth, ch = pegado.clientHeight;
        cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR);
        S = cl(Math.min(cw / 430, ch / 760), .8, 1.35);
        W = cw / S; H = ch / S;
    }

    // ---------- calcomanías: cada objeto se dibuja una vez con borde blanco y sombra ----------
    var RES = 2.6, LADO = 180;
    function calcomania(f) {
        var px = LADO * RES;
        function lienzo() { var c = document.createElement('canvas'); c.width = c.height = px; return c; }
        var forma = lienzo(), fg = forma.getContext('2d');
        fg.setTransform(RES, 0, 0, RES, px / 2, px / 2);
        var antes = ctx; ctx = fg; f(null); ctx = antes;
        var blanco = lienzo(), bg = blanco.getContext('2d');
        bg.drawImage(forma, 0, 0); bg.globalCompositeOperation = 'source-in'; bg.fillStyle = '#fff'; bg.fillRect(0, 0, px, px);
        var borde = lienzo(), og = borde.getContext('2d'), g = 4.5 * RES;
        for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; og.drawImage(blanco, Math.cos(a) * g, Math.sin(a) * g); }
        var fin = lienzo(), xg = fin.getContext('2d');
        xg.shadowColor = 'rgba(42,17,69,.28)'; xg.shadowBlur = 10 * RES; xg.shadowOffsetY = 5 * RES;
        xg.drawImage(borde, 0, 0); xg.shadowColor = 'transparent'; xg.drawImage(forma, 0, 0);
        return fin;
    }
    function pegar(st) { ctx.drawImage(st, -LADO / 2, -LADO / 2, LADO, LADO); }

    // ---------- dibujos: contenedores ----------
    var BOX = { w: 250, h: 112 };
    function moño(x, y, s) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        [-1, 1].forEach(function (d) { elip(d * 22, -4, 22, 14, d * .4, C.limon); elip(d * 18, -4, 9, 6, d * .4, '#ffdf7a'); });
        circ(0, -2, 9, C.mandarina); ctx.restore();
    }
    function sello(x, y) {
        if (!logo.complete || !logo.naturalWidth) return;
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.clip(); ctx.drawImage(logo, x - 22, y - 22, 44, 44); ctx.restore();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.stroke();
    }
    function cajaAtras() {
        ctx.fillStyle = C.chicleOsc; rr(-BOX.w / 2 + 10, -BOX.h - 26, BOX.w - 20, 40, 12); ctx.fill();
        ctx.fillStyle = '#a3164f'; rr(-BOX.w / 2 + 18, -BOX.h - 18, BOX.w - 36, 30, 10); ctx.fill();
    }
    function cajaFrente() {
        var w = BOX.w, h = BOX.h;
        ctx.save(); ctx.shadowColor = 'rgba(42,17,69,.28)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
        rr(-w / 2, -h, w, h, 20); ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
        var g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#ff6b9f'); g.addColorStop(1, C.chicle);
        ctx.fillStyle = g; rr(-w / 2, -h, w, h, 20); ctx.fill();
        // puntos de confeti en la caja
        [[-90, -88, C.limon], [-60, -30, C.cielo], [80, -84, '#fff'], [96, -40, C.limon], [-104, -50, '#fff'], [40, -20, C.cielo]]
            .forEach(function (d) { circ(d[0], d[1], 5, d[2]); });
        ctx.fillStyle = C.limon; ctx.fillRect(-w / 2, -h * .58, w, 20);
        moño(0, -h * .58 + 10, 1);
        sello(w / 2 - 42, -34);
    }
    function tapa(k) {
        if (k >= 1) return;
        ctx.save(); ctx.translate(k * 90, -BOX.h - 18 - eo(k) * 360); ctx.rotate(k * .9); ctx.globalAlpha = 1 - seg(k, .6, 1);
        rr(-BOX.w / 2 - 8, -22, BOX.w + 16, 40, 14); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.fillStyle = '#ff5a93'; ctx.fill();
        ctx.fillStyle = C.limon; ctx.fillRect(-11, -22, 22, 40);
        moño(0, -26, 1.5 - k * .5); ctx.restore();
    }
    function ramoAtras() {
        ctx.fillStyle = C.lavanda2;
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-140, -190); ctx.quadraticCurveTo(0, -230, 140, -190); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#cdb6f6';
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-104, -170); ctx.quadraticCurveTo(0, -196, 104, -170); ctx.closePath(); ctx.fill();
    }
    function ramoFrente() {
        function papel() { ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(-118, -126); ctx.quadraticCurveTo(-40, -104, 0, -122); ctx.quadraticCurveTo(40, -104, 118, -126); ctx.closePath(); }
        ctx.save(); ctx.shadowColor = 'rgba(42,17,69,.25)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
        papel(); ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
        var g = ctx.createLinearGradient(0, -130, 0, 0); g.addColorStop(0, '#ffd0e2'); g.addColorStop(1, '#ff8db6');
        ctx.fillStyle = g; papel(); ctx.fill();
        ctx.fillStyle = C.chicle; ctx.beginPath(); ctx.moveTo(-36, -44); ctx.lineTo(36, -44); ctx.lineTo(30, -28); ctx.lineTo(-30, -28); ctx.closePath(); ctx.fill();
        moño(0, -36, 1.1);
        ctx.strokeStyle = C.limon; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-4, -30); ctx.quadraticCurveTo(-26, 0, -14, 30); ctx.moveTo(4, -30); ctx.quadraticCurveTo(26, 0, 14, 30); ctx.stroke();
        sello(62, -92);
    }

    // ---------- dibujos: desayuno ----------
    function sandwich() {
        ctx.fillStyle = '#e8b878'; ctx.beginPath(); ctx.moveTo(-40, 30); ctx.lineTo(40, 30); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7cc04f'; ctx.beginPath(); ctx.moveTo(-36, 22);
        for (var i = 0; i <= 8; i++) ctx.lineTo(-36 + i * 9, 22 + (i % 2 ? 6 : 0)); ctx.lineTo(36, 14); ctx.lineTo(-30, 14); ctx.fill();
        ctx.fillStyle = '#ff8fab'; ctx.fillRect(-30, 8, 60, 8); ctx.fillStyle = C.limon; ctx.fillRect(-26, 2, 52, 7);
        ctx.fillStyle = '#f6d9a6'; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(26, 2); ctx.lineTo(0, -33); ctx.closePath(); ctx.fill();
    }
    function fruta() {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(34, -24); ctx.lineTo(26, 34); ctx.lineTo(-26, 34); ctx.closePath(); ctx.fill();
        [[-14, -20, '#ef3b55', 11], [6, -26, C.limon, 10], [18, -14, '#7cc04f', 9], [-4, -8, '#ef3b55', 10], [-20, -6, C.limon, 9], [14, 0, '#ef3b55', 9]]
            .forEach(function (a) { circ(a[0], a[1], a[3], a[2]); });
        ctx.strokeStyle = C.lavanda2; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(-26, 34); ctx.lineTo(26, 34); ctx.lineTo(34, -24); ctx.stroke();
    }
    function jugo() {
        ctx.fillStyle = C.mandarina; rr(-20, -36, 40, 70, 6); ctx.fill();
        ctx.fillStyle = '#fff'; rr(-14, -12, 28, 22, 4); ctx.fill(); circ(0, -1, 7, '#ffb347');
        ctx.strokeStyle = C.cielo; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, -36); ctx.lineTo(14, -56); ctx.lineTo(24, -60); ctx.stroke();
    }
    function yogurt() {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-22, -30); ctx.lineTo(22, -30); ctx.lineTo(18, 34); ctx.lineTo(-18, 34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C.chicle; ctx.fillRect(-20, -6, 40, 20); ctx.fillStyle = C.lavanda2; rr(-24, -36, 48, 8, 3); ctx.fill();
    }
    function ponque() {
        ctx.fillStyle = '#ff9ec0'; ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.lineTo(22, 32); ctx.lineTo(-22, 32); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6b3d2a'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 20, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff4f7'; ctx.beginPath(); ctx.ellipse(0, -8, 26, 12, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-3, -40, 6, 24); ctx.fillStyle = C.cielo; ctx.fillRect(-3, -34, 6, 4); ctx.fillRect(-3, -24, 6, 4);
    }
    function llama(t) { var f = 1 + Math.sin(t * 20) * .12; elip(0, -50, 6 * f, 11 * f, 0, C.limon); elip(0, -47, 3, 6, 0, C.mandarina); }
    // ---------- dibujos: detalles ----------
    function peluche() {
        var c = '#b07a52', cl2 = '#e2bf9a';
        circ(-24, -34, 12, c); circ(24, -34, 12, c); circ(-24, -34, 6, cl2); circ(24, -34, 6, cl2);
        elip(0, 22, 30, 26, 0, c); circ(0, -16, 28, c); elip(0, 26, 16, 14, 0, cl2); elip(0, -8, 13, 10, 0, cl2);
        circ(-10, -22, 3.5, C.uva); circ(10, -22, 3.5, C.uva); elip(0, -12, 5, 3.5, 0, C.uva);
        circ(-30, 20, 10, c); circ(30, 20, 10, c);
        ctx.fillStyle = C.chicle; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-14, -4); ctx.lineTo(-14, 8); ctx.closePath(); ctx.moveTo(0, 2); ctx.lineTo(14, -4); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill();
    }
    function corazonPath(s) {
        ctx.beginPath(); ctx.moveTo(0, 14 * s);
        ctx.bezierCurveTo(-36 * s, -10 * s, -22 * s, -38 * s, 0, -20 * s);
        ctx.bezierCurveTo(22 * s, -38 * s, 36 * s, -10 * s, 0, 14 * s); ctx.closePath();
    }
    function chocolates() {
        ctx.save(); ctx.translate(0, 4); corazonPath(1.25); ctx.fillStyle = C.limon; ctx.fill();
        corazonPath(1.05); ctx.fillStyle = C.chicleOsc; ctx.fill();
        [[-14, -14], [0, -6], [14, -14], [-7, 4], [7, 4], [0, -20]].forEach(function (a) { circ(a[0], a[1], 6, '#e2b44a'); circ(a[0] - 1.5, a[1] - 1.5, 2, '#fff2c4'); });
        ctx.restore();
    }
    function locion() {
        ctx.fillStyle = '#ff9ec0'; rr(-20, -24, 40, 58, 10); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(-14, -18, 8, 40, 4); ctx.fill();
        ctx.fillStyle = C.uva; rr(-9, -40, 18, 16, 4); ctx.fill(); ctx.fillStyle = C.limon; rr(-12, -46, 24, 8, 3); ctx.fill();
        ctx.fillStyle = '#fff'; rr(-14, 2, 28, 16, 3); ctx.fill(); circ(0, 10, 4, C.chicle);
    }
    function rosa(col, colOsc, sc) {
        ctx.save(); ctx.scale(sc || 1, sc || 1);
        circ(0, 0, 22, col);
        ctx.strokeStyle = colOsc; ctx.lineWidth = 3;
        for (var r = 16; r > 3; r -= 5) { ctx.beginPath(); ctx.arc(1, 1, r, .6, 5.6); ctx.stroke(); }
        ctx.restore();
    }
    function rosaCinta() {
        ctx.strokeStyle = C.hojaOsc; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 40); ctx.stroke();
        elip(-10, 28, 10, 5, -.6, C.hoja); rosa('#ef3b55', '#a8182f', 1.05);
    }
    function dulces() {
        [[-14, 6, '#ff9ec0'], [12, -2, C.limon], [0, -18, '#8fd3f7']].forEach(function (a) {
            ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(a[0] * .03);
            ctx.fillStyle = a[2];
            ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-24, -9); ctx.lineTo(-24, 9); ctx.closePath(); ctx.moveTo(12, 0); ctx.lineTo(24, -9); ctx.lineTo(24, 9); ctx.closePath(); ctx.fill();
            elip(0, 0, 13, 10, 0, a[2]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(3, 8); ctx.stroke();
            ctx.restore();
        });
    }
    // ---------- dibujos: flores ----------
    function girasol() {
        for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2; elip(Math.cos(a) * 22, Math.sin(a) * 22, 13, 6, a, C.limon); }
        circ(0, 0, 15, '#6b3d1e'); circ(-4, -4, 4, '#8a5a2e');
    }
    function rosasRojas() { ctx.save(); ctx.translate(-14, 4); rosa('#ef3b55', '#a8182f', .9); ctx.restore(); ctx.save(); ctx.translate(14, -6); rosa('#d42b45', '#9a1229', .95); ctx.restore(); }
    function rosasRosadas() { ctx.save(); ctx.translate(-12, -4); rosa('#ff9ec0', C.chicle, .85); ctx.restore(); ctx.save(); ctx.translate(14, 6); rosa('#ffb8d1', C.chicle, .8); ctx.restore(); }
    function margaritas() {
        [[-16, 0], [8, -12], [14, 12]].forEach(function (a) {
            ctx.save(); ctx.translate(a[0], a[1]);
            for (var i = 0; i < 10; i++) { var an = i / 10 * Math.PI * 2; elip(Math.cos(an) * 9, Math.sin(an) * 9, 7, 3.5, an, '#fff'); }
            circ(0, 0, 5, C.limon); ctx.restore();
        });
    }
    function follaje() {
        [[-30, -6, -.8], [-14, -22, -.3], [10, -24, .3], [28, -8, .8], [0, -30, 0]].forEach(function (a) {
            ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(a[2]);
            elip(0, 0, 8, 22, 0, a[0] % 20 ? C.hoja : '#86c45f'); ctx.restore();
        });
    }

    // ---------- las tres versiones ----------
    var VERSIONES = [
        { titulo: ['Tu sorpresa,', 'armada con amor'], cont: 'caja',
          items: [
            { f: sandwich, dx: -78, dy: -158, rot: -.15, nombre: 'Sándwich', sub: 'Recién hecho, con jamón y queso' },
            { f: fruta, dx: -10, dy: -170, rot: .08, nombre: 'Fruta picada', sub: 'Fresas, banano y kiwi' },
            { f: jugo, dx: 70, dy: -168, rot: .12, nombre: 'Jugo', sub: 'Para empezar el día' },
            { f: yogurt, dx: -44, dy: -138, rot: -.05, nombre: 'Yogurt', sub: 'Frío y cremoso' },
            { f: ponque, vivo: llama, dx: 30, dy: -140, rot: 0, nombre: 'Ponqué con vela', sub: '¡Pide un deseo!' }],
          extra: 'globos', extraTxt: ['Con globos', 'y tu mensaje'], tarjeta: ['¡Feliz', 'cumpleaños!'], fin: '¡Sorpresa entregada!' },
        { titulo: ['Tu detalle,', 'hecho a mano'], cont: 'caja',
          items: [
            { f: peluche, dx: -70, dy: -168, rot: -.08, nombre: 'Peluche', sub: 'Suave y tierno' },
            { f: chocolates, dx: 6, dy: -150, rot: .1, nombre: 'Chocolates', sub: 'En caja de corazón' },
            { f: locion, dx: 76, dy: -160, rot: .1, nombre: 'Loción', sub: 'Un aroma para recordar' },
            { f: rosaCinta, dx: -20, dy: -186, rot: -.2, nombre: 'Rosa de cinta', sub: 'Que nunca se marchita' },
            { f: dulces, dx: 40, dy: -128, rot: 0, nombre: 'Dulces', sub: 'Para endulzar el día' }],
          extra: 'globos', extraTxt: ['Con globos', 'y tu mensaje'], tarjeta: ['Con', 'cariño'], fin: '¡Detalle entregado!' },
        { titulo: ['Tu ramo,', 'flor por flor'], cont: 'ramo',
          items: [
            { f: follaje, dx: 0, dy: -170, rot: 0, nombre: 'Follaje', sub: 'La base de todo ramo' },
            { f: girasol, dx: -40, dy: -232, rot: -.2, nombre: 'Girasol', sub: 'Alegría en una flor' },
            { f: rosasRojas, dx: 40, dy: -236, rot: .15, nombre: 'Rosas rojas', sub: 'Para decir te quiero' },
            { f: rosasRosadas, dx: 0, dy: -276, rot: 0, nombre: 'Rosas rosadas', sub: 'Dulces y delicadas' },
            { f: margaritas, dx: -66, dy: -196, rot: -.3, nombre: 'Margaritas', sub: 'El toque final' }],
          extra: 'mariposas', extraTxt: ['Con mariposas', 'y tu mensaje'], tarjeta: ['Para', 'ti'], fin: '¡Ramo entregado!' }
    ];
    var VER = VERSIONES[V];
    var TOPE = VER.cont === 'ramo' ? -150 : -BOX.h;
    VER.items.forEach(function (it) { it.st = calcomania(it.f); });

    // ---------- globos / mariposas / tarjeta ----------
    var GLOBOS = [[-80, -330, C.chicle, 34], [-20, -380, C.limon, 30], [45, -350, C.violeta, 36], [100, -300, C.cielo, 28], [-120, -270, C.mandarina, 26]];
    function globos(k, t) {
        GLOBOS.forEach(function (g, i) {
            var kk = eo(seg(k, i * .1, i * .1 + .6)); if (kk <= 0) return;
            var x = g[0] * kk + Math.sin(t * 1.6 + i) * 6, y = TOPE + 10 + g[1] * .5 * kk, r = g[3];
            ctx.strokeStyle = 'rgba(42,17,69,.35)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(g[0] * .2, TOPE + 10); ctx.quadraticCurveTo(x - 10, y + 80, x, y + r * 1.2); ctx.stroke();
            ctx.save(); ctx.translate(x, y); ctx.scale(kk, kk);
            elip(0, 0, r + 4, r * 1.18 + 4, 0, '#fff');
            elip(0, 0, r, r * 1.18, 0, g[2]); elip(-r * .35, -r * .45, r * .22, r * .32, -.5, 'rgba(255,255,255,.5)');
            ctx.restore();
        });
    }
    function mariposas(k, t) {
        var M = [[-110, -300, C.chicle], [90, -330, C.limon], [-40, -360, C.violeta], [130, -260, C.cielo]];
        M.forEach(function (m, i) {
            var kk = eo(seg(k, i * .12, i * .12 + .6)); if (kk <= 0) return;
            var x = m[0] * kk + Math.sin(t * 2 + i) * 14, y = TOPE + m[1] * .45 * kk + Math.cos(t * 2.4 + i) * 8;
            var al = Math.abs(Math.sin(t * 9 + i)) * .8 + .2;
            ctx.save(); ctx.translate(x, y); ctx.scale(kk, kk);
            [-1, 1].forEach(function (d) { elip(d * 13 * al, -6, 13 * al + 3, 19, d * .4, '#fff'); elip(d * 13 * al, -6, 13 * al, 16, d * .4, m[2]); elip(d * 10 * al, 10, 9 * al, 10, -d * .4, m[2]); });
            elip(0, 0, 3, 14, 0, C.uva); ctx.restore();
        });
    }
    function tarjeta(k) {
        if (k <= 0) return;
        var s = back(k);
        ctx.save(); ctx.translate(112, TOPE - 40); ctx.rotate(.12 - (1 - s) * .6); ctx.scale(s, s);
        ctx.shadowColor = 'rgba(42,17,69,.2)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4; ctx.fillStyle = '#fff'; rr(-50, -36, 100, 72, 12); ctx.fill(); ctx.shadowColor = 'transparent';
        ctx.fillStyle = C.chicleCl; rr(-43, -29, 86, 58, 8); ctx.fill();
        txt(VER.tarjeta[0], 0, -9, '800 16px ' + DISPLAY, C.uva); txt(VER.tarjeta[1], 0, 10, '800 16px ' + DISPLAY, C.chicleOsc);
        ctx.restore();
    }

    // ---------- ciudad de juguete, moto y casa ----------
    var EDIF = ['#ffd6e6', '#e1d2fb', '#fff0b8', '#cdeefc', '#ffe0c7'];
    var TECHO = [C.chicle, C.violeta, C.limon, C.cielo, C.mandarina];
    function calle(p, avance) {
        var k = seg(p, .6, .7); if (k <= 0) return;
        var yr = H * .78, per = Math.max(1500, W + 300), n = Math.ceil(per / 150) + 1;
        ctx.save();
        for (var i = -1; i < n; i++) {
            var x = ((i * 150 - avance * .5) % per + per) % per - 150, alto = 120 + (i * 37 % 50 + 50) % 50;
            var crece = back(cl(k * 1.7 - cl(x / W) * .7));               // los edificios suben uno tras otro
            if (crece <= 0) continue;
            var h = alto * crece, c = ((i % 5) + 5) % 5;
            ctx.fillStyle = '#fff'; rr(x - 4, yr - h - 14, 128, h + 8, 16); ctx.fill();
            ctx.fillStyle = EDIF[c]; rr(x, yr - h - 10, 120, h, 13); ctx.fill();
            ctx.fillStyle = TECHO[c]; rr(x, yr - h - 10, 120, 16, [13, 13, 0, 0]); ctx.fill();
            ctx.fillStyle = '#fff';
            for (var f = 0; f < 3 && 40 + f * 40 < h - 10; f++) { rr(x + 18, yr - h + 18 + f * 40, 26, 24, 6); ctx.fill(); rr(x + 76, yr - h + 18 + f * 40, 26, 24, 6); ctx.fill(); }
        }
        ctx.globalAlpha = k;
        ctx.fillStyle = C.lavanda2; ctx.fillRect(0, yr - 16, W, 10);
        ctx.fillStyle = '#3d2860'; ctx.fillRect(0, yr - 6, W, H - yr + 6);
        ctx.fillStyle = C.limon; var per2 = Math.max(700, W + 140);
        for (var j = -1; j < per2 / 70 + 1; j++) { var xx = ((j * 70 - avance) % per2 + per2) % per2 - 70; rr(xx, yr + 44, 40, 7, 4); ctx.fill(); }
        ctx.restore();
    }
    function moto(x, y, s, t, mov) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        [-60, 70].forEach(function (wx) {
            circ(wx, 0, 29, '#fff'); circ(wx, 0, 26, C.uva); circ(wx, 0, 11, C.lavanda2);
            ctx.strokeStyle = C.uva; ctx.lineWidth = 3;
            for (var a = 0; a < 3; a++) { var an = t * mov * 14 + a * 2.1; ctx.beginPath(); ctx.moveTo(wx, 0); ctx.lineTo(wx + Math.cos(an) * 11, Math.sin(an) * 11); ctx.stroke(); }
        });
        ctx.fillStyle = C.violeta; ctx.beginPath(); ctx.moveTo(-70, -10); ctx.lineTo(40, -14); ctx.lineTo(72, -40); ctx.lineTo(84, -12); ctx.lineTo(60, 4); ctx.lineTo(-56, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C.uva; rr(-30, -34, 70, 18, 8); ctx.fill();
        ctx.fillStyle = C.chicle; rr(-8, -96, 36, 64, 14); ctx.fill();
        circ(12, -112, 15, '#f2c29b');
        ctx.fillStyle = C.limon; ctx.beginPath(); ctx.arc(12, -116, 17, Math.PI, 0); ctx.fill(); ctx.fillRect(-5, -118, 34, 6);
        ctx.strokeStyle = C.chicle; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, -78); ctx.lineTo(62, -42); ctx.stroke();
        if (mov > .05) {
            ctx.strokeStyle = 'rgba(42,17,69,.3)'; ctx.lineWidth = 4;
            for (var i = 0; i < 3; i++) { var yy = -70 + i * 26, l = 30 + (Math.sin(t * 20 + i) * .5 + .5) * 30; ctx.beginPath(); ctx.moveTo(-190 - l, yy); ctx.lineTo(-190, yy); ctx.stroke(); }
        }
        ctx.restore();
    }
    function casa(x, y, k, t) {
        if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = cl(k * 2);
        ctx.fillStyle = '#fff'; rr(x - 5, y - 215, 180, 220, 14); ctx.fill();
        ctx.fillStyle = C.lavanda; rr(x, y - 210, 170, 210, 10); ctx.fill();
        ctx.fillStyle = C.chicle; ctx.beginPath(); ctx.moveTo(x - 14, y - 204); ctx.lineTo(x + 85, y - 270); ctx.lineTo(x + 184, y - 204); ctx.closePath();
        ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fill();
        ctx.fillStyle = C.uva2; rr(x + 60, y - 110, 54, 110, [27, 27, 0, 0]); ctx.fill(); circ(x + 104, y - 55, 4, C.limon);
        ctx.fillStyle = '#fff'; rr(x + 18, y - 180, 40, 40, 8); ctx.fill(); rr(x + 112, y - 180, 40, 40, 8); ctx.fill();
        // marcador de destino que rebota
        var b = Math.abs(Math.sin(t * 4)) * 10, px = x + 85, py = y - 300 - b;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 22, Math.PI * .8, Math.PI * .2); ctx.lineTo(px, py + 40); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C.chicle; ctx.beginPath(); ctx.arc(px, py, 17, Math.PI * .8, Math.PI * .2); ctx.lineTo(px, py + 33); ctx.closePath(); ctx.fill();
        circ(px, py, 7, '#fff');
        ctx.restore();
    }
    var COLS = [C.chicle, C.limon, C.cielo, C.mandarina, C.violeta];
    var CONF = []; for (var ci = 0; ci < 70; ci++) CONF.push({ a: (ci * 137.5) % 360, v: 220 + (ci * 53 % 260), c: COLS[ci % 5], r: 4 + ci % 5 });
    function confeti(cx, cy, k) {
        if (k <= 0 || k >= 1) return;
        CONF.forEach(function (p) {
            var an = p.a * Math.PI / 180, d = p.v * eo(k);
            ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(cx + Math.cos(an) * d, cy + Math.sin(an) * d * .7 + 260 * k * k); ctx.rotate(k * 10 + p.a);
            ctx.fillStyle = p.c; rr(-p.r, -p.r / 2, p.r * 2, p.r, p.r / 3); ctx.fill(); ctx.restore();
        });
    }
    // chispas fijas del fondo (las del letrero)
    var CHISPAS = [[.07, .33, 0, 9], [.93, .28, 1, 7], [.06, .67, 2, 6], [.94, .6, 3, 9], [.18, .95, 4, 6], [.84, .93, 0, 7]];
    function chispas(t, al) {
        if (al <= 0) return;
        ctx.save(); ctx.globalAlpha = al;
        CHISPAS.forEach(function (c, i) {
            var x = W * c[0], y = H * c[1] + Math.sin(t * 1.2 + i) * 5;
            ctx.save(); ctx.translate(x, y); ctx.rotate(t * .3 + i);
            ctx.fillStyle = COLS[c[2]];
            if (i % 2) { ctx.beginPath(); ctx.arc(0, 0, c[3], 0, 7); ctx.fill(); } else { rr(-c[3], -c[3], c[3] * 2, c[3] * 2, 3); ctx.fill(); }
            ctx.restore();
        });
        ctx.restore();
    }
    // fotos reales al final, como calcomanías
    function foto(im, x, y, lado, rot, k) {
        if (k <= 0 || !im.complete || !im.naturalWidth) return;
        var s = back(k);
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot * (2 - s)); ctx.scale(s, s);
        ctx.shadowColor = 'rgba(42,17,69,.3)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#fff'; rr(-lado / 2 - 7, -lado / 2 - 7, lado + 14, lado + 14, 20); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.save(); rr(-lado / 2, -lado / 2, lado, lado, 14); ctx.clip(); ctx.drawImage(im, -lado / 2, -lado / 2, lado, lado); ctx.restore();
        ctx.restore();
    }

    // ---------- escena ----------
    function dibujar(p, t) {
        ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, 0);
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, C.lavanda);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        var kCalle = seg(p, .6, .66);
        // mancha lila detrás del regalo
        if (kCalle < 1) {
            ctx.save(); ctx.globalAlpha = 1 - kCalle;
            mancha(W / 2, H * .6, Math.min(W * .46, 260), Math.min(H * .3, 230), t, C.lavanda2);
            ctx.restore();
        }
        chispas(t, 1 - seg(p, .6, .64));

        var kTit = 1 - seg(p, .04, .12);
        if (kTit > 0) {
            txt(VER.titulo[0], W / 2, H * .12, '800 38px ' + DISPLAY, C.uva, kTit);
            txt(VER.titulo[1], W / 2, H * .12 + 44, '800 38px ' + DISPLAY, C.chicle, kTit);
            txt('Desliza para armarlo', W / 2, H * .9, '800 15px ' + TEXTO, C.uva2, kTit);
            ctx.save(); ctx.globalAlpha = kTit; ctx.strokeStyle = C.chicle; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            var ya = H * .9 + 22 + Math.sin(t * 3) * 4; ctx.beginPath(); ctx.moveTo(W / 2 - 8, ya); ctx.lineTo(W / 2, ya + 8); ctx.lineTo(W / 2 + 8, ya); ctx.stroke(); ctx.restore();
        }

        var kZoom = eio(seg(p, .62, .72));
        var avance = Math.max(0, Math.min(p, .86) - .68) * 9000;
        var kLlega = eio(seg(p, .80, .88));
        calle(p, avance);
        casa(lerp(W + 40, W / 2 + 40, kLlega), H * .78 - 12, seg(p, .8, .86), t);

        var sMoto = .9;
        var motoX = lerp(-200, W * .38, eo(seg(p, .64, .72))) - kLlega * Math.max(0, W * .38 - (W / 2 - 110));
        var motoY = H * .78 + 8;
        var mov = seg(p, .64, .7) * (1 - seg(p, .84, .88));
        if (seg(p, .62, .66) > 0) { ctx.save(); ctx.globalAlpha = seg(p, .62, .66); moto(motoX, motoY - 26 * sMoto, sMoto, t, mov); ctx.restore(); }

        var esRamo = VER.cont === 'ramo';
        var cx = lerp(W / 2, motoX - 66 * sMoto, kZoom), cy = lerp(H * .7 - (esRamo ? 10 : 0), motoY - 38 * sMoto, kZoom);
        var sc = lerp(1.15, (esRamo ? .26 : .3) * sMoto, kZoom);
        ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
        var kExtra = seg(p, .5, .6);
        if (kExtra > 0) (VER.extra === 'globos' ? globos : mariposas)(kExtra, t);
        if (esRamo) ramoAtras(); else cajaAtras();
        VER.items.forEach(function (it, i) {
            var a = .15 + i * .07, k = seg(p, a, a + .06); if (k <= 0) return;
            var y = lerp(-H * 1.2 / sc, it.dy, bounce(k));
            if (esRamo) { var off = y - it.dy; ctx.strokeStyle = C.hojaOsc; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(it.dx * .15, -40 + off); ctx.lineTo(it.dx, y + 10); ctx.stroke(); }
            ctx.save(); ctx.translate(it.dx, y); ctx.rotate(it.rot + (1 - k) * 1.2); ctx.scale(1.3, 1.3); pegar(it.st); if (it.vivo) it.vivo(t); ctx.restore();
        });
        if (esRamo) ramoFrente(); else { cajaFrente(); tapa(eo(seg(p, .06, .15))); }
        tarjeta(seg(p, .55, .6) * (1 - seg(p, .62, .64)));
        ctx.restore();

        // nombre de cada cosa que entra
        VER.items.forEach(function (it, i) {
            var a = .15 + i * .07, k = seg(p, a, a + .03);
            var out = i === VER.items.length - 1 ? seg(p, .5, .52) : seg(p, a + .068, a + .074);
            var al = k * (1 - out); if (al <= 0) return;
            var dy = (1 - eo(k)) * 30;
            ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = C.chicleCl; rr(W / 2 - 34, H * .08 - 13, 68, 26, 13); ctx.fill(); ctx.restore();
            txt((i + 1) + ' de ' + VER.items.length, W / 2, H * .08, '800 13px ' + TEXTO, C.chicleOsc, al);
            txt(it.nombre, W / 2, H * .08 + 44 + dy, '800 40px ' + DISPLAY, C.uva, al);
            txt(it.sub, W / 2, H * .08 + 84 + dy, '700 17px ' + TEXTO, C.suave, al);
        });
        var kG = seg(p, .52, .55) * (1 - seg(p, .6, .62));
        if (kG > 0) {
            txt(VER.extraTxt[0], W / 2, H * .08 + 10, '800 38px ' + DISPLAY, C.uva, kG);
            txt(VER.extraTxt[1], W / 2, H * .08 + 54, '800 38px ' + DISPLAY, C.chicle, kG);
        }
        var kC = seg(p, .7, .73) * (1 - seg(p, .8, .82));
        if (kC > 0) {
            txt('Te lo llevamos', W / 2, H * .12, '800 38px ' + DISPLAY, C.uva, kC);
            txt('en Mediacanoa, Yotoco', W / 2, H * .12 + 44, '800 18px ' + TEXTO, C.chicleOsc, kC);
        }
        confeti(W / 2, H * .45, seg(p, .86, .97));

        // final: el fondo se vuelve blanco como la página y salen fotos reales
        var kF = eo(seg(p, .88, .94));
        if (kF > 0) {
            ctx.save(); ctx.globalAlpha = kF * .94; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore();
            ctx.save(); ctx.globalAlpha = kF; mancha(W / 2, H * .55, Math.min(W * .44, 330), Math.min(H * .3, 230), t, C.lavanda); ctx.restore();
            chispas(t, kF);
            var ancho = W > H * 1.15;
            var L = ancho ? 190 : Math.min(150, W * .36);
            var P = ancho
                ? [[W / 2 - 390, H * .36, -.1], [W / 2 + 390, H * .4, .12], [W / 2 - 300, H * .7, .08], [W / 2 + 300, H * .72, -.07]]
                : [[W * .28, H * .5, -.12], [W * .72, H * .48, .1], [W * .3, H * .71, .07], [W * .7, H * .72, -.09]];
            P.forEach(function (q, i) { foto(FOTOS[i], q[0], q[1], L, q[2], seg(p, .89 + i * .015, .93 + i * .015)); });
            var s2 = back(seg(p, .88, .93)), yT = ancho ? H * .4 : H * .1;
            if (logo.complete && logo.naturalWidth) {
                ctx.save(); ctx.translate(W / 2, yT); ctx.scale(s2, s2);
                ctx.shadowColor = 'rgba(42,17,69,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
                circ(0, 0, 42, '#fff'); ctx.shadowColor = 'transparent';
                ctx.beginPath(); ctx.arc(0, 0, 36, 0, 7); ctx.clip(); ctx.drawImage(logo, -36, -36, 72, 72); ctx.restore();
            }
            txt(VER.fin, W / 2, yT + 78, '800 34px ' + DISPLAY, C.uva, kF);
            txt('Sigue bajando para ver todo', W / 2, yT + 116, '800 16px ' + TEXTO, C.chicleOsc, kF);
        }
    }

    // ---------- progreso según el scroll ----------
    var visible = true, t0 = performance.now();
    function progreso() {
        var r = sec.getBoundingClientRect();
        var recorrido = sec.offsetHeight - pegado.offsetHeight;
        return cl((navH - r.top) / recorrido);
    }
    function cuadro(now) {
        if (visible && !window.__introManual) {
            var p = progreso();
            dibujar(p, (now - t0) / 1000);
            cierre.classList.toggle('visible', p > .9);
        }
        requestAnimationFrame(cuadro);
    }
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(sec);
    }
    medir(); addEventListener('resize', medir);
    requestAnimationFrame(cuadro);

    // botón para saltar la animación
    var saltar = sec.querySelector('.intro-saltar');
    if (saltar) saltar.addEventListener('click', function () {
        var destino = sec.offsetTop + sec.offsetHeight - navH;
        window.scrollTo({ top: destino, behavior: 'smooth' });
    });

    // para pruebas: window.introRender(p, t)
    window.introRender = function (p, t) { window.__introManual = true; dibujar(p, t); cierre.classList.toggle('visible', p > .9); };
})();
