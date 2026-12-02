// Gera os ícones do PWA e a logo recortada a partir de public/logo-casa.png.
// Uso: node scripts/gerar-icones.mjs   (rode de novo quando a logo for trocada)
//
// O que faz:
//  1. Lê o PNG (sem dependências: só zlib do Node).
//  2. Acha a área desenhada (casa + coração + mãos) ignorando o branco em volta.
//  3. Faz um recorte quadrado centralizado nessa área, com fundo branco e margem.
//  4. Redimensiona para cada tamanho e salva.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { inflateSync, deflateSync } from 'node:zlib'

const ORIGEM = 'public/logo-casa.png'

const SAIDAS = [
  // margem = fração do lado do quadrado reservada em cada borda
  { arquivo: 'public/icons/icon-192.png', lado: 192, margem: 0.1 },
  { arquivo: 'public/icons/icon-512.png', lado: 512, margem: 0.1 },
  // maskable: Android pode recortar em círculo; o desenho precisa caber nos 80% centrais
  { arquivo: 'public/icons/icon-512-maskable.png', lado: 512, margem: 0.2 },
  { arquivo: 'public/apple-touch-icon.png', lado: 180, margem: 0.1 },
  { arquivo: 'public/favicon-32.png', lado: 32, margem: 0.04 },
  // versão usada nas telas do app (login e cabeçalho)
  { arquivo: 'public/logo-casa-recorte.png', lado: 256, margem: 0.03 },
]

// Pixel conta como "desenho" se algum canal ficar abaixo disto (o resto é fundo branco).
const LIMIAR_BRANCO = 225
// Linhas/colunas com menos pixels que isto são ignoradas (ruído de compressão).
const MIN_PIXELS = 2

// ---------- PNG: leitura ----------
function lerPng(buf) {
  const assinatura = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (!assinatura.every((b, i) => buf[i] === b)) throw new Error(`${ORIGEM} não é um PNG válido`)

  let pos = 8
  let largura, altura, profundidade, tipoCor, entrelacado
  const idat = []
  while (pos < buf.length) {
    const tam = buf.readUInt32BE(pos)
    const tipo = buf.toString('ascii', pos + 4, pos + 8)
    const dados = buf.subarray(pos + 8, pos + 8 + tam)
    if (tipo === 'IHDR') {
      largura = dados.readUInt32BE(0)
      altura = dados.readUInt32BE(4)
      profundidade = dados[8]
      tipoCor = dados[9]
      entrelacado = dados[12]
    } else if (tipo === 'IDAT') idat.push(dados)
    else if (tipo === 'IEND') break
    pos += 12 + tam
  }

  const canais = { 0: 1, 2: 3, 4: 2, 6: 4 }[tipoCor]
  if (profundidade !== 8 || !canais || entrelacado) {
    throw new Error(
      'Formato de PNG não suportado (use PNG 8 bits RGB/RGBA/cinza, não entrelaçado). ' +
        'Dica: abra a logo num editor e exporte de novo como PNG comum.',
    )
  }

  const bruto = inflateSync(Buffer.concat(idat))
  const linha = largura * canais
  const px = Buffer.alloc(largura * altura * canais)
  let anterior = Buffer.alloc(linha)

  for (let y = 0; y < altura; y++) {
    const filtro = bruto[y * (linha + 1)]
    const ent = bruto.subarray(y * (linha + 1) + 1, (y + 1) * (linha + 1))
    const sai = px.subarray(y * linha, (y + 1) * linha)
    for (let i = 0; i < linha; i++) {
      const a = i >= canais ? sai[i - canais] : 0
      const b = anterior[i]
      const c = i >= canais ? anterior[i - canais] : 0
      let v = ent[i]
      if (filtro === 1) v += a
      else if (filtro === 2) v += b
      else if (filtro === 3) v += (a + b) >> 1
      else if (filtro === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      sai[i] = v & 0xff
    }
    anterior = sai
  }

  // Normaliza para RGB, compondo a transparência sobre branco.
  const rgb = new Float32Array(largura * altura * 3)
  for (let i = 0; i < largura * altura; i++) {
    const o = i * canais
    let r, g, b, alfa = 255
    if (canais <= 2) { r = g = b = px[o]; if (canais === 2) alfa = px[o + 1] }
    else { r = px[o]; g = px[o + 1]; b = px[o + 2]; if (canais === 4) alfa = px[o + 3] }
    const k = alfa / 255
    rgb[i * 3] = r * k + 255 * (1 - k)
    rgb[i * 3 + 1] = g * k + 255 * (1 - k)
    rgb[i * 3 + 2] = b * k + 255 * (1 - k)
  }
  return { largura, altura, rgb }
}

// ---------- PNG: escrita ----------
const tabelaCrc = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = tabelaCrc[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function bloco(tipo, dados) {
  const tam = Buffer.alloc(4)
  tam.writeUInt32BE(dados.length)
  const td = Buffer.concat([Buffer.from(tipo), dados])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([tam, td, crc])
}
function escreverPng(lado, rgb) {
  const linhas = []
  for (let y = 0; y < lado; y++) {
    const l = Buffer.alloc(1 + lado * 3)
    for (let x = 0; x < lado * 3; x++) l[1 + x] = Math.round(rgb[y * lado * 3 + x])
    linhas.push(l)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(lado, 0)
  ihdr.writeUInt32BE(lado, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr),
    bloco('IDAT', deflateSync(Buffer.concat(linhas), { level: 9 })),
    bloco('IEND', Buffer.alloc(0)),
  ])
}

// ---------- Recorte ----------
function areaDesenhada({ largura, altura, rgb }) {
  const linhas = new Array(altura).fill(0)
  const colunas = new Array(largura).fill(0)
  for (let y = 0; y < altura; y++)
    for (let x = 0; x < largura; x++) {
      const i = (y * largura + x) * 3
      if (Math.min(rgb[i], rgb[i + 1], rgb[i + 2]) < LIMIAR_BRANCO) { linhas[y]++; colunas[x]++ }
    }
  const primeiro = (arr) => arr.findIndex((n) => n >= MIN_PIXELS)
  const ultimo = (arr) => arr.length - 1 - [...arr].reverse().findIndex((n) => n >= MIN_PIXELS)
  const x0 = primeiro(colunas), x1 = ultimo(colunas)
  const y0 = primeiro(linhas), y1 = ultimo(linhas)
  if (x0 < 0 || y0 < 0) throw new Error('A logo parece estar toda em branco.')
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 }
}

