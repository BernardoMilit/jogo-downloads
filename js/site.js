const $ = (s, em = document) => em.querySelector(s);
const $$ = (s, em = document) => [...em.querySelectorAll(s)];

// Versão do jogo: tudo vem de versao.json (é só ele que muda a cada lançamento).
fetch('versao.json', {cache: 'no-store'}).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(v => {
  const celular = matchMedia('(max-width:820px)').matches;
  for (const b of $$('[data-baixar]')) {
    // No celular o botão do banner leva à seção de download: o jogo é só para Windows.
    if (/^https:\/\//.test(v.url) && !(celular && b.closest('.heroi'))) b.href = v.url;
    $('[data-info]', b).textContent = `Windows, versão ${v.versao} (${v.tamanho})`;
    b.title = `Versão ${v.versao} de ${v.data}`;
  }
  for (const n of v.novidades) { const li = document.createElement('li'); li.textContent = n; $('#novidades').append(li); }
}).catch(() => { for (const i of $$('.download [data-info]')) i.textContent = 'Não deu para carregar. Atualize a página.'; });

// Redes sociais: os endereços ficam em redes.json. Sem endereço, o ícone aparece apagado e não é link.
const REDES = {tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', discord: 'Discord'};
const mostrarRedes = links => {
  for (const lista of $$('.redes')) lista.innerHTML = Object.keys(REDES).map(id => {
    const ok = /^https:\/\/[^"<>\s]+$/.test(links[id] || ''), nome = REDES[id];
    const icone = `<svg aria-hidden="true"><use href="#r-${id}"/></svg><b class="so-leitor">${nome}${ok ? '' : ' (em breve)'}</b>`;
    return `<li>${ok ? `<a href="${links[id]}" target="_blank" rel="noopener" title="${nome}">${icone}</a>` : `<span title="${nome} em breve">${icone}</span>`}</li>`;
  }).join('');
};
fetch('redes.json').then(r => r.json()).then(mostrarRedes).catch(() => mostrarRedes({}));

// Menu do celular
const menu = $('#menu'), abre = $('.abre-menu');
const alternar = aberto => { menu.classList.toggle('aberto', aberto); abre.setAttribute('aria-expanded', aberto); };
abre.onclick = () => alternar(!menu.classList.contains('aberto'));
menu.onclick = e => { if (e.target.closest('a')) alternar(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { alternar(false); abre.focus(); } });

// Item do menu aceso conforme a seção na tela
const itens = $$('.menu nav a'), secoes = $$('main section[id]');
const acender = () => {
  const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const atual = fim ? secoes.at(-1) : secoes.filter(s => s.getBoundingClientRect().top <= 130).at(-1) || secoes[0];
  itens.forEach(a => a.classList.toggle('ativo', a.hash === '#' + atual.id));
};
addEventListener('scroll', acender, {passive: true});
acender();

// Seções entram quando aparecem
const surge = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) { e.target.classList.add('visto'); surge.unobserve(e.target); }
}, {threshold: .12});
$$('.surge').forEach(s => surge.observe(s));

// Efeitos: começam desligados para quem pediu menos movimento no sistema; o botão troca e guarda a escolha
const botaoEfeitos = $('.efeitos');
botaoEfeitos.hidden = false;
botaoEfeitos.textContent = mexe ? 'Desligar efeitos' : 'Ligar efeitos';
botaoEfeitos.onclick = () => { try { localStorage.efeitos = mexe ? 'nao' : 'sim'; } catch {} location.reload(); };
if (mexe) {
  $$('.brasas').forEach(brasear);
  // Profundidade: cenário e personagens deslizam em sentidos opostos com o mouse
  const heroi = $('.heroi');
  if (matchMedia('(hover:hover) and (min-width:821px)').matches) {
    let x = 0, y = 0, ax = 0, ay = 0, andando = false;
    const seguir = () => {
      ax += (x - ax) * .07; ay += (y - ay) * .07;
      heroi.style.setProperty('--mx', ax.toFixed(3)); heroi.style.setProperty('--my', ay.toFixed(3));
      andando = Math.abs(x - ax) + Math.abs(y - ay) > .004;
      if (andando) requestAnimationFrame(seguir);
    };
    const mirar = (nx, ny) => { x = nx; y = ny; if (!andando) { andando = true; requestAnimationFrame(seguir); } };
    heroi.onpointermove = e => mirar(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
    heroi.onpointerleave = () => mirar(0, 0);
  }
}

// Brasas subindo; param quando a seção sai da tela
function brasear(tela) {
  const c = tela.getContext('2d');
  let L = 0, A = 0, quadro = 0, antes = 0, brasas = [];
  const nova = y => ({x: Math.random() * L, y: y ?? A + 10, r: .8 + Math.random() * 2.2, v: 18 + Math.random() * 46, f: Math.random() * 6});
  new ResizeObserver(() => {
    L = tela.width = tela.clientWidth; A = tela.height = tela.clientHeight;
    brasas = Array.from({length: Math.min(46, L / 28)}, () => nova(Math.random() * A));
  }).observe(tela);
  const passo = t => {
    const dt = Math.min(.05, (t - antes) / 1000); antes = t;
    c.clearRect(0, 0, L, A);
    brasas.forEach((b, i) => {
      b.y -= b.v * dt; b.x += Math.sin(t / 900 + b.f) * 14 * dt;
      if (b.y < -10) b = brasas[i] = nova();
      c.globalAlpha = Math.min(1, b.y / A + .1) * (.55 + .45 * Math.sin(t / 240 + b.f));
      c.fillStyle = b.r > 2 ? '#ff7a3c' : '#ff2f38';
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill();
    });
    quadro = requestAnimationFrame(passo);
  };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(quadro); if (e.isIntersecting) quadro = requestAnimationFrame(passo); }).observe(tela);
}
