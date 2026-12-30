// Genera il pacchetto Windows offline autonomo in BOTTO/BOTTO-Portable-Win64/
// Eseguibile senza installare Node.js separatamente sul PC della festa.
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const appRoot = resolve(__dirname, '..')
const bottoRoot = resolve(appRoot, '..')
const outDirName = (process.env.BOTTO_PORTABLE_OUT || '').trim() || 'BOTTO-Portable-Win64'
const outDir = resolve(bottoRoot, outDirName)
const outAppDir = join(outDir, 'app')
const outRuntimeDir = join(outDir, 'runtime')

const SERVER_RUNTIME_ROOTS = ['express', 'socket.io', 'qrcode', 'zod']
const REQUIRED_PARTY_ASSETS = [
  'atelier.webp',
  'bay.webp',
  'beach.webp',
  'carnival.webp',
  'cherry.webp',
  'chest.webp',
  'crown.webp',
  'diner.webp',
  'disco.webp',
  'farm.webp',
  'host.webp',
  'lemon.webp',
  'star.webp',
  'theatre.webp',
  'trophy.webp',
  'watermelon.webp',
]

function assertExists(p, label) {
  if (!existsSync(p)) {
    throw new Error(`Elemento richiesto mancante (${label}): ${p}`)
  }
}

function dirStats(dir) {
  let files = 0
  let bytes = 0
  if (!existsSync(dir)) return { files, bytes }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      const sub = dirStats(full)
      files += sub.files
      bytes += sub.bytes
    } else if (entry.isFile()) {
      files += 1
      bytes += statSync(full).size
    }
  }
  return { files, bytes }
}

