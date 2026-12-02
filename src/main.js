import './style.css'
import { supabase } from './supabase.js'

const app = document.querySelector('#app')

// --- Expiração de sessão (7 dias) -------------------------------------------
// A regra oficial está no banco (RLS); isto aqui só antecipa o aviso no app.
const CHAVE_LOGIN_EM = 'luz:loginEm'
const VALIDADE_SESSAO_MS = 7 * 24 * 60 * 60 * 1000
const MSG_SESSAO_EXPIRADA = 'Sua sessão expirou. Entre novamente.'
const MSG_ACESSO_NAO_LIBERADO = 'Acesso não liberado'

const salvarHoraLogin = () => localStorage.setItem(CHAVE_LOGIN_EM, String(Date.now()))
const limparHoraLogin = () => localStorage.removeItem(CHAVE_LOGIN_EM)

function sessaoVencida() {
  const loginEm = Number(localStorage.getItem(CHAVE_LOGIN_EM))
  if (!loginEm) return false // sem data salva: quem decide é o banco (RLS)
  return Date.now() - loginEm >= VALIDADE_SESSAO_MS
}

let logado = false

async function sair(aviso = '') {
  logado = false
  limparHoraLogin()
  await supabase.auth.signOut()
  telaLogin(aviso)
}

async function verificarValidade() {
  if (logado && sessaoVencida()) await sair(MSG_SESSAO_EXPIRADA)
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') verificarValidade()
})
window.addEventListener('focus', verificarValidade)

const MENSAGENS_ERRO = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
  user_banned: 'Este usuário está bloqueado.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  over_email_send_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  validation_failed: 'Verifique o e-mail e a senha informados.',
}

function traduzirErro(error) {
  if (!error) return ''
  if (error.code && MENSAGENS_ERRO[error.code]) return MENSAGENS_ERRO[error.code]
  const msg = (error.message || '').toLowerCase()
  if (msg.includes('invalid login credentials')) return MENSAGENS_ERRO.invalid_credentials
  if (msg.includes('email not confirmed')) return MENSAGENS_ERRO.email_not_confirmed
  if (msg.includes('failed to fetch') || msg.includes('network'))
    return 'Sem conexão com o servidor. Verifique sua internet.'
  return 'Não foi possível entrar. Tente novamente.'
}

const escapar = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function telaCarregando() {
  app.innerHTML = `<div class="card"><p class="muted">Carregando…</p></div>`
}

function telaLogin(aviso = '') {
  app.innerHTML = `
    <form class="card" id="form-login" novalidate>
      <h1>Luz do Mundo</h1>
      <p class="muted">Entre com seu e-mail e senha.</p>

      <label for="email">E-mail</label>
      <input id="email" name="email" type="email" autocomplete="email" inputmode="email" required />

      <label for="senha">Senha</label>
      <input id="senha" name="senha" type="password" autocomplete="current-password" required />

      <p class="erro" id="erro" role="alert">${escapar(aviso)}</p>

      <button type="submit" id="btn-entrar">Entrar</button>
    </form>
  `

  const form = document.querySelector('#form-login')
  const erro = document.querySelector('#erro')
  const botao = document.querySelector('#btn-entrar')

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const email = form.email.value.trim()
    const password = form.senha.value

    if (!email || !password) {
      erro.textContent = 'Preencha o e-mail e a senha.'
      return
    }

    erro.textContent = ''
    botao.disabled = true
    botao.textContent = 'Entrando…'

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      erro.textContent = traduzirErro(error)
      botao.disabled = false
      botao.textContent = 'Entrar'
      return
    }

    salvarHoraLogin()
    await carregarFuncionario(data.user, { loginNovo: true })
  })
}

function telaInicio(funcionario) {
  app.innerHTML = `
    <section class="card">
      <h1>Olá, ${escapar(funcionario.nome)} · perfil ${escapar(funcionario.perfil)}</h1>
      <button type="button" class="secundario" id="btn-sair">Sair</button>
    </section>
  `
  document.querySelector('#btn-sair').addEventListener('click', () => sair())
}

// Mesma regra do banco (privado.meu_perfil()): sem acesso se estiver
// inativo, desligado ou com perfil 'Sem acesso'.
function acessoLiberado(f) {
  return f.acesso_ativo === true &&f.desligado_em == null && f.perfil !== 'Sem acesso'
}

// loginNovo = true  →a pessoa acabou de digitar e-mail/senha (sessão novinha).
// loginNovo = false → sessão restaurada ao abrir o app.
async function carregarFuncionario(user, { loginNovo = false } = {}) {
  telaCarregando()

  const { data: funcionario, error } = await supabase
    .from('funcionario')
    .select('nome, perfil, acesso_ativo, desligado_em')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error(error)
    await sair('Não foi possível verificar seu acesso. Tente novamente.')
    return
  }

  if (!funcionario) {
    // Busca vazia. Logo após um login com senha a sessão é nova, então o RLS
    // de 7 dias não pode ser o motivo: a pessoa não tem cadastro. Já numa
    // sessão restaurada (ou com data vencida), o vazio é a expiração.
    const expirou = !loginNovo || sessaoVencida()
    await sair(expirou ? MSG_SESSAO_EXPIRADA : MSG_ACESSO_NAO_LIBERADO)
    return
  }

  if (!acessoLiberado(funcionario)) {
    await sair(MSG_ACESSO_NAO_LIBERADO)
    return
  }

  logado = true
  telaInicio(funcionario)
}

async function iniciar() {
  telaCarregando()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session?.user && sessaoVencida()) {
    await sair(MSG_SESSAO_EXPIRADA)
  } else if (session?.user) {
    await carregarFuncionario(session.user)
  } else {
    limparHoraLogin()
    telaLogin()
  }
}

iniciar()
