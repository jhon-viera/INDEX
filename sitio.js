/* Dulce Antojo — funciones compartidas por todas las páginas */
(function () {
    // 1. Productos agotados: basta con agregar la clase "agotado" a la tarjeta
    //    <div class="producto-card agotado"> y esto hace el resto.
    document.querySelectorAll('.producto-card.agotado').forEach(function (card) {
        var h3 = card.querySelector('h3');
        var nombre = h3 ? h3.textContent.trim() : 'este producto';
        if (!card.querySelector('.insignia-agotado')) {
            var tag = document.createElement('span');
            tag.className = 'insignia-agotado';
            tag.textContent = 'Agotado';
            card.appendChild(tag);
        }
        var btn = card.querySelector('.btn-pedido');
        if (btn) {
            btn.textContent = 'Preguntar si vuelve';
            btn.href = 'https://wa.me/573147767322?text=' +
                encodeURIComponent('Hola! ¿Vuelven a tener ' + nombre + '?');
        }
    });

    // 1b. Menú en celular: que se vea la página en la que estás
    var menu = document.querySelector('.menu'), activo = menu && menu.querySelector('.activo');
    if (activo && menu.scrollWidth > menu.clientWidth) {
        menu.scrollLeft = activo.offsetLeft - menu.offsetLeft - (menu.clientWidth - activo.offsetWidth) / 2;
    }

    // 1c. Entrega inmediata: se muestran los primeros 8 y un botón para ver todos
    var inm = document.getElementById('entrega-inmediata');
    var tarjetasInm = inm ? inm.querySelectorAll('.producto-card') : [];
    var VISIBLES = 8;
    if (tarjetasInm.length > VISIBLES + 2) {
        tarjetasInm.forEach(function (t, i) { if (i >= VISIBLES) t.classList.add('extra-inmediata'); });
        // un grupo que queda sin nada visible se esconde completo, con su título
        inm.querySelectorAll('.galeria').forEach(function (g) {
            if (!g.querySelector('.producto-card:not(.extra-inmediata)')) {
                g.classList.add('extra-inmediata');
                var tit = g.previousElementSibling;
                if (tit && tit.classList.contains('subtitulo-inmediata')) tit.classList.add('extra-inmediata');
            }
        });
        inm.classList.add('recogida');
        var caja = document.createElement('div');
        caja.className = 'ver-todos';
        var boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'btn-secundario';
        boton.setAttribute('aria-expanded', 'false');
        var textoVer = 'Ver los ' + tarjetasInm.length + ' productos';
        boton.textContent = textoVer;
        boton.addEventListener('click', function () {
            var abrir = inm.classList.contains('recogida');
            inm.classList.toggle('recogida', !abrir);
            boton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
            boton.textContent = abrir ? 'Ver menos' : textoVer;
            if (!abrir) inm.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        caja.appendChild(boton);
        inm.appendChild(caja);
        // si alguien llega con un enlace a un producto escondido, se abre todo
        if (location.hash && inm.querySelector(location.hash + '.extra-inmediata')) boton.click();
    }

    // 2. Videos: solo se reproducen cuando están en pantalla (ahorra datos)
    var videos = document.querySelectorAll('video[data-autoplay]');
    if ('IntersectionObserver' in window && videos.length) {
        var obs = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (e) {
                var v = e.target;
                if (e.isIntersecting) {
                    if (v.preload === 'none') { v.preload = 'auto'; v.load(); }
                    var p = v.play(); if (p && p.catch) p.catch(function () {});
                } else {
                    v.pause();
                }
            });
        }, { rootMargin: '200px' });
        videos.forEach(function (v) {
            obs.observe(v);
        });
    } else {
        videos.forEach(function (v) { v.preload = 'auto'; v.autoplay = true; v.load(); });
    }

    // 3. Analytics: registrar cada toque en un botón de WhatsApp, con el producto
    document.addEventListener('click', function (ev) {
        var a = ev.target.closest && ev.target.closest('a[href*="wa.me"]');
        if (!a || typeof gtag !== 'function') return;
        var card = a.closest('.producto-card');
        var h3 = card && card.querySelector('h3');
        var producto = h3 ? h3.textContent.trim()
            : a.closest('.promo-grados, .aviso-promo, .barra-promo') ? 'Desayuno de grados'
            : a.classList.contains('whatsapp-float') ? 'Botón flotante' : 'Otro botón';
        var seccion = (card && card.classList.contains('producto-inmediato'))
            ? 'Entrega inmediata' : document.title.split('|')[0].trim();
        gtag('event', 'clic_whatsapp', {
            producto: producto,
            seccion: seccion,
            transport_type: 'beacon'
        });
    });

    // 4. Aviso de la promoción: aparece una vez por visita, a los 4 segundos
    var aviso = document.getElementById('avisoPromo');
    if (aviso) {
        var visto = false;
        try { visto = sessionStorage.getItem('avisoAnoNuevo') === '1'; } catch (e) {}
        var cerrar = function () {
            aviso.hidden = true;
            try { sessionStorage.setItem('avisoAnoNuevo', '1'); } catch (e) {}
        };
        var intro = document.getElementById('intro');
        if (!visto) {
            if (!intro) setTimeout(function () { aviso.hidden = false; }, 4000);
            else {
                // con la animación de entrada: el aviso sale cuando la persona ya pasó la animación
                var esperar = function () {
                    if (window.scrollY > intro.offsetTop + intro.offsetHeight - window.innerHeight * 0.5) {
                        window.removeEventListener('scroll', esperar);
                        setTimeout(function () { aviso.hidden = false; }, 2500);
                    }
                };
                window.addEventListener('scroll', esperar, { passive: true });
            }
        }
        aviso.addEventListener('click', function (e) {
            if (e.target === aviso || e.target.closest('.aviso-cerrar') || e.target.closest('.aviso-ver') || e.target.closest('.btn-pedido')) cerrar();
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
    }
})();
