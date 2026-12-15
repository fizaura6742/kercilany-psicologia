/* Entrada "mente abrindo" — JS adicionado sobre o site vigente v3.1.
   So faz: fechar a intro (clique/Esc/Pular/tempo), destravar o scroll e
   puxar os cards existentes do centro quando entram na tela. Nada mais. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var quadro = params.get('quadro');
  if (quadro) document.documentElement.classList.add('quadro-' + quadro);

  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var intro = document.querySelector('.mente-intro');

  function fechaIntro() {
    if (!intro) return;
    intro.remove();
    document.body.classList.remove('mente-travado');
    document.removeEventListener('keydown', aoTeclar);
  }
  function aoTeclar(ev) { if (ev.key === 'Escape') fechaIntro(); }

  if (intro && !quadro) {
    if (reduz) {
      fechaIntro();
    } else {
      document.body.classList.add('mente-travado');
      intro.addEventListener('click', fechaIntro);
      document.addEventListener('keydown', aoTeclar);
      window.setTimeout(fechaIntro, 2250);
    }
  }

  /* Cards existentes puxados do centro do grupo, em sequencia. */
  if (reduz || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  function puxa(grupo) {
    var cards = Array.prototype.slice.call(grupo.querySelectorAll(':scope > .card'));
    if (!cards.length) return;
    var centro = grupo.getBoundingClientRect().left + grupo.getBoundingClientRect().width / 2;
    cards.forEach(function (card, i) {
      var r = card.getBoundingClientRect();
      var dx = (centro - (r.left + r.width / 2)) * 0.45;
      card.animate([
        { opacity: 0, transform: 'translate(' + dx + 'px, 72px) scale(.78) rotateX(16deg)' },
        { opacity: 1, transform: 'translate(0, 0) scale(1) rotateX(0deg)' }
      ], { duration: 880, delay: i * 115, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
  }

  var io = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { puxa(e.target); io.unobserve(e.target); }
    });
  }, { threshold: 0.18 });

  document.querySelectorAll('.grid, .two-col').forEach(function (grupo) {
    if (grupo.querySelector(':scope > .card')) io.observe(grupo);
  });
})();
