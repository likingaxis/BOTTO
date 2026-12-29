import { networkInterfaces } from 'node:os'
import QRCode from 'qrcode'

export interface LanInfo {
  lanIp: string
  lanUrl: string
  localUrl: string
}

function isVirtualAdapterName(name: string): boolean {
  const lower = name.toLowerCase()
  return (
    lower.includes('vethernet') ||
    lower.includes('wsl') ||
    lower.includes('hyper-v') ||
    lower.includes('virtualbox') ||
    lower.includes('vmware') ||
    lower.includes('docker') ||
    lower.includes('loopback') ||
    lower.includes('tailscale') ||
    lower.includes('zerotier')
  )
}

function isPrivateLanIpv4(address: string): boolean {
  if (address.startsWith('192.168.')) return true
  if (address.startsWith('10.')) return true
  const parts = address.split('.').map(Number)
  if (parts[0] === 172 && parts[1] !== undefined && parts[1] >= 16 && parts[1] <= 31) {
    return true
  }
  return false
}

export function detectLanInfo(port: number): LanInfo {
  const ifaces = networkInterfaces()
  const candidates: { address: string, score: number }[] = []

  for (const [name, entries] of Object.entries(ifaces)) {
    if (!entries) continue
    for (const entry of entries) {
      if (entry.family !== 'IPv4' || entry.internal) continue
      let score = 0
      if (isPrivateLanIpv4(entry.address)) score += 10
      if (entry.address.startsWith('192.168.')) score += 5
      if (name.toLowerCase().includes('wi-fi') || name.toLowerCase().includes('wifi') || name.toLowerCase().includes('ethernet')) {
        score += 4
      }
      if (isVirtualAdapterName(name)) score -= 20
      candidates.push({ address: entry.address, score })
    }
  }

  candidates.sort((a, b) => b.score - a.score)
  const lanIp = candidates[0]?.address ?? '127.0.0.1'
  return {
    lanIp,
    lanUrl: `http://${lanIp}:${port}`,
    localUrl: `http://127.0.0.1:${port}`,
  }
}

export async function generateQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: 'svg',
    margin: 2,
    width: 280,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#16314D',
      light: '#FFFFFF',
    },
  })
}
