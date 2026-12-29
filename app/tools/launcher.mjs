import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const port = Number(process.env.PORT ?? 3000)
const healthUrl = `http://127.0.0.1:${port}/api/health`
const tvUrl = `http://127.0.0.1:${port}/tv`

async function isServerAlreadyRunning() {
  try {
    const res = await fetch(healthUrl, { signal: AbortSignal.timeout(1200) })
    return res.ok
  } catch {
    return false
  }
}

function openBrowser(url) {
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref()
  } else if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref()
  } else {
    spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref()
  }
}

async function waitForHealth(timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await isServerAlreadyRunning()) return true
    await new Promise((r) => setTimeout(r, 250))
  }
  return false
}

async function main() {
  // Una seconda apertura riporta alla sessione attiva senza duplicare il server
  if (await isServerAlreadyRunning()) {
    console.log(`[BOTTO!] Server già attivo sulla porta ${port}. Apro la TV: ${tvUrl}`)
    openBrowser(tvUrl)
    return
  }

  const serverEntry = resolve(appRoot, 'dist/server/server/index.js')
  const publicEntry = resolve(appRoot, 'dist/public/tv.html')
  if (!existsSync(serverEntry) || !existsSync(publicEntry)) {
    console.error('[BOTTO!] Build compilata non trovata. Esegui prima `npm run build` in BOTTO/app/.')
    process.exit(1)
  }

  console.log('[BOTTO!] Avvio server locale offline...')
  const child = spawn(process.execPath, [serverEntry], {
    cwd: appRoot,
    env: { ...process.env, PORT: String(port) },
    stdio: 'inherit',
  })

  const ready = await waitForHealth()
  if (ready) {
    console.log(`[BOTTO!] Pronto! Apertura automatica di ${tvUrl}`)
    openBrowser(tvUrl)
  } else {
    console.error('[BOTTO!] Il server non ha risposto su /api/health entro 10 secondi.')
  }

  child.on('exit', (code) => {
    process.exit(code ?? 0)
  })
}

main().catch((err) => {
  console.error('[BOTTO!] Errore launcher:', err)
  process.exit(1)
})
