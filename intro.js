/* Dulce Antojo — animación de entrada que se arma al bajar.
   Tres versiones (desayuno, detalles, ramo) que cambian en cada visita.
   Para probar una versión: index.html?intro=0 | 1 | 2 */
(function () {
    var sec = document.getElementById('intro');
    if (!sec) return;
    var reducir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducir) { sec.remove(); return; }

    var cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
    var pegado = sec.querySelector('.intro-pegado');
    var cierre = sec.querySelector('.intro-cierre');
    var logo = new Image(); logo.src = 'img/logo.jpeg';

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
    var C = { ciruela: '#4b2569', ciruela2: '#6b3d8f', rosa: '#e2477d', rosaOsc: '#b92a5e', rosaCl: '#fde8ef',
              oro: '#e9a640', tinta: '#2d2232', verde: '#25d366', hoja: '#5fa84a', hojaOsc: '#3f7f33' };
    var SERIF = 'Fraunces, "Noto Serif CJK SC", Georgia, serif';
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
    function mix(a, b, k) {
        var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); });
        var pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
        return 'rgb(' + pa.map(function (v, i) { return Math.round(lerp(v, pb[i], k)); }).join(',') + ')';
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

    // ---------- dibujos: contenedores ----------
    var BOX = { w: 250, h: 112 };
    function moño(x, y, s, col) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        [-1, 1].forEach(function (d) { elip(d * 22, -4, 22, 14, d * .4, col || C.rosaOsc); });
        circ(0, -2, 9, C.rosa); ctx.restore();
    }
    function cajaAtras() {
        ctx.fillStyle = '#e9b7c7'; rr(-BOX.w / 2 + 10, -BOX.h - 26, BOX.w - 20, 40, 10); ctx.fill();
        ctx.fillStyle = '#c98aa2'; rr(-BOX.w / 2 + 18, -BOX.h - 18, BOX.w - 36, 30, 8); ctx.fill();
    }
    function cajaFrente() {
        var w = BOX.w, h = BOX.h;
        ctx.save(); ctx.shadowColor = 'rgba(75,37,105,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 14;
        var g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#f6c6d6'); g.addColorStop(1, '#eaa3bb');
        ctx.fillStyle = g; rr(-w / 2, -h, w, h, 18); ctx.fill(); ctx.restore();
        ctx.strokeStyle = 'rgba(160,80,110,.25)'; ctx.lineWidth = 2;
        for (var i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 8, -h + i * h / 3); ctx.lineTo(w / 2 - 8, -h + i * h / 3); ctx.stroke(); }
        ctx.fillStyle = C.rosa; ctx.fillRect(-w / 2, -h * .58, w, 20);
        moño(0, -h * .58 + 10, 1);
        sello(w / 2 - 40, -34);
    }
    function sello(x, y) {
        if (!logo.complete || !logo.naturalWidth) return;
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.clip(); ctx.drawImage(logo, x - 22, y - 22, 44, 44); ctx.restore();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.stroke();
    }
    function tapa(k) {
        if (k >= 1) return;
        ctx.save(); ctx.translate(k * 90, -BOX.h - 18 - eo(k) * 360); ctx.rotate(k * .9); ctx.globalAlpha = 1 - seg(k, .6, 1);
        ctx.fillStyle = '#f2b3c8'; rr(-BOX.w / 2 - 8, -22, BOX.w + 16, 40, 12); ctx.fill();
        ctx.fillStyle = C.rosa; ctx.fillRect(-11, -22, 22, 40);
        moño(0, -26, 1.5 - k * .5); ctx.restore();
    }
    // ramo: papel de atrás, papel de adelante y moño
    function ramoAtras() {
        ctx.fillStyle = '#e7c9a9';
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-140, -190); ctx.quadraticCurveTo(0, -230, 140, -190); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d9b48d';
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-104, -170); ctx.quadraticCurveTo(0, -196, 104, -170); ctx.closePath(); ctx.fill();
    }
    function ramoFrente() {
        ctx.save(); ctx.shadowColor = 'rgba(75,37,105,.22)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 12;
        var g = ctx.createLinearGradient(0, -130, 0, 0); g.addColorStop(0, '#fbe1ea'); g.addColorStop(1, '#f2b9cb');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(-118, -126); ctx.quadraticCurveTo(-40, -104, 0, -122); ctx.quadraticCurveTo(40, -104, 118, -126); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(185,42,94,.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -118); ctx.stroke();
        ctx.fillStyle = C.rosa; ctx.beginPath(); ctx.moveTo(-36, -44); ctx.lineTo(36, -44); ctx.lineTo(30, -28); ctx.lineTo(-30, -28); ctx.closePath(); ctx.fill();
        moño(0, -36, 1.1);
        ctx.strokeStyle = C.rosa; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-4, -30); ctx.quadraticCurveTo(-26, 0, -14, 30); ctx.moveTo(4, -30); ctx.quadraticCurveTo(26, 0, 14, 30); ctx.stroke();
        sello(62, -92);
    }

    // ---------- dibujos: desayuno ----------
    function sandwich(t) {
        ctx.fillStyle = '#e8b878'; ctx.beginPath(); ctx.moveTo(-40, 30); ctx.lineTo(40, 30); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7cc04f'; ctx.beginPath(); ctx.moveTo(-36, 22);
        for (var i = 0; i <= 8; i++) ctx.lineTo(-36 + i * 9, 22 + (i % 2 ? 6 : 0)); ctx.lineTo(36, 14); ctx.lineTo(-30, 14); ctx.fill();
        ctx.fillStyle = '#f4a3b5'; ctx.fillRect(-30, 8, 60, 8); ctx.fillStyle = '#ffd25a'; ctx.fillRect(-26, 2, 52, 7);
        ctx.fillStyle = '#f6d9a6'; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(26, 2); ctx.lineTo(0, -33); ctx.closePath(); ctx.fill();
    }
    function fruta() {
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(34, -24); ctx.lineTo(26, 34); ctx.lineTo(-26, 34); ctx.closePath(); ctx.fill();
        [[-14, -20, '#e8394d', 11], [6, -26, '#ffd84d', 10], [18, -14, '#7cc04f', 9], [-4, -8, '#e8394d', 10], [-20, -6, '#ffd84d', 9], [14, 0, '#e8394d', 9]]
            .forEach(function (a) { circ(a[0], a[1], a[3], a[2]); });
        ctx.strokeStyle = 'rgba(200,200,220,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(-26, 34); ctx.lineTo(26, 34); ctx.lineTo(34, -24); ctx.stroke();
    }
    function jugo() {
        ctx.fillStyle = '#ff9a3c'; rr(-20, -36, 40, 70, 6); ctx.fill();
        ctx.fillStyle = '#fff'; rr(-14, -12, 28, 22, 4); ctx.fill(); circ(0, -1, 7, '#ffb347');
        ctx.strokeStyle = C.rosa; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, -36); ctx.lineTo(14, -56); ctx.lineTo(24, -60); ctx.stroke();
    }
    function yogurt() {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-22, -30); ctx.lineTo(22, -30); ctx.lineTo(18, 34); ctx.lineTo(-18, 34); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C.rosa; ctx.fillRect(-20, -6, 40, 20); ctx.fillStyle = '#c8c8d8'; rr(-24, -36, 48, 8, 3); ctx.fill();
    }
    function ponque(t) {
        ctx.fillStyle = '#e9a2b8'; ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.lineTo(22, 32); ctx.lineTo(-22, 32); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6b3d2a'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 20, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff4f7'; ctx.beginPath(); ctx.ellipse(0, -8, 26, 12, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-3, -40, 6, 24); ctx.fillStyle = C.rosa; ctx.fillRect(-3, -34, 6, 4); ctx.fillRect(-3, -24, 6, 4);
        var f = 1 + Math.sin(t * 20) * .12; elip(0, -50, 6 * f, 11 * f, 0, '#ffcf4a'); elip(0, -47, 3, 6, 0, '#ff7a2f');
    }
    // ---------- dibujos: detalles ----------
    function peluche() {
        var c = '#b07a52', cl2 = '#e2bf9a';
        circ(-24, -34, 12, c); circ(24, -34, 12, c); circ(-24, -34, 6, cl2); circ(24, -34, 6, cl2);
        elip(0, 22, 30, 26, 0, c); circ(0, -16, 28, c); elip(0, 26, 16, 14, 0, cl2); elip(0, -8, 13, 10, 0, cl2);
        circ(-10, -22, 3.5, C.tinta); circ(10, -22, 3.5, C.tinta); elip(0, -12, 5, 3.5, 0, C.tinta);
        circ(-30, 20, 10, c); circ(30, 20, 10, c);
        ctx.fillStyle = C.rosa; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-14, -4); ctx.lineTo(-14, 8); ctx.closePath(); ctx.moveTo(0, 2); ctx.lineTo(14, -4); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill();
    }
    function corazonPath(s) {
        ctx.beginPath(); ctx.moveTo(0, 14 * s);
        ctx.bezierCurveTo(-36 * s, -10 * s, -22 * s, -38 * s, 0, -20 * s);
        ctx.bezierCurveTo(22 * s, -38 * s, 36 * s, -10 * s, 0, 14 * s); ctx.closePath();
    }
    function chocolates() {
        ctx.save(); ctx.translate(0, 4); corazonPath(1.25); ctx.fillStyle = '#d9a83c'; ctx.fill();
        corazonPath(1.05); ctx.fillStyle = '#b8352f'; ctx.fill();
        [[-14, -14], [0, -6], [14, -14], [-7, 4], [7, 4], [0, -20]].forEach(function (a) { circ(a[0], a[1], 6, '#e2b44a'); circ(a[0] - 1.5, a[1] - 1.5, 2, '#fff2c4'); });
        ctx.restore();
    }
    function locion() {
        ctx.fillStyle = 'rgba(255,170,200,.85)'; rr(-20, -24, 40, 58, 10); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(-14, -18, 8, 40, 4); ctx.fill();
        ctx.fillStyle = C.ciruela; rr(-9, -40, 18, 16, 4); ctx.fill(); ctx.fillStyle = '#d9a83c'; rr(-12, -46, 24, 8, 3); ctx.fill();
        ctx.fillStyle = '#fff'; rr(-14, 2, 28, 16, 3); ctx.fill(); txt('DA', 0, 10, '800 10px Inter, sans-serif', C.rosa);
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
        elip(-10, 28, 10, 5, -.6, C.hoja); rosa('#e23a52', '#a8182f', 1.05);
    }
    function dulces() {
        [[-14, 6, '#ff9ec0'], [12, -2, '#ffd36e'], [0, -18, '#9ad0ff']].forEach(function (a) {
            ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(a[0] * .03);
            ctx.fillStyle = a[2];
            ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-24, -9); ctx.lineTo(-24, 9); ctx.closePath(); ctx.moveTo(12, 0); ctx.lineTo(24, -9); ctx.lineTo(24, 9); ctx.closePath(); ctx.fill();
            elip(0, 0, 13, 10, 0, a[2]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(3, 8); ctx.stroke();
            ctx.restore();
        });
    }
    // ---------- dibujos: flores ----------
    function girasol() {
        for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2; elip(Math.cos(a) * 22, Math.sin(a) * 22, 13, 6, a, '#ffc928'); }
        circ(0, 0, 15, '#6b3d1e'); circ(-4, -4, 4, '#8a5a2e');
    }
    function rosasRojas() { ctx.save(); ctx.translate(-14, 4); rosa('#e23a52', '#a8182f', .9); ctx.restore(); ctx.save(); ctx.translate(14, -6); rosa('#d42b45', '#9a1229', .95); ctx.restore(); }
    function rosasRosadas() { ctx.save(); ctx.translate(-12, -4); rosa('#ff9ec0', '#e2477d', .85); ctx.restore(); ctx.save(); ctx.translate(14, 6); rosa('#ffb8d1', '#e2477d', .8); ctx.restore(); }
    function margaritas() {
        [[-16, 0], [8, -12], [14, 12]].forEach(function (a) {
            ctx.save(); ctx.translate(a[0], a[1]);
            for (var i = 0; i < 10; i++) { var an = i / 10 * Math.PI * 2; elip(Math.cos(an) * 9, Math.sin(an) * 9, 7, 3.5, an, '#fff'); }
            circ(0, 0, 5, '#ffcf3a'); ctx.restore();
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
            { f: ponque, dx: 30, dy: -140, rot: 0, nombre: 'Ponqué con vela', sub: '¡Pide un deseo!' }],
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

    // ---------- globos / mariposas / tarjeta ----------
    var GLOBOS = [[-80, -330, '#e2477d', 34], [-20, -380, '#e9a640', 30], [45, -350, '#6b3d8f', 36], [100, -300, '#ff9ec0', 28], [-120, -270, '#ffd36e', 26]];
    function globos(k, t) {
        GLOBOS.forEach(function (g, i) {
            var kk = eo(seg(k, i * .1, i * .1 + .6)); if (kk <= 0) return;
            var x = g[0] * kk + Math.sin(t * 1.6 + i) * 6, y = TOPE + 10 + g[1] * .5 * kk, r = g[3];
            ctx.strokeStyle = 'rgba(75,37,105,.35)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(g[0] * .2, TOPE + 10); ctx.quadraticCurveTo(x - 10, y + 80, x, y + r * 1.2); ctx.stroke();
            ctx.save(); ctx.translate(x, y); ctx.scale(kk, kk);
            elip(0, 0, r, r * 1.18, 0, g[2]); elip(-r * .35, -r * .45, r * .22, r * .32, -.5, 'rgba(255,255,255,.45)');
            ctx.restore();
        });
    }
    function mariposas(k, t) {
        var M = [[-110, -300, '#ff9ec0'], [90, -330, '#e9a640'], [-40, -360, '#b48cf0'], [130, -260, '#ff7aa8']];
        M.forEach(function (m, i) {
            var kk = eo(seg(k, i * .12, i * .12 + .6)); if (kk <= 0) return;
            var x = m[0] * kk + Math.sin(t * 2 + i) * 14, y = TOPE + m[1] * .55 * kk + Math.cos(t * 2.4 + i) * 8;
            var al = Math.abs(Math.sin(t * 9 + i)) * .8 + .2;
            ctx.save(); ctx.translate(x, y); ctx.scale(kk, kk);
            [-1, 1].forEach(function (d) { elip(d * 13 * al, -6, 13 * al, 16, d * .4, m[2]); elip(d * 10 * al, 10, 9 * al, 10, -d * .4, m[2]); });
            elip(0, 0, 3, 14, 0, C.tinta); ctx.restore();
        });
    }
    function tarjeta(k) {
        if (k <= 0) return;
        var s = back(k);
        ctx.save(); ctx.translate(112, TOPE - 40); ctx.rotate(.12 - (1 - s) * .6); ctx.scale(s, s);
        ctx.shadowColor = 'rgba(0,0,0,.15)'; ctx.shadowBlur = 12; ctx.fillStyle = '#fff'; rr(-48, -34, 96, 68, 8); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = C.rosaCl; rr(-42, -28, 84, 56, 6); ctx.fill();
        txt(VER.tarjeta[0], 0, -9, '700 15px ' + SERIF, C.ciruela); txt(VER.tarjeta[1], 0, 9, '700 15px ' + SERIF, C.rosa);
        ctx.restore();
    }

    // ---------- calle, moto, casa ----------
    function calle(p, avance) {
        var k = seg(p, .6, .68); if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = k;
        var yr = H * .78, per = Math.max(1500, W + 300), n = Math.ceil(per / 150) + 1;
        var casas = ['#f7c8d8', '#efe0fb', '#ffe3b8', '#d8f0e2', '#fbd0c0'];
        for (var i = -1; i < n; i++) {
            var x = ((i * 150 - avance * .5) % per + per) % per - 150, h = 120 + (i * 37 % 50 + 50) % 50;
            ctx.fillStyle = casas[(i + 5) % 5]; rr(x, yr - h - 10, 120, h, 6); ctx.fill();
            ctx.fillStyle = '#b75a7b'; ctx.beginPath(); ctx.moveTo(x - 8, yr - h - 8); ctx.lineTo(x + 60, yr - h - 50); ctx.lineTo(x + 128, yr - h - 8); ctx.fill();
            ctx.fillStyle = 'rgba(75,37,105,.25)'; ctx.fillRect(x + 20, yr - h + 20, 26, 26); ctx.fillRect(x + 74, yr - h + 20, 26, 26);
        }
        ctx.fillStyle = '#4a4050'; ctx.fillRect(0, yr - 12, W, H - yr + 12);
        ctx.fillStyle = '#ffd36e'; var per2 = Math.max(700, W + 140);
        for (var j = -1; j < per2 / 70 + 1; j++) { var xx = ((j * 70 - avance) % per2 + per2) % per2 - 70; ctx.fillRect(xx, yr + 40, 40, 6); }
        ctx.fillStyle = '#d9cfd9'; ctx.fillRect(0, yr - 18, W, 8);
        ctx.restore();
    }
    function moto(x, y, s, t, mov) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        [-60, 70].forEach(function (wx) {
            circ(wx, 0, 26, '#2d2232'); circ(wx, 0, 11, '#bfb6c4');
            ctx.strokeStyle = '#2d2232'; ctx.lineWidth = 3;
            for (var a = 0; a < 3; a++) { var an = t * mov * 14 + a * 2.1; ctx.beginPath(); ctx.moveTo(wx, 0); ctx.lineTo(wx + Math.cos(an) * 11, Math.sin(an) * 11); ctx.stroke(); }
        });
        ctx.fillStyle = C.ciruela; ctx.beginPath(); ctx.moveTo(-70, -10); ctx.lineTo(40, -14); ctx.lineTo(72, -40); ctx.lineTo(84, -12); ctx.lineTo(60, 4); ctx.lineTo(-56, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C.rosa; rr(-30, -34, 70, 18, 8); ctx.fill();
        ctx.fillStyle = C.rosa; rr(-8, -96, 36, 64, 14); ctx.fill();
        circ(12, -112, 15, '#f2c29b');
        ctx.fillStyle = C.ciruela; ctx.beginPath(); ctx.arc(12, -116, 17, Math.PI, 0); ctx.fill(); ctx.fillRect(-5, -118, 34, 6);
        ctx.strokeStyle = C.rosa; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, -78); ctx.lineTo(62, -42); ctx.stroke();
        if (mov > .05) {
            ctx.strokeStyle = 'rgba(75,37,105,.35)'; ctx.lineWidth = 4;
            for (var i = 0; i < 3; i++) { var yy = -70 + i * 26, l = 30 + (Math.sin(t * 20 + i) * .5 + .5) * 30; ctx.beginPath(); ctx.moveTo(-190 - l, yy); ctx.lineTo(-190, yy); ctx.stroke(); }
        }
        ctx.restore();
    }
    function casa(x, y, k) {
        if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = cl(k * 2);
        ctx.fillStyle = '#fff4d6'; rr(x, y - 210, 170, 210, 8); ctx.fill();
        ctx.fillStyle = C.rosaOsc; ctx.beginPath(); ctx.moveTo(x - 14, y - 206); ctx.lineTo(x + 85, y - 270); ctx.lineTo(x + 184, y - 206); ctx.fill();
        ctx.fillStyle = '#8a5a3c'; rr(x + 60, y - 110, 54, 110, 6); ctx.fill(); circ(x + 104, y - 55, 4, C.oro);
        ctx.fillStyle = 'rgba(75,37,105,.3)'; ctx.fillRect(x + 18, y - 180, 40, 40); ctx.fillRect(x + 112, y - 180, 40, 40);
        ctx.restore();
    }
    var CONF = []; for (var ci = 0; ci < 70; ci++) CONF.push({ a: (ci * 137.5) % 360, v: 220 + (ci * 53 % 260), c: ['#e2477d', '#e9a640', '#6b3d8f', '#ffd36e', '#7cc04f'][ci % 5], r: 4 + ci % 5 });
    function confeti(cx, cy, k) {
        if (k <= 0 || k >= 1) return;
        CONF.forEach(function (p) {
            var an = p.a * Math.PI / 180, d = p.v * eo(k);
            ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(cx + Math.cos(an) * d, cy + Math.sin(an) * d * .7 + 260 * k * k); ctx.rotate(k * 10 + p.a);
            ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
        });
    }

    // ---------- escena ----------
    function dibujar(p, t) {
        ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, 0);
        var kc = seg(p, .6, .7);
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, mix('#fdf8f4', '#ffd9e6', kc)); g.addColorStop(1, mix('#f8efe8', '#fff3e0', kc));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        [[.15, .2, .45, 'rgba(226,71,125,.10)'], [.9, .35, .4, 'rgba(107,61,143,.10)'], [.5, .95, .5, 'rgba(233,166,64,.10)']].forEach(function (b) {
            circ(W * b[0] + Math.sin(t * .6 + b[0] * 9) * 12, H * b[1] + Math.cos(t * .5 + b[1] * 7) * 12, Math.min(W, 520) * b[2], b[3]);
        });

        var kTit = 1 - seg(p, .04, .12);
        if (kTit > 0) {
            txt(VER.titulo[0], W / 2, H * .12, '700 34px ' + SERIF, C.ciruela, kTit);
            txt(VER.titulo[1], W / 2, H * .12 + 42, '700 34px ' + SERIF, C.rosa, kTit);
            txt('Desliza para armarlo  ↓', W / 2, H * .93 + Math.sin(t * 3) * 4, '700 15px Inter, sans-serif', C.ciruela2, kTit * (.6 + .4 * Math.sin(t * 3)));
        }

        var kZoom = eio(seg(p, .62, .72));
        var avance = Math.max(0, Math.min(p, .86) - .68) * 9000;
        var kLlega = eio(seg(p, .80, .88));
        calle(p, avance);
        casa(lerp(W + 40, W / 2 + 40, kLlega), H * .78 - 12, seg(p, .8, .86));

        var sMoto = .9;
        var motoX = lerp(-200, W * .38, eo(seg(p, .64, .72))) - kLlega * Math.max(0, W * .38 - (W / 2 - 110));
        var motoY = H * .78 + 8;
        var mov = seg(p, .64, .7) * (1 - seg(p, .84, .88));
        if (seg(p, .62, .66) > 0) { ctx.save(); ctx.globalAlpha = seg(p, .62, .66); moto(motoX, motoY - 26 * sMoto, sMoto, t, mov); ctx.restore(); }

        var kRug = 1 - seg(p, .6, .64);
        if (kRug > 0) {
            ctx.save(); ctx.globalAlpha = kRug; ctx.translate(W / 2, H * .7 + 4); ctx.fillStyle = '#fff';
            for (var i = 0; i < 46; i++) { var an = i / 46 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(an) * 175, Math.sin(an) * 44, 22, 14, an, 0, 7); ctx.fill(); }
            elip(0, 0, 180, 48, 0, '#fff'); elip(0, 6, 150, 30, 0, 'rgba(200,180,200,.25)'); ctx.restore();
        }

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
            if (esRamo) { var off = y - it.dy; ctx.strokeStyle = C.hojaOsc; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(it.dx * .15, -40 + off); ctx.lineTo(it.dx, y + 10); ctx.stroke(); }
            ctx.save(); ctx.translate(it.dx, y); ctx.rotate(it.rot + (1 - k) * 1.2); ctx.scale(1.3, 1.3); it.f(t); ctx.restore();
        });
        if (esRamo) ramoFrente(); else { cajaFrente(); tapa(eo(seg(p, .06, .15))); }
        tarjeta(seg(p, .55, .6) * (1 - seg(p, .62, .64)));
        ctx.restore();

        VER.items.forEach(function (it, i) {
            var a = .15 + i * .07, k = seg(p, a, a + .03);
            var out = i === VER.items.length - 1 ? seg(p, .5, .52) : seg(p, a + .068, a + .074);
            var al = k * (1 - out); if (al <= 0) return;
            var dy = (1 - eo(k)) * 30;
            txt((i + 1) + '/' + VER.items.length, W / 2, H * .08, '800 14px Inter, sans-serif', C.rosa, al);
            txt(it.nombre, W / 2, H * .08 + 40 + dy, '700 38px ' + SERIF, C.ciruela, al);
            txt(it.sub, W / 2, H * .08 + 82 + dy, '600 17px Inter, sans-serif', C.tinta, al * .8);
        });
        var kG = seg(p, .52, .55) * (1 - seg(p, .6, .62));
        if (kG > 0) {
            ctx.save(); ctx.globalAlpha = kG * .85; ctx.fillStyle = '#fdf8f4'; rr(W / 2 - 160, H * .08 - 18, 320, 100, 24); ctx.fill(); ctx.restore();
            txt(VER.extraTxt[0], W / 2, H * .08 + 10, '700 36px ' + SERIF, C.ciruela, kG);
            txt(VER.extraTxt[1], W / 2, H * .08 + 52, '700 36px ' + SERIF, C.rosa, kG);
        }
        var kC = seg(p, .7, .73) * (1 - seg(p, .8, .82));
        if (kC > 0) {
            txt('Te lo llevamos', W / 2, H * .12, '700 36px ' + SERIF, C.ciruela, kC);
            txt('Mediacanoa · Yotoco', W / 2, H * .12 + 44, '800 18px Inter, sans-serif', C.rosa, kC);
        }
        confeti(W / 2, H * .45, seg(p, .86, .97));
        var kF = eo(seg(p, .88, .95));
        if (kF > 0) {
            ctx.save(); ctx.globalAlpha = kF; ctx.fillStyle = 'rgba(253,248,244,.92)'; rr(W / 2 - Math.min(190, W / 2 - 20), H * .06, Math.min(380, W - 40), 196, 26); ctx.fill(); ctx.restore();
            var s2 = back(seg(p, .88, .94));
            if (logo.complete && logo.naturalWidth) {
                ctx.save(); ctx.translate(W / 2, H * .06 + 52); ctx.scale(s2, s2); ctx.beginPath(); ctx.arc(0, 0, 38, 0, 7);
                ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip(); ctx.drawImage(logo, -35, -35, 70, 70); ctx.restore();
            }
            txt(VER.fin, W / 2, H * .06 + 122, '700 30px ' + SERIF, C.ciruela, kF);
            txt('Sigue bajando para ver todo', W / 2, H * .06 + 162, '700 15px Inter, sans-serif', C.rosa, kF);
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
