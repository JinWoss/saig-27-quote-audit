const fs=require('node:fs'),es=require('esbuild')
const out=es.buildSync({entryPoints:['main.tsx'],bundle:true,minify:true,write:false,outfile:'app.js',legalComments:'inline',nodePaths:(process.env.NODE_PATH||'').split(require('path').delimiter).filter(Boolean)})
const css=out.outputFiles.find(f=>f.path.endsWith('.css')).text
const js=fs.readFileSync(require.resolve('exceljs/dist/exceljs.min.js'),'utf8').replace(/\/\/# sourceMappingURL=.*/g,'')+'\n;'+out.outputFiles.find(f=>f.path.endsWith('.js')).text
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>核单台 · 物料报价复核</title><style>'+css+'</style></head><body><div id="app"></div><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>'
fs.writeFileSync('index.html',html)