function collectServerDependencyClosure(nodeModulesDir, rootPackages) {
  const visited = new Set()
  const queue = [...rootPackages]

  while (queue.length > 0) {
    const pkgName = queue.shift()
    if (!pkgName || visited.has(pkgName)) continue
    const pkgDir = join(nodeModulesDir, ...pkgName.split('/'))
    const pkgJsonPath = join(pkgDir, 'package.json')
    if (!existsSync(pkgJsonPath)) {
      // Dipendenza opzionale non installata sulla piattaforma corrente
      continue
    }
    visited.add(pkgName)
    const pkg = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
    const deps = {
      ...(pkg.dependencies ?? {}),
      ...(pkg.optionalDependencies ?? {}),
    }
    for (const depName of Object.keys(deps)) {
      if (!visited.has(depName)) {
        queue.push(depName)
      }
    }
    // Eventuali node_modules annidati vengono copiati insieme al pacchetto; scansiona anche le loro dipendenze hoisted
    const nestedDir = join(pkgDir, 'node_modules')
    if (existsSync(nestedDir)) {
      const scanNested = (base) => {
        for (const entry of readdirSync(base, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue
          const full = join(base, entry.name)
          if (entry.name.startsWith('@')) {
            scanNested(full)
            continue
          }
          const nestedPkgJson = join(full, 'package.json')
          if (existsSync(nestedPkgJson)) {
            const nestedPkg = JSON.parse(readFileSync(nestedPkgJson, 'utf8'))
            for (const depName of Object.keys({
              ...(nestedPkg.dependencies ?? {}),
              ...(nestedPkg.optionalDependencies ?? {}),
            })) {
              if (!visited.has(depName)) queue.push(depName)
            }
          }
        }
      }
      scanNested(nestedDir)
    }
  }

  return [...visited].sort()
}

function main() {
  if (process.platform !== 'win32') {
    throw new Error('Questo script impacchetta il runtime Windows portable (eseguire su Windows).')
  }

  assertExists(join(appRoot, 'dist/server/server/index.js'), 'server build')
  assertExists(join(appRoot, 'dist/public/tv.html'), 'client build TV')
  assertExists(join(appRoot, 'dist/public/index.html'), 'client build phone')
  assertExists(join(appRoot, 'dist/public/admin.html'), 'client build admin')
  assertExists(join(appRoot, 'assets/icons/prezzo-a.svg'), 'Logo A approvato')
  for (const fname of REQUIRED_PARTY_ASSETS) {
    assertExists(join(appRoot, 'assets/icons/party', fname), `T04.1 asset ${fname}`)
  }

  console.log('[BOTTO! Portable] Preparazione cartella pulita:', outDir)
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outRuntimeDir, { recursive: true })
  mkdirSync(join(outAppDir, 'tools'), { recursive: true })
  mkdirSync(join(outAppDir, 'data'), { recursive: true })

  // 1. Runtime Node.js 24 standalone (nessuna installazione richiesta sul PC della festa)
  const nodeExeDest = join(outRuntimeDir, 'node.exe')
  copyFileSync(process.execPath, nodeExeDest)

  // 2. Build compilata server + client
  cpSync(join(appRoot, 'dist'), join(outAppDir, 'dist'), { recursive: true })

  // 3. Asset statici (ricorsivi: include assets/icons/party/, Logo A, icone Piazza, demo fallback)
  cpSync(join(appRoot, 'assets'), join(outAppDir, 'assets'), { recursive: true })

  // 4. Contenuti offline (escludendo liste/appunti spoiler in song/)
  cpSync(join(appRoot, 'content'), join(outAppDir, 'content'), {
    recursive: true,
    filter: (src) => {
      const base = basename(src).toLowerCase()
      if (base === 'lista-per-amico.md' || base.endsWith('.md') || base.endsWith('.txt')) {
        return false
      }
      return true
    },
  })

  // 5. Launcher, controllo contenuti e package.json minimale di runtime
  copyFileSync(join(appRoot, 'tools/launcher.mjs'), join(outAppDir, 'tools/launcher.mjs'))
  copyFileSync(join(appRoot, 'tools/check-custom-content.mjs'), join(outAppDir, 'tools/check-custom-content.mjs'))

  // 5b. Cartella esterna contenuti-personali (modelli vuoti, esempi/, media/, LEGGIMI.txt)
  const srcCustomDir = join(bottoRoot, 'contenuti-personali')
  const dstCustomDir = join(outDir, 'contenuti-personali')
  if (existsSync(srcCustomDir)) {
    cpSync(srcCustomDir, dstCustomDir, { recursive: true })
  } else {
    mkdirSync(join(dstCustomDir, 'media'), { recursive: true })
    mkdirSync(join(dstCustomDir, 'esempi'), { recursive: true })
  }

  const sourcePkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8'))
  const runtimePkg = {
    name: sourcePkg.name,
    version: sourcePkg.version,
    private: true,
    type: 'module',
    description: sourcePkg.description,
    engines: sourcePkg.engines,
    scripts: {
      party: 'node dist/server/server/index.js',
      'check:custom': 'node tools/check-custom-content.mjs',
    },
  }
  writeFileSync(join(outAppDir, 'package.json'), JSON.stringify(runtimePkg, null, 2) + '\n', 'utf8')

  // 6. Dipendenze npm di solo runtime server (esclusi devDependencies, vite, typescript, three già bundlati)
  const srcNodeModules = join(appRoot, 'node_modules')
  const dstNodeModules = join(outAppDir, 'node_modules')
  mkdirSync(dstNodeModules, { recursive: true })
  const closure = collectServerDependencyClosure(srcNodeModules, SERVER_RUNTIME_ROOTS)
  for (const pkgName of closure) {
    const parts = pkgName.split('/')
    const srcPkgDir = join(srcNodeModules, ...parts)
    const dstPkgDir = join(dstNodeModules, ...parts)
    mkdirSync(dirname(dstPkgDir), { recursive: true })
    cpSync(srcPkgDir, dstPkgDir, { recursive: true })
  }

  // 7. Launcher Windows portatili (non usano mai `where node` né PATH di sistema)
  const avviaBat = [
    '@echo off',
    'title BOTTO! - Server festa locale offline (NON chiudere durante la partita)',
    'set "NODE_EXE=%~dp0runtime\\node.exe"',
    'if not exist "%NODE_EXE%" (',
    '  echo [ERRORE] Runtime locale non trovato: %NODE_EXE%',
    '  pause',
    '  exit /b 1',
    ')',
    'cd /d "%~dp0app"',
    '"%NODE_EXE%" tools\\launcher.mjs',
    'if errorlevel 1 pause',
    '',
  ].join('\r\n')
  writeFileSync(join(outDir, 'Avvia-BOTTO.bat'), avviaBat, 'utf8')

  const checkCustomBat = [
    '@echo off',
    'title BOTTO! - Controlla contenuti personali',
    'set "NODE_EXE=%~dp0runtime\\node.exe"',
    'if not exist "%NODE_EXE%" (',
    '  echo [ERRORE] Runtime locale non trovato: %NODE_EXE%',
    '  pause',
    '  exit /b 1',
    ')',
    'cd /d "%~dp0app"',
    '"%NODE_EXE%" tools\\check-custom-content.mjs',
    'echo.',
    'pause',
    '',
  ].join('\r\n')
  writeFileSync(join(outDir, 'Controlla-Contenuti.bat'), checkCustomBat, 'utf8')

  const firewallBat = [
    '@echo off',
    'setlocal',
    'title BOTTO! - Configurazione Firewall Windows (LAN offline)',
    'echo ========================================================',
    'echo   BOTTO! · Regola Firewall Windows per Wi-Fi locale',
    'echo ========================================================',
    'echo.',
    'echo Apre la porta TCP 3000 e autorizza il runtime portatile',
    'echo SOLO sul profilo di rete Privata (Wi-Fi di casa/festa).',
    'echo.',
    'net session >nul 2>&1',
    'if %errorlevel% neq 0 (',
    '  echo Richiesta permessi Amministratore (UAC) in corso...',
    '  powershell -NoProfile -Command "Start-Process -FilePath \'%~f0\' -Verb RunAs"',
    '  exit /b 0',
    ')',
    'set "NODE_EXE=%~dp0runtime\\node.exe"',
    'netsh advfirewall firewall delete rule name="BOTTO! Party Server (TCP 3000)" >nul 2>&1',
    'netsh advfirewall firewall delete rule name="BOTTO! Portable Runtime" >nul 2>&1',
    'netsh advfirewall firewall add rule name="BOTTO! Party Server (TCP 3000)" dir=in action=allow protocol=TCP localport=3000 profile=private,domain enable=yes >nul 2>&1',
    'if exist "%NODE_EXE%" netsh advfirewall firewall add rule name="BOTTO! Portable Runtime" dir=in action=allow program="%NODE_EXE%" profile=private,domain enable=yes >nul 2>&1',
    'if %errorlevel% equ 0 (',
    '  echo [OK] Regole Firewall create con successo!',
    '  echo      I telefoni sullo stesso Wi-Fi ora possono aprire il QR di BOTTO!.',
    ') else (',
    '  echo [ERRORE] Impossibile creare le regole Firewall.',
    ')',
    'echo.',
    'pause',
    '',
  ].join('\r\n')
  writeFileSync(join(outDir, 'Configura-Firewall-BOTTO.bat'), firewallBat, 'utf8')

  if (existsSync(join(bottoRoot, 'GUIDA-SERATA.md'))) {
    copyFileSync(join(bottoRoot, 'GUIDA-SERATA.md'), join(outDir, 'GUIDA-SERATA.md'))
  }

  const readmeTxt = [
    'BOTTO! · Pacchetto Windows Portatile Offline (64-bit)',
    '=====================================================',
    '',
    'Non serve installare Node.js ne\' avere connessione Internet.',
    '',
    '1. Copia l\'intera cartella BOTTO-Portable-Win64 sul PC Windows 10/11 collegato alla TV.',
    '2. Solo la prima volta su quel PC: doppio clic su Configura-Firewall-BOTTO.bat',
    '   (apre la porta TCP 3000 solo sulla rete Wi-Fi Privata).',
    '3. Doppio clic su Avvia-BOTTO.bat: parte il server locale offline con il runtime',
    '   incluso in runtime\\node.exe e si apre la schermata TV nel browser.',
    '',
    'I salvataggi, backup SQLite e il Ricordo della Serata vengono creati dentro app\\data\\.',
    'I tuoi contenuti personali (domande e foto aggiunte senza ricompilare) vanno in contenuti-personali\\.',
    'Per verificarli prima della festa fai doppio clic su Controlla-Contenuti.bat.',
    '',
    'SALVAGUARDIA AGGIORNAMENTI:',
    'Quando aggiorni BOTTO-Portable-Win64 a una nuova versione, NON sovrascrivere',
    'le tue cartelle contenuti-personali\\ e app\\data\\: conservale intatte.',
    'Per istruzioni complete durante la festa leggi GUIDA-SERATA.md.',
    '',
  ].join('\r\n')
  writeFileSync(join(outDir, 'LEGGIMI-PORTATILE.txt'), readmeTxt, 'utf8')

  // 8. Verifica post-impacchettamento (inclusi tutti i 15 WebP di app/assets/icons/party/ e assenza spoiler)
  for (const fname of REQUIRED_PARTY_ASSETS) {
    assertExists(join(outAppDir, 'assets/icons/party', fname), `output party asset ${fname}`)
  }
  assertExists(join(outAppDir, 'assets/icons/prezzo-a.svg'), 'output Logo A')
  assertExists(nodeExeDest, 'output runtime/node.exe')
  if (existsSync(join(outAppDir, 'content/song/LISTA-PER-AMICO.md'))) {
    throw new Error('File spoiler trovato nel pacchetto portatile!')
  }

  const runtimeBytes = statSync(nodeExeDest).size
  const distStats = dirStats(join(outAppDir, 'dist'))
  const assetsStats = dirStats(join(outAppDir, 'assets'))
  const partyAssetsStats = dirStats(join(outAppDir, 'assets/icons/party'))
  const contentStats = dirStats(join(outAppDir, 'content'))
  const nmStats = dirStats(dstNodeModules)
  const totalStats = dirStats(outDir)

  const mb = (b) => `${(b / 1024 / 1024).toFixed(2)} MB`
  console.log('=== BOTTO-Portable-Win64 pronto ===')
  console.log(`  Runtime Node (${process.version}): ${mb(runtimeBytes)}`)
  console.log(`  Build dist/: ${distStats.files} file (${mb(distStats.bytes)})`)
  console.log(`  Asset totali: ${assetsStats.files} file (${mb(assetsStats.bytes)}) | icons/party/: ${partyAssetsStats.files} WebP (${mb(partyAssetsStats.bytes)})`)
  console.log(`  Contenuti offline: ${contentStats.files} file (${mb(contentStats.bytes)})`)
  console.log(`  Dipendenze runtime server: ${closure.length} pacchetti (${nmStats.files} file, ${mb(nmStats.bytes)})`)
  console.log(`  Totale pacchetto: ${totalStats.files} file (${mb(totalStats.bytes)})`)
}

main()
