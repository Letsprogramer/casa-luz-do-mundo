// Gera ícones provisórios (fundo #2F5D8A com um "sol" branco) sem dependências.
// Uso: node scripts/gerar-icones.mjs
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const AZUL = [0x2f, 0x5d, 0x8a]
const BRANCO = [0xff, 0xff, 0xff]

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function png(size) {
  const c = size / 2
  const raio = size * 0.18 // círculo central
  const raioRaios = size * 0.3 // comprimento dos raios
  const larguraRaio = size * 0.035
  const rows = []
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3)
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c
      const dy = y + 0.5 - c
      const d = Math.hypot(dx, dy)
      let branco = d <= raio
      // 8 raios ao redor do círculo
      if (!branco && d > raio + size * 0.05 && d < raioRaios) {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4
          const dist = Math.abs(dx * Math.sin(a) - dy * Math.cos(a))
          const frente = dx * Math.cos(a) + dy * Math.sin(a)
          if (frente > 0 && dist < larguraRaio) branco = true
        }
      }
      const cor = branco ? BRANCO : AZUL
      row.set(cor, 1 + x * 3)
    }
    rows.push(row)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync('public/icons', { recursive: true })
for (const s of [192, 512]) writeFileSync(`public/icons/icon-${s}.png`, png(s))
writeFileSync('public/apple-touch-icon.png', png(180))
console.log('Ícones gerados em public/icons/')
