/**
 * 빌드 시 Chrome Extension 아이콘 PNG 파일을 생성합니다.
 * node scripts/gen-icons.js
 */
const { createCanvas } = require('canvas')
const fs = require('fs')
const path = require('path')

const iconsDir = path.join(__dirname, '../extension/icons')
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true })

const sizes = [16, 48, 128]

for (const size of sizes) {
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')

  // Background circle
  ctx.fillStyle = '#7c6af7'
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  ctx.fill()

  // "F" letter
  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${Math.floor(size * 0.6)}px Arial`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('F', size / 2, size / 2)

  const buf = canvas.toBuffer('image/png')
  fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), buf)
  console.log(`Generated icon${size}.png`)
}
