import {seed,parse,fixed,calc,units} from './engine.cjs'
const key='audit27.public.v1.'
const get=(k,f)=>JSON.parse(localStorage.getItem(key+k)||'null')??f
function put(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{throw Error('浏览器存储不可用或已满，请先导出备份')}}
const fail=message=>{throw Error(message)}
const library=()=>get('library',{v:1,list:seed})
function validateLib(list){
 if(!list.length||list.length>200||new Set(list.map(x=>x.id)).size!==list.length||list.some(x=>!x.id.trim()||!x.name.trim()||!units.includes(x.unit)||fixed(x.price)===null||fixed(x.cost)===null))fail('请检查编号、物料名称、单位与价格，编号不可重复')
 return list
}
function download(name,content){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export async function api(url,body?,filename?){
 const lib=library()
 if(url==='library'){
  if(!body)return lib
  if(body.v!==lib.v)fail('价格库已更新，请刷新')
  const v={v:lib.v+1,list:validateLib(body.list)};put('library',v);return v
 }
 if(url==='parse')return {mode:'单文件版 · 规则匹配',rows:parse(body.brief,lib.list,[]),options:[]}
 if(url==='save'){
  const d=structuredClone(body);d.key||=crypto.randomUUID()
  const all=get('versions',[])
  if((all.find(x=>x.d.key===d.key)?.d.rev||0)!==d.rev)fail('请先打开最新版本，或复制为新项目')
  d.rev++;all.unshift({d,at:new Date().toISOString()});put('versions',all);return {d}
 }
 if(url==='history')return get('versions',[]).map(({d,at})=>({id:d.key,title:d.title,client:d.client,rev:d.rev,at}))
 if(url.startsWith('history/'))return get('versions',[]).find(x=>url==='history/'+x.d.key+'/'+x.d.rev).d
 if(url==='import'){if(body.size>3000000)fail('文件超过 3 MB');return importSheet(await body.arrayBuffer())}
 if(url==='template'||url==='export')return download(filename,await makeSheet(url,body,lib))
 fail('未识别的操作')
}
declare const ExcelJS:any
const Excel=ExcelJS


const fields=['id','name','unit','price','cost','alias'],headers=['编码','物料名称','单位','未税单价','单位成本','关键词（用 | 分隔）']
function excelSheet(name){const book=new Excel.Workbook(),s=book.addWorksheet(name);return {book,s}}
async function file(book,s,res){
 s.columns.forEach((col,i)=>col.width=[18,38,12,16,16,22,16,16,18][i]||18)
 s.eachRow((row,i)=>{row.height=23;if(i===1){row.font={bold:true,color:{argb:'FFFFFFFF'}};row.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF143D36'}}}})
 return book.xlsx.writeBuffer()
}

async function importSheet(body){const book=new Excel.Workbook()
 try{await book.xlsx.load(body)}catch{fail('请使用有效的 xlsx 文件')}
 let s=book.worksheets[0]
 if(!s||s.rowCount>201||headers.some((h,i)=>s.getRow(1).getCell(i+1).text!==h))fail('请按价格库模板导入，最多 200 项')
 const list=[]
 s.eachRow((row,i)=>{if(i!==1)list.push(Object.fromEntries(fields.map((k,j)=>{let c=row.getCell(j+1);if(c.value&&typeof c.value==='object')fail('第 '+i+' 行存在公式或特殊格式，请粘贴为值');return [k,c.text.trim()]})))})
 return validateLib(list)}
async function makeSheet(url,d,lib){if(url==="template"){let {book,s}=excelSheet('内部价格库')
 s.addRow(headers);for(let x of lib.list)s.addRow(fields.map(k=>x[k]))
 return file(book,s)}
const r=calc(d)
if(!r.valid||r.issues.length)fail('请先解决全部待核项')
 let {book,s}=excelSheet('客户报价')
 s.addRow([d.title]);s.addRow(['客户',d.client,'版本',d.rev||'草案'])
 s.addRow(['点位编号','物料','单位','宽（米）','高（米）','数量','计价量','未税单价','小计（元）'])
 d.rows.forEach((x,i)=>s.addRow([x.id,x.name,x.unit,x.w,x.h,+x.q,+r.lines[i].qty,+x.price,r.lines[i].fee/100]))
 s.mergeCells('A1:I1'); s.views=[{state:'frozen',ySplit:3}];s.getRow(3).font={bold:true};s.getColumn(8).numFmt=s.getColumn(9).numFmt='#,##0.00'; s.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0};
 for(let a of [['未税',r.sub/100],['税额 '+d.rate+'%',r.tax/100],['含税总价',r.all/100],['人民币大写',r.upper],['报价说明',d.note]])s.addRow(a)
 for(let i=s.rowCount-4;i<=s.rowCount;i++){
 s.mergeCells(i,2,i,9);s.getCell(i,2).alignment={wrapText:true,vertical:'middle'}
 if(i<=s.rowCount-2)s.getCell(i,2).numFmt='#,##0.00'
}
s.lastRow.height=Math.min(400,24+18*Math.floor(d.note.length/52))
return file(book,s)}