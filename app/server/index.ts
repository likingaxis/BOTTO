import { createBottoServer } from './app.js'

async function main(): Promise<void> {
  const port = Number(process.env.PORT ?? 3000)
  const pairingCode = process.env.BOTTO_ADMIN_CODE || undefined
  const dbPath = process.env.BOTTO_DB_PATH || undefined

  const useRealContent = process.env.BOTTO_DEMO_ONLY !== '1'

  const server = await createBottoServer({
    port,
    pairingCode,
    dbPath,
    useRealContent,
  })

  console.log('\n====================================================')
  console.log('  BOTTO! · Server locale avviato (7 giochi + intermezzi)')
  console.log('====================================================')
  console.log(`  TV (PC):          ${server.localUrl}/tv`)
  console.log(`  Telefoni (LAN):   ${server.lanUrl}/`)
  console.log(`  Regia privata:    ${server.lanUrl}/admin`)
  console.log(`  Codice regia PC:  ${server.pairingCode}  (NON mostrare sulla TV)`)
  console.log('====================================================\n')

  const shutdown = async () => {
    console.log('\nChiusura server BOTTO!...')
    await server.close()
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((err) => {
  console.error('Errore avvio server BOTTO!:', err)
  process.exit(1)
})
