const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, 'dist')
const types = {'.css':'text/css','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.html':'text/html; charset=utf-8'}
http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost')
  const filename = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname)
  if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type',types[path.extname(filename)] || 'application/octet-stream')
  fs.createReadStream(filename).pipe(res)
}).listen(4393,'127.0.0.1',()=>console.log('http://127.0.0.1:4393'))
