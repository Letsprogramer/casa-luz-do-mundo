import './style.css'
import { supabase } from './supabase.js'

const app = document.querySelector('#app')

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

    await carregarFuncionario(data.user)
  })
}

function telaInicio(funcionario) {
  app.innerHTML = `
    <section class="card">
      <h1>Olá, ${escapar(funcionario.nome)} · perfil ${escapar(funcionario.perfil)}</h1>
      <button type="button" class="secundario" id="btn-sair">Sair</button>
    </section>
  `
  document.querySelector('#btn-sair').addEventListener('click', async () => {
    await supabase.auth.signOut()
    telaLogin()
  })
}

async function carregarFuncionario(user) {
  telaCarregando()

  const { data: funcionario, error } = await supabase
    .from('funcionario')
    .select('nome, perfil, acesso_ativo')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error(error)
    await supabase.auth.signOut()
    telaLogin('Não foi possível verificar seu acesso. Tente novamente.')
    return
  }

  if (!funcionario || funcionario.acesso_ativo === false) {
    await supabase.auth.signOut()
    telaLogin('Acesso não liberado')
    return
  }

  telaInicio(funcionario)
}

async function iniciar() {
  telaCarregando()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session?.user) {
    await carregarFuncionario(session.user)
  } else {
    telaLogin()
  }
}

iniciar()
