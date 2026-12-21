import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: 'localhost',
    port: 5173,
    // 预览时把项目内 data 目录暴露为 /data/，方便浏览器模式读取 news.md
    fs: { allow: ['.', './data'] },
  },
})
