import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers,PanelsTopLeft,LibraryBig,History,Plus,Save,FileDown,Printer,Trash2,CheckCircle2,Sparkles,ShieldCheck,ArrowRight,RefreshCcw,X,ChevronDown,Upload,Power,Files,FileText,ScanLine} from 'lucide-react'
import {calc,blank,units} from './engine.cjs'
import './ui.css'
const money=(n:number)=>'¥ '+(n/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const empty=()=>({...blank(),title:'新建项目',client:'',note:'',base:[],rows:[]})
import {api} from './storage'
function App(){
 const [d,set]=useState(blank),[lib,L]=useState({list:[],v:0}),[edit,E]=useState(null),[hist,H]=useState([]),[view,V]=useState(0),[base,B]=useState(false),[msg,M]=useState(''),[modal,P]=useState(''),[brief,T]=useState(''),[suggest,S]=useState(null),[busy,W]=useState(false),[dirty,D]=useState(false),[internal,I]=useState(false),[undo,U]=useState(null)
 const timer=useRef(null)
 function toast(m){M(m);clearTimeout(timer.current);timer.current=setTimeout(()=>M(''),4200)}
 const run=async f=>{try{await f()}catch(e){toast(e.message)}}
 useEffect(()=>{run(async()=>L(await api('library')))},[])
 useEffect(()=>{let f=e=>{if(dirty||edit){e.preventDefault();e.returnValue=true}};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f)},[dirty,edit])
 const r=calc(d),ok=!!d.title.trim()&&r.valid&&!r.issues.length,rows=base?d.base:d.rows,ls=edit||lib.list
 const upd=a=>{D(true);set({...d,...a})}
 function reset(a){set(a);D(false);B(false);U(null);V(0);P('')}
 function safe(){return !dirty||confirm('当前改动尚未保存，确认离开这份报价？')}
 function nav(i){if(view===1&&edit&&i!==1){if(!confirm('放弃价格库未保存的修改？'))return;E(null)}if(i===2)run(async()=>H(await api('history')));V(i)}
 function save(copy=false){if(!d.title.trim())return toast('请填写项目名称');run(async()=>{let {d:doc}=await api('save',copy?{...d,rev:0,key:''}:d);set(doc);D(false);toast('已保存到本浏览器 · V'+doc.rev)})}
 function librarySave(){run(async()=>{let x=await api('library',{v:lib.v,list:ls});L(x);E(null);toast('已更新价格库，历史报价不变')})}
 const setRows=arr=>upd({[base?'base':'rows']:arr})
 const change=(i,k,v)=>{let arr=view===1?ls:rows;let result=arr.map((x,j)=>j!==i?x:{...x,[k]:v,...(k==='unit'&&view!==1?{w:'',h:''}:{})});view===1?E(result):setRows(result)}
 const input=(x,i,k)=><input aria-label={k+'-'+(i+1)} value={x[k]} maxLength={100} onChange={e=>change(i,k,e.target.value)}/>
 const unit=(x,i)=><select aria-label={'单位-'+(i+1)} value={x.unit} onChange={e=>change(i,'unit',e.target.value)}>{units.map(u=><option key={u}>{u}</option>)}</select>
 function add(x){let i=1,id=x.id;while(rows.some(y=>y.id===id))id=x.id+'-'+(++i);setRows([...rows,{...x,id,w:'',h:'',q:'1'}]);P('')}
 function draft(ai){W(true);run(async()=>{try{S(await api('parse',{brief,ai}))}finally{W(false)}})}
 async function legacy(file){
  if(!file||!safe())return
  try{
    if(file.size>1000000)throw Error()
    const x=JSON.parse(await file.text())
    const str=v=>typeof v==='string'&&v.length<101
    const list=rows=>{
     if(!Array.isArray(rows)||rows.length>500)throw Error()
     return rows.map(r=>{
      if(!Array.isArray(r)||r.length!==7||!r.every(str)||!units.includes(r[2]))throw Error()
      let [id,name,unit,w,h,q,price]=r
      return {id,name,unit,w,h,q,price,alias:'',cost:'0'}
     })
    }
    if(![x.title,x.amount,x.words,x.rates[0],x.rates[1]].every(str)||typeof x.note!=='string'||x.note.length>800)throw Error()
    reset({...empty(),title:x.title,amount:x.amount,words:x.words,note:x.note,rate:x.rates[0],baseRate:x.rates[1],rows:list(x.lists[0]),base:list(x.lists[1])});D(true)
    toast('已读取旧项目，成本未提供，需另行填写')
  }catch{toast('请使用核单台导出的项目 JSON')}
 }
 function locate(e){
   const missing=e.msg.startsWith('漏项')
   B(missing)
   const pos=(missing?d.base:d.rows).findIndex(x=>x.id===e.id)
   const col=e.msg.startsWith('宽')?'w':e.msg.startsWith('高')?'h':e.msg.startsWith('单价')?'price':e.msg.startsWith('数量')?'q':'id'
   requestAnimationFrame(()=>{
    const el=e.msg.startsWith('税率')?document.querySelector('[aria-label="税率"]'):pos>=0?document.querySelector('[aria-label="'+col+'-'+(pos+1)+'"]'):document.querySelectorAll('aside input')[e.msg.startsWith('大写')?1:0]
    el?.focus();el?.scrollIntoView({block:'center',inline:'center'})
   })
 }
 function challenge(){let a=blank();a.rows[0].w='9';a.rows[2].price='96';a.rows[5].q='38';a.rows.splice(4,1);a.rate='9';reset(a);D(true)}
 const fill=(k,label)=><label>{label}<input value={d[k]} maxLength={k==='note'?800:100} onChange={e=>upd({[k]:e.target.value})}/></label>
 const totals=[['未税合计',r.sub],['税额 · '+d.rate+'%',r.tax],['含税总额',r.all]]
 const icon=(ico,txt,fn,cls='')=><button className={cls} onClick={fn}>{ico}{txt}</button>
 function del(i){if(view===1)E(ls.filter((_,j)=>i!==j));else{U({base,rows});setRows(rows.filter((_,j)=>i!==j))}}
 return <><div className="shell">
 <header><div className="bar"><strong><span className="mark"><ShieldCheck/></span>核单台</strong>
 <nav>{['报价工作台','价格库','项目历史'].map((t,i)=><button key={t} className={view===i?'active':''} onClick={()=>nav(i)}>{[<PanelsTopLeft/>,<LibraryBig/>,<History/>][i]}{t}</button>)}</nav>
 <span className="state"><i/>数据仅存本浏览器</span></div></header>
 <main>
 {view===0&&<>
 <div className="top"><div><small>物料清单和报价核算　/　{d.rev?'V'+d.rev:'草稿'}{dirty?' · 未保存':''}</small>
 <h1><input aria-label="项目名称" value={d.title} onChange={e=>upd({title:e.target.value})} maxLength={100}/></h1></div>
 <div className="line"><button className="audit" onClick={()=>{if(safe())challenge()}}><ScanLine/>演示 5 处错漏</button>{icon(<Plus/>,'新建',()=>{if(safe())reset(empty())})}{icon(<Save/>,'保存版本',()=>save())}{icon(<Sparkles/>,'快速拆单',()=>{T(d.brief||'做一块8米宽4米高的背景墙，50张席卡，2套灯光设备');S(null);P('需求拆单')},'primary')}</div></div>
 <section className="summary"><div><small>含税总额 / CNY</small><b>{r.valid?money(r.all):'待完善'}</b><span>{r.upper||'请补全清单后核算'}</span></div>
 <div><small>未税合计</small><b>{r.valid?money(r.sub):'—'}</b><span>{d.rows.length} 项物料</span></div>
 <div><small>税额</small><b>{r.valid?money(r.tax):'—'}</b><span>税率 <input aria-label="税率" value={d.rate} onChange={e=>upd({rate:e.target.value})}/> %</span></div>
 <div><small>核对结果</small><b>{ok?<><CheckCircle2/> 核对通过</>:r.issues.length+' 项待核'}</b><span>对照 {d.base.length} 条底表记录</span></div></section>
 <div className="work"><div className="card tablecard"><div className="pad line"><div className="tabs">{['报价明细','核对底表'].map((x,i)=><button key={i} className={base===!!i?'selected':''} onClick={()=>B(!!i)}>{x}</button>)}</div><div className="spacer"/>{undo&&undo.base===base&&<button onClick={()=>{setRows(undo.rows);U(null)}}>撤销删除</button>}{icon(<Plus/>,'添加物料',()=>P('选择物料'))}</div>
 {base&&<div className="pad gray">请按独立点位清单核实底表　底表税率 <input className="short" value={d.baseRate} onChange={e=>upd({baseRate:e.target.value})}/> %</div>}
 <div className="scroll"><table><thead><tr>{['编号','物料 / 工艺','单位','宽 m','高 m','数量','单价 ¥',...(internal?['成本 ¥']:[]),'小计 ¥',''].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
 {rows.map((x,i)=>{let l=base?calc({...d,rows:[x],base:[x],rate:'0'}).lines[0]:r.lines[i];return <tr key={i} className={r.issues.some(e=>e.id===x.id)?'warning':''}>{['id','name','unit','w','h','q','price',...(internal?['cost']:[])].map(k=><td key={k} className={k}>{k==='unit'?unit(x,i):['w','h'].includes(k)&&x.unit!=='㎡'?<span>—</span>:input(x,i,k)}</td>)}<td className="fee">{l?money(l.fee).slice(2):'—'}</td><td><button aria-label={'删除 '+x.id} onClick={()=>del(i)}><Trash2/></button></td></tr>})}
 </tbody></table></div>
 {!rows.length&&<div className="pad gray">从价格库添加物料，或点击 快速拆单开始。</div>}
 <div className="pad line"><span className="gray">面积按宽 × 高 × 数量计算，行小计四舍五入至分</span><div className="spacer"/><button onClick={()=>I(!internal)}>{internal?'隐藏成本':'查看成本'}</button></div>
 {internal&&r.valid&&<div className="pad">{d.rows.some(x=>+x.cost===0)?'存在零成本项，请补录后再参考毛利。 ':''}成本 {money(r.cost)}　未税毛利 {money(r.sub-r.cost)}　毛利率 {r.sub?((1-r.cost/r.sub)*100).toFixed(1)+'%':'—'}</div>}
 <div className="pad line">{icon(<RefreshCcw/>,'按底表恢复报价',()=>{if(confirm('用底表替换报价和税率？')){upd({rows:structuredClone(d.base),rate:d.baseRate});B(false)}})}
 {icon(<ShieldCheck/>,'确认明细为新底表',()=>{if(base)return toast('请先切换到报价明细，逐行核实后再确认');if(!r.valid||r.issues.some(e=>e.msg.includes('编号重复')))return toast('请先修正无效项');if(confirm('请确认已逐行核实点位、价格与数量。此操作会覆盖旧底表，建议先保存版本。')){upd({base:structuredClone(d.rows),baseRate:d.rate});B(false)}})}
 <label className="upload legacy">导入旧项目<input hidden type="file" accept=".json" onChange={e=>{legacy(e.target.files[0]);e.target.value=''}}/></label></div></div>
 <aside><div className="card pad"><h3><ScanLine/> 核对清单</h3>
 {ok?<div className="pass"><CheckCircle2/>明细与底表一致</div>:<div className="issues">{r.issues.map((e,i)=><button key={i} onClick={()=>locate(e)}><strong>{e.id}</strong> {e.msg}</button>)}</div>}
 {fill('amount','原单小写金额（选填）')}{fill('words','原单大写金额（选填）')}
 <button onClick={()=>r.valid&&upd({words:r.upper,amount:(r.all/100).toFixed(2)})}>锁定当前金额</button></div>
 <div className="card pad"><h3><FileText/> 客户报价</h3>{fill('client','客户名称')}{fill('note','报价说明（客户可见）')}
 <button disabled={!ok} className="primary full" onClick={()=>run(()=>api('export',d,d.title+'-客户报价.xlsx'))}><FileDown/>导出 Excel</button>
 <button disabled={!ok} className="full" onClick={()=>window.print()}><Printer/>打印 / 另存 PDF</button>{!ok&&<small>填写项目名并处理全部待核项后可导出</small>}</div>
 {d.brief&&<div className="card pad"><h3>需求原文</h3>{d.brief}</div>}</aside></div></>}
 {view===1&&<><div className="top"><div><small>CATALOG　/　V{lib.v}</small><h1>内部价格库</h1></div><div className="line">
 <button onClick={()=>run(()=>api('template',undefined,'内部价格库.xlsx'))}><FileDown/>下载价格表</button>
 <label className="upload"><Upload/>导入 Excel<input type="file" accept=".xlsx" hidden onChange={e=>{let f=e.target.files[0];e.target.value='';if(f)run(async()=>{let a=await api('import',f);if(confirm('用 '+a.length+' 条数据替换编辑区？保存后生效。'))E(a)})}}/></label>
 <button onClick={()=>E([...ls,{id:'',name:'',price:'',cost:'',unit:'件',alias:''}])}>添加</button>
 <button disabled={!edit} className="primary" onClick={librarySave}>保存价格库</button></div></div>
 <div className="card"><div className="pad gray">价格仅用于新增物料。初始数据为虚构示例，导入前请下载模板，内部价格表含成本，请勿发给客户。{edit&&<button onClick={()=>E(null)}>撤销修改</button>}</div>
 <div className="scroll"><table><thead><tr>{['编码','名称','单位','未税单价','单位成本','关键词（用 | 分隔）',''].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{ls.map((x,i)=><tr key={i}>{['id','name','unit','price','cost','alias'].map(k=><td key={k} className={k}>{k==='unit'?unit(x,i):input(x,i,k)}</td>)}<td><button onClick={()=>del(i)}><Trash2/></button></td></tr>)}</tbody></table></div></div></>}
 {view===2&&<><h1>项目历史</h1><p>仅保存在当前浏览器。移动文件或清理浏览器数据可能无法找回，请先导出。</p><div className="card pad">{!hist.length?'保存版本后，可在这里查看历史快照。':hist.map(h=><div className="history" key={h.id+h.rev}><div><b>{h.title} · V{h.rev}</b><p>{h.client}　{new Date(h.at).toLocaleString()}</p></div><button onClick={()=>{if(safe())run(async()=>reset(await api('history/'+h.id+'/'+h.rev)))}}>打开版本 </button><button onClick={()=>{if(safe())run(async()=>reset({...await api('history/'+h.id+'/'+h.rev),rev:0,key:''}))}}><Files/>复制为新项目</button></div>)}</div></>}
 </main>
 {modal&&<div className="mask"><div className="modal card pad"><div className="line"><h2>{modal}</h2><div className="spacer"/><button onClick={()=>P('')}><X/></button></div>
 {modal==='选择物料'?<>{lib.list.map(x=><button className="pick" key={x.id} onClick={()=>add(x)}>{x.id}　{x.name}<span className="spacer"/>¥ {x.price} / {x.unit} <Plus/></button>)}<button onClick={()=>add({id:'Z01',name:'自定义物料',unit:'件',price:'',cost:'0',alias:''})}>自定义物料（成本初始为 0）</button></>:<>
 <p>每项用逗号分开，规格用米。按关键词匹配物料，价格读取自已保存的内部价格库。</p>
 <textarea value={brief} maxLength={1000} disabled={busy} onChange={e=>{T(e.target.value);S(null)}}/>
 <div className="line"><button disabled={busy||!brief.trim()} onClick={()=>draft(false)}>快速规则匹配</button></div>
 {suggest&&<><p>{suggest.mode} · 请复核数量、单位、遗漏和排除项，空缺需手动填写。每个面积项未注明数量时按 1 件预填。</p>
 {suggest.rows.map((x,i)=><div className="line pick" key={i}>{x.name} <span className="spacer"/>{x.unit==='㎡'?(x.w||'?')+' × '+(x.h||'?')+' m　':''}数量 {x.q||'待填'}<button onClick={()=>S({...suggest,rows:suggest.rows.filter((_,j)=>i!==j)})}><X/></button></div>)}
 {suggest.options.length>0&&<p>建议备选项 · 点击才会加入</p>}{suggest.options.map(x=><button key={x.id} onClick={()=>S({...suggest,rows:[...suggest.rows,{...x,w:'',h:'',q:''}],options:suggest.options.filter(y=>y.id!==x.id)})}><Plus/>{x.name}</button>)}
 {!suggest.rows.length&&<p>尚无匹配项，可在价格库补充关键词。</p>}
 <button disabled={!suggest.rows.length} className="primary full" onClick={()=>{if(safe()){reset({...empty(),title:'需求拆单 · 新项目',brief,rows:suggest.rows});D(true)}}}>创建新报价 · {suggest.rows.length} 项</button></>}</>}
 </div></div>}
 {msg&&<div className="toast">{msg}</div>}
 </div>
 <div className="paper">{!ok&&<h2>待核草稿 · 请勿对外发送</h2>}<h1>{d.title} · 报价单</h1><p>客户　{d.client}　　{new Date().toLocaleDateString()}</p><table><thead><tr>{['编号','物料','尺寸 m','数量','单位','计价量','单价','小计'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{d.rows.map((x,i)=><tr key={i}>{[x.id,x.name,x.w?x.w+' × '+x.h:'—',x.q,x.unit,r.lines[i]?.qty,x.price,money(r.lines[i]?.fee)].map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table>{totals.map(([k,v])=><p key={k}>{k}　{money(v)}</p>)}<b>{r.upper}</b><p>{d.note}</p></div></>
}
createRoot(document.getElementById('app')).render(<App/>)
