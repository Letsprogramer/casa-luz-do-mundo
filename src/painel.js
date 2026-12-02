import { modulosDoPerfil } from './modulos.js'

export const escapar = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

// Ícones de traço simples, 24×24, herdam a cor do texto.
const ICONES = {
  pessoas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c3 .2 5.5 2.4 5.5 5.8"/>',
  prancheta: '<rect x="5" y="4" width="14" height="17"/><path d="M9 4V2.5h6V4M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  cama: '<path d="M2.5 19V6M2.5 15h19v4M21.5 15v-3.5a2.5 2.5 0 0 0-2.5-2.5h-8.5V15"/><circle cx="6.5" cy="11.5" r="2"/>',
  check: '<rect x="3.5" y="3.5" width="17" height="17"/><path d="M8 12.5l3 3 5.5-6.5"/>',
  alerta: '<path d="M12 3L2 20.5h20z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  livro: '<path d="M4 4.5h6.5A2.5 2.5 0 0 1 13 7v13a2 2 0 0 0-2-2H4zM20 4.5h-4.5A2.5 2.5 0 0 0 13 7"/><path d="M20 4.5V18h-7"/>',
  sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  documento: '<path d="M6 2.5h8l4.5 4.5v14.5H6z"/><path d="M13.5 2.5V7.5h5M9 12.5h6.5M9 16h6.5"/>',
  moeda: '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.5-1-1.6-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 3.1 6 1.7 6 4.7 0 1.3-1.3 2.1-3 2.1-1.5 0-2.6-.6-3.1-1.6M12 6v1.5M12 16.5V18"/>',
  cracha: '<rect x="3.5" y="5" width="17" height="15"/><path d="M9.5 5V2.5h5V5"/><circle cx="12" cy="11" r="2.3"/><path d="M8 17c.6-1.7 2.1-2.7 4-2.7s3.4 1 4 2.7"/>',
}

const icone = (nome) =>
  `<svg class="modulo-icone" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">${ICONES[nome] ?? ''}</svg>`

function cardModulo(m) {
  const conteudo = `
    ${icone(m.icone)}
    <span class="modulo-texto">
      <span class="modulo-titulo">${escapar(m.titulo)}</span>
      <span class="modulo-descricao">${escapar(m.descricao)}</span>
    </span>
    ${m.pronto ? '' : '<span class="selo">Em breve</span>'}
  `
  return m.pronto
    ? `<li><a class="modulo" href="#/${m.id}">${conteudo}</a></li>`
    : `<li><div class="modulo modulo--em-breve" aria-disabled="true">${conteudo}</div></li>`
}

// Desenha o painel e devolve nada; onSair é chamado ao clicar em "Sair".
export function telaPainel(app, funcionario, { onSair }) {
  const modulos = modulosDoPerfil(funcionario.perfil)

  app.classList.add('app--painel')
  app.innerHTML = `
    <header class="cabecalho">
      <div class="cabecalho-conteudo">
        <img class="cabecalho-logo" src="/logo-casa-recorte.png" alt="Casa Luz do Mundo" width="44" height="44" />
        <div class="cabecalho-usuario">
          <span class="cabecalho-nome">${escapar(funcionario.nome)}</span>
          <span class="cabecalho-perfil">${escapar(funcionario.perfil)}</span>
        </div>
        <button type="button" class="secundario botao-sair" id="btn-sair">Sair</button>
      </div>
    </header>

    <section class="painel" aria-labelledby="titulo-modulos">
      <h1 id="titulo-modulos" class="painel-titulo">Módulos</h1>
      ${
        modulos.length
          ? `<ul class="grade-modulos">${modulos.map(cardModulo).join('')}</ul>`
          : '<p class="muted">Nenhum módulo disponível para o seu perfil.</p>'
      }
    </section>
  `

  app.querySelector('#btn-sair').addEventListener('click', onSair)
}