// Amostra com interpolação bilinear; fora da imagem é branco.
function amostra(img, x, y, canal) {
  const { largura, altura, rgb } = img
  const xa = Math.floor(x), ya = Math.floor(y)
  const fx = x - xa, fy = y - ya
  const pega = (px, py) =>
    px < 0 || py < 0 || px >= largura || py >= altura ? 255 : rgb[(py * largura + px) * 3 + canal]
  return (
    pega(xa, ya) * (1 - fx) * (1 - fy) +
    pega(xa + 1, ya) * fx * (1 - fy) +
    pega(xa, ya + 1) * (1 - fx) * fy +
    pega(xa + 1, ya + 1) * fx * fy
  )
}

function gerar(img, area, lado, margem) {
  const larguraArea = area.x1 - area.x0
  const alturaArea = area.y1 - area.y0
  const ladoConteudo = Math.max(larguraArea, alturaArea)
  // lado do quadrado na imagem de origem, já com a margem
  const ladoOrigem = ladoConteudo / (1 - 2 * margem)
  const cx = (area.x0 + area.x1) / 2
  const cy = (area.y0 + area.y1) / 2
  const escala = ladoOrigem / lado
  // superamostragem para reduzir sem serrilhado
  const n = Math.max(1, Math.ceil(escala * 1.5))

  const saida = new Float32Array(lado * lado * 3)
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++)
      for (let c = 0; c < 3; c++) {
        let soma = 0
        for (let sy = 0; sy < n; sy++)
          for (let sx = 0; sx < n; sx++) {
            const ox = cx - ladoOrigem / 2 + (x + (sx + 0.5) / n) * escala - 0.5
            const oy = cy - ladoOrigem / 2 + (y + (sy + 0.5) / n) * escala - 0.5
            soma += amostra(img, ox, oy, c)
          }
        saida[(y * lado + x) * 3 + c] = soma / (n * n)
      }
  return escreverPng(lado, saida)
}

// ---------- Execução ----------
const img = lerPng(readFileSync(ORIGEM))
const area = areaDesenhada(img)
console.log(
  `Logo ${img.largura}×${img.altura}; área desenhada: ` +
    `${area.x1 - area.x0}×${area.y1 - area.y0} em (${area.x0}, ${area.y0})`,
)

mkdirSync('public/icons', { recursive: true })
for (const { arquivo, lado, margem } of SAIDAS) {
  writeFileSync(arquivo, gerar(img, area, lado, margem))
  console.log(`  ${arquivo} (${lado}×${lado})`)
}
