(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const angosto = matchMedia('(max-width: 860px)');
  const conMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const raiz = document.documentElement;

  /* ── Palabra recortada ── */
  const trazo = $('#palabra'), fija = $('.marca-fija');
  let avance = 0, medida;
  function medir() {
    const p = angosto.matches ? PALABRA.alta : PALABRA.ancha;
    const W = fija.clientWidth, H = fija.clientHeight, [x0, y0, x1, y1] = p.b, [fx0, fy0, fx1, fy1] = p.f;
    const base = W * (angosto.matches ? .88 : .9) / (x1 - x0);
    // escala con la que el palo de la "I" tapa toda la ventana
    const final = Math.max(W / (fx1 - fx0), H / (fy1 - fy0)) * 1.15;
    const fx = (fx0 + fx1) / 2, fy = (fy0 + fy1) / 2;
    medida = { W, H, base, final, fx, fy, ix: W / 2 + (fx - (x0 + x1) / 2) * base, iy: H / 2 + (fy - (y0 + y1) / 2) * base };
    trazo.setAttribute('d', p.d);
    dibujar();
  }
  function dibujar() {
    const m = medida, t = avance, s = m.base * Math.pow(m.final / m.base, t * t * (1.6 - .6 * t));
    const x = m.ix + (m.W / 2 - m.ix) * t, y = m.iy + (m.H / 2 - m.iy) * t;
    trazo.setAttribute('transform', `translate(${x} ${y}) scale(${s}) translate(${-m.fx} ${-m.fy})`);
  }
  medir();
  let anchoPrevio = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== anchoPrevio || conMouse) { anchoPrevio = innerWidth; medir(); } });

  /* ── Filas de "Qué hacemos" ── */
  const filas = $$('.fila'), lista = $('.filas');
  const activar = f => { filas.forEach(x => x.classList.toggle('activa', x === f)); lista.classList.toggle('con-foco', !!f); };
  if (conMouse) {
    filas.forEach(f => f.addEventListener('pointerenter', () => activar(f)));
    lista.addEventListener('pointerleave', () => activar(null));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) activar(e.target); else if (e.target.classList.contains('activa')) activar(null);
    }), { rootMargin: '-50% 0px -50% 0px' });
    filas.forEach(f => io.observe(f));
  }

  /* ── Encabezado: se esconde al bajar, vuelve al subir ── */
  const top = $('.top'); let previo = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - previo) < 6) return;
    top.classList.toggle('oculto', y > previo && y > innerHeight * .5);
    top.classList.toggle('solido', y > innerHeight * .8);
    previo = y;
  }, { passive: true });

  /* ── Consulta: la manda /api/consulta ── */
  const consulta = $('.consulta'), estado = $('.estado'), enviar = $('.consulta .btn');
  consulta.addEventListener('submit', async e => {
    e.preventDefault();
    enviar.disabled = true; enviar.textContent = 'Enviando…'; estado.textContent = '';
    try {
      const r = await fetch(consulta.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(consulta))) });
      if (!r.ok) throw r.status;
      consulta.reset();
      estado.textContent = 'Consulta enviada. Nos pondremos en contacto a la brevedad.';
    } catch (err) {
      estado.textContent = err === 400 ? 'Revise los datos ingresados, en especial el correo.'
        : 'No fue posible enviar la consulta. Puede escribirnos por WhatsApp o por correo.';
    }
    enviar.disabled = false; enviar.textContent = 'Enviar consulta';
  });

  if (quieto || !window.gsap || !window.ScrollTrigger) return;

  /* ── Movimiento ── */
  raiz.classList.add('anim');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: .09, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Portada: las capas se arman al entrar y se separan al bajar
  const pila = $('.pila'), sep = angosto.matches ? 44 : 90;
  gsap.from(pila, { '--sep': '0px', '--rx': '30deg', '--rz': '-14deg', duration: 1.8, ease: 'power3.out',
    onComplete: () => ScrollTrigger.refresh() });
  const hs = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.capa', { '--sep': sep * 2.1 + 'px', ease: 'none', scrollTrigger: hs, startAt: { '--sep': sep + 'px' }, immediateRender: false });
  gsap.to('.pila-marco', { y: angosto.matches ? -40 : -140, ease: 'none', scrollTrigger: { ...hs } });
  gsap.to('.hero-texto', { y: 130, opacity: .1, ease: 'none', scrollTrigger: { ...hs } });
  if (conMouse) {
    const gx = gsap.quickTo('.pila-marco', 'rotationY', { duration: 1.2, ease: 'power2.out' });
    const gy = gsap.quickTo('.pila-marco', 'rotationX', { duration: 1.2, ease: 'power2.out' });
    $('.hero').addEventListener('pointermove', e => { gx((e.clientX / innerWidth - .5) * 9); gy((.5 - e.clientY / innerHeight) * 7); });
  }

  // Marca: la palabra se abre
  const velo = $('.velo'), luz = $('.luz');
  luz.style.opacity = 1;
  ScrollTrigger.create({ trigger: '.marca', start: 'top top', end: 'bottom bottom', onUpdate: s => {
    avance = Math.min(1, Math.max(0, (s.progress - .08) / .67)); dibujar();
    luz.style.opacity = Math.max(0, 1 - Math.max(0, avance - .06) / .4);
    velo.style.opacity = Math.max(0, (s.progress - .8) / .2);
  } });
  if (!angosto.matches) $$('.collage img').forEach((c, i) => gsap.fromTo(c, { yPercent: i % 2 ? -14 : 0 }, { yPercent: i % 2 ? 0 : -14, ease: 'none',
    scrollTrigger: { trigger: '.marca', start: 'top bottom', end: 'bottom top', scrub: true } }));

  // Texto que se enciende palabra por palabra
  $$('[data-palabras]').forEach(p => {
    const partes = p.textContent.trim().split(/\s+/);
    p.replaceChildren(...partes.flatMap((w, i) => { const s = document.createElement('span'); s.textContent = w; return i ? [' ', s] : [s]; }));
    gsap.fromTo(p.children, { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 78%', end: 'bottom 50%', scrub: true } });
  });

  // Teléfonos a distinta velocidad
  [['.iphone', 90, -30], ['.android', 220, -70]].forEach(([s, de, a]) => gsap.fromTo(s, { y: angosto.matches ? de / 2 : de }, { y: angosto.matches ? a / 2 : a, ease: 'none',
    scrollTrigger: { trigger: '.telefonos', start: 'top bottom', end: 'bottom top', scrub: true } }));

  // Proceso: la línea avanza de etapa en etapa
  gsap.fromTo('.etapas', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.etapas', start: 'top 80%', end: 'bottom 60%', scrub: true } });

  // Apariciones suaves
  $$('[data-sube]').forEach(el => gsap.from(el, { y: 44, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
})();
