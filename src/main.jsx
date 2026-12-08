import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { locate, notifyHighRisk, takePhoto } from './native'
import { listTrees, saveTree, supabase } from './supabase'
import './style.css'

function Login() {
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const credentials = { email: form.get('email').trim(), password: form.get('password') }
    setBusy(true)
    setMessage('')
    try {
      const { data, error } = register
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials)
      if (error) throw error
      if (!data.session) {
        setRegister(false)
        setMessage('Confira seu e-mail para confirmar o cadastro e depois entre.')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return <main className="mx-auto grid min-h-dvh max-w-md content-center gap-5 px-5 py-10">
    <div>
      <p className="eyebrow">Censo arbóreo</p>
      <h1>TreeWatch Urbano</h1>
      <p className="muted">Vistorias de árvores urbanas com foto e localização.</p>
    </div>
    <form className="panel grid gap-4" onSubmit={submit}>
      <h2>{register ? 'Crie sua conta' : 'Entre na sua conta'}</h2>
      <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
      <label>Senha<input name="password" type="password" minLength={6} required
        autoComplete={register ? 'new-password' : 'current-password'} /></label>
      {message && <p role="status">{message}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Aguarde…' : register ? 'Cadastrar' : 'Entrar'}</button>
      <button type="button" className="secondary" disabled={busy} onClick={() => {
        setRegister(!register)
        setMessage('')
      }}>{register ? 'Voltar para o login' : 'Criar conta'}</button>
    </form>
  </main>
}

function Registry({ user }) {
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState('')
  const [coords, setCoords] = useState(null)
  const [trees, setTrees] = useState(null)
  const [listError, setListError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState(null)
  const native = Capacitor.isNativePlatform()

  async function refresh() {
    try {
      setListError('')
      setTrees(await listTrees())
    } catch (error) {
      setListError(error.message)
    }
  }

  useEffect(() => { void refresh() }, [])
  useEffect(() => {
    const url = photo ? URL.createObjectURL(photo) : ''
    setPreview(url)
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [photo])

  async function run(action) {
    setBusy(true)
    setStatus('')
    try {
      await action()
    } catch (error) {
      setStatus(error.message || 'A operação falhou. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  function acceptPhoto(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10485760) {
      throw new Error('Selecione uma foto JPEG, PNG ou WebP de até 10 MB.')
    }
    setPhoto(file)
  }

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (!photo || !coords) {
      setStatus('Adicione a foto e capture a localização antes de salvar.')
      return
    }

    const values = new FormData(form)
    const record = draft ?? {
      id: crypto.randomUUID(),
      fields: {
        especie_popular: values.get('especie').trim(),
        risco_queda: values.get('risco'),
        inclinacao_graus: values.get('inclinacao') === '' ? null : Number(values.get('inclinacao')),
        contato_rede_eletrica: values.has('contato'),
      },
    }
    if (!record.fields.especie_popular) {
      setStatus('Informe o nome popular da espécie.')
      return
    }

    setDraft(record)
    await run(async () => {
      await saveTree(user.id, record.id, record.fields, photo, coords)
      form.reset()
      setDraft(null)
      setPhoto(null)
      setCoords(null)
      const highRisk = record.fields.risco_queda === 'Alto'
      setStatus(highRisk
        ? 'Vistoria salva. Abra o protocolo de poda preventiva com a equipe responsável.'
        : 'Vistoria salva na nuvem.')
      if (highRisk && native) {
        const sent = await notifyHighRisk().catch(() => false)
        if (!sent) setStatus('Vistoria salva. A notificação local está indisponível. Abra o protocolo com a equipe responsável.')
      }
      await refresh()
    })
  }

  return <>
    <header className="site-header">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <strong>TreeWatch Urbano</strong>
        <button className="secondary" disabled={busy} onClick={() => run(async () => {
          const { error } = await supabase.auth.signOut()
          if (error) throw error
        })}>Sair</button>
      </div>
    </header>
    <main className="mx-auto grid max-w-6xl gap-7 px-5 py-8">
      <div>
        <p className="eyebrow">Censo arbóreo</p>
        <h1>Vistorias de campo</h1>
        <p className="muted">Registre a espécie, o risco de queda e a evidência da vistoria.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form className="panel grid gap-4" onSubmit={submit}>
          <h2>Nova vistoria</h2>
          <fieldset disabled={busy || Boolean(draft)} className="grid gap-4">
            <label>Nome popular da espécie<input name="especie" placeholder="Ex. Ipê-amarelo" maxLength={120} required /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>Risco de queda<select name="risco" defaultValue="Baixo">
                <option>Baixo</option><option>Médio</option><option>Alto</option>
              </select></label>
              <label>Inclinação do tronco (°)<input name="inclinacao" type="number" min="0" max="90" step="0.1" placeholder="Opcional" /></label>
            </div>
            <label className="flex items-center gap-2"><input name="contato" type="checkbox" /> Contato com a rede elétrica</label>
            {native ? <button type="button" className="secondary" onClick={() => run(async () => acceptPhoto(await takePhoto()))}>
              {photo ? 'Refazer foto' : 'Abrir câmera'}
            </button> : <label>Foto da árvore<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
              onChange={event => {
                const file = event.currentTarget.files[0]
                if (file) void run(() => acceptPhoto(file))
              }} /></label>}
            {preview && <img className="photo" src={preview} alt="Prévia da árvore vistoriada" />}
            <button type="button" className="secondary" onClick={() => run(async () => setCoords(await locate()))}>
              {coords ? 'Atualizar localização' : 'Capturar localização'}
            </button>
            {coords && <p className="muted">GPS {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)} · precisão de {Math.round(coords.accuracy)} m</p>}
          </fieldset>
          <button className="primary" disabled={busy}>{busy ? 'Processando…' : draft ? 'Tentar sincronizar novamente' : 'Salvar vistoria'}</button>
          {status && <p role="status">{status}</p>}
        </form>
        <section className="panel grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2>Minhas vistorias</h2>
            <button type="button" className="secondary" disabled={busy} onClick={() => run(refresh)}>Atualizar</button>
          </div>
          {listError && <p role="alert">{listError}</p>}
          {!trees && !listError && <p className="muted">Carregando vistorias…</p>}
          {trees?.length === 0 && <p className="muted">Você ainda não registrou vistorias.</p>}
          {trees?.map(tree => <article key={tree.id} className="entry grid gap-2">
            {tree.preview && <img className="photo" loading="lazy" src={tree.preview} alt={tree.especie_popular} />}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3>{tree.especie_popular}</h3>
              <span className={'risk ' + (tree.risco_queda === 'Alto' ? 'high' : '')}>Risco {tree.risco_queda.toLowerCase()}</span>
            </div>
            <p className="muted">GPS {tree.latitude.toFixed(5)}, {tree.longitude.toFixed(5)}</p>
            {tree.inclinacao_graus !== null && <p>Inclinação de {tree.inclinacao_graus}°</p>}
            {tree.contato_rede_eletrica && <p>Contato com a rede elétrica</p>}
          </article>)}
        </section>
      </div>
    </main>
  </>
}

function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => subscription.unsubscribe()
  }, [])

  if (!supabase) return <main className="panel mx-auto mt-12 max-w-md">
    <h1>TreeWatch Urbano</h1>
    <p>Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env e reinicie o aplicativo.</p>
  </main>
  if (session === undefined) return <p role="status" className="p-6">Carregando sessão…</p>
  return session ? <Registry key={session.user.id} user={session.user} /> : <Login />
}

createRoot(document.getElementById('root')).render(<App />)
