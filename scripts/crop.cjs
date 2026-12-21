// 开发期工具：按比例裁剪 preview.png 并放大，便于检查单个模块细节
const { app, nativeImage } = require('electron')
const fs = require('fs')
const path = require('path')

app.whenReady().then(() => {
  const src = path.join(__dirname, '..', process.env.CROP_SRC || 'preview.png')
  const img = nativeImage.createFromPath(src)
  const { width, height } = img.getSize()
  // 比例坐标（相对整图），可通过环境变量覆盖
  const x0 = parseFloat(process.env.CROP_X || '0.56')
  const y0 = parseFloat(process.env.CROP_Y || '0.40')
  const w0 = parseFloat(process.env.CROP_W || '0.20')
  const h0 = parseFloat(process.env.CROP_H || '0.42')
  const rect = {
    x: Math.round(width * x0),
    y: Math.round(height * y0),
    width: Math.round(width * w0),
    height: Math.round(height * h0),
  }
  const crop = img.crop(rect)
  const outW = Math.min(1400, rect.width * 2)
  const resized = crop.resize({ width: outW })
  const out = path.join(__dirname, '../preview-crop.png')
  fs.writeFileSync(out, resized.toPNG())
  console.log('CROP_SAVED:', out, JSON.stringify(rect), '->', resized.getSize())
  app.exit(0)
})
