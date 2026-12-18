function capital(x){
let digits='零壹贰叁肆伍陆柒捌玖',s=String(x/100n),out='',zero=false
for(let i=0;i<s.length;){let len=(s.length-i-1)%4+1,g=s.slice(i,i+len);i+=len
if(+g===0){zero=true;continue}
for(let j=0;j<len;j++){let v=+g[j];if(!v){zero=true;continue}
if(zero&&out)out+='零';zero=false;out+=digits[v]+['','拾','佰','仟'][len-j-1]}
out+=['','万','亿','万亿'][(s.length-i)/4]}
let j=Number(x/10n%10n),f=Number(x%10n)
return '人民币'+(out||'零')+'元'+(j?digits[j]+'角':f&&out?'零':'')+(f?digits[f]+'分':j?'':'整')}
const seed=[
 ['A01','主舞台 · 桁架喷绘','㎡','85','58','背景墙|喷绘|背景板|主舞台'],
 ['A02','舞台地毯','㎡','23.5','16','地毯'],
 ['B01','签到墙 · 绷布','㎡','92','63','签到墙|绷布'],
 ['B02','签到台 · 定制贴','㎡','68','40','签到台|定制贴'],
 ['C01','入口导视 · KT板','㎡','55','31','指示牌|导视|KT板'],
 ['C02','桌面席卡','件','6.5','3','桌卡|席卡|桌牌'],
 ['D01','灯光设备','套','860','600','灯光|舞台灯'],
 ['D02','运输与搭建','套','1200','800','运输|搭建费|安装费'],
 ['E01','展架租赁','天','60','38','展架'],
 ['E02','展位围挡','米','45','24','围挡|围栏'],
 ['E03','音响设备','套','700','520','音响|音箱'],
 ['E04','宣传单印刷','件','1.2','0.8','宣传单|传单']
].map(([id,name,unit,price,cost,alias])=>({id,name,unit,price,cost,alias}))
const units=['㎡','件','套','米','天']
function blank(){
 let rows=seed.slice(0,8).map((r,i)=>({...r,w:['8','8','4','1.8','0.8'][i]||'',h:['3.5','4','2.5','0.75','1.8'][i]||'',q:['1','1','1','2','4','36','2','1'][i]}))
 return {key:'',title:'江岸创意市集 · 开幕式',client:'江岸市集筹备组（示例）',note:'虚构示例，单价与税率仅供演示。',rate:'6',baseRate:'6',rows,base:structuredClone(rows),words:'',amount:'',brief:'',rev:0}
}
function fixed(x,n=2){
 if(!n)return /^\d{1,10}$/.test(x)?BigInt(x)*1000n:null; if(!new RegExp('^\\d{1,10}(?:\\.\\d{1,'+n+'})?$').test(x))return null
 let [a,b='']=String(x).split('.');return BigInt(a+b.padEnd(n,'0'))
}
function calc(d){
 let issues=[],sub=0n,cost=0n,valid=true
 function flag(id,msg,bad=false){issues.push({id,msg});if(bad)valid=false}
 const t=fixed(d.rate)
 if(t===null||t>10000n)flag('','税率应为 0 至 100%',true)
 else if(t!==fixed(d.baseRate))flag('','税率与底表不同 · '+d.baseRate+'%')
 if(!d.rows.length)flag('','请添加物料',true)
 let originals=new Map(d.base.map(r=>[r.id,r])),seen=new Set()
 if(originals.size!==d.base.length)flag('','底表编号重复',true)
 const lines=d.rows.map((r,i)=>{
   const {id,unit}=r,a=unit==='㎡',w=a?fixed(r.w,3):1000n,h=a?fixed(r.h,3):1000n,q=fixed(r.q,['米','天'].includes(unit)?3:0),p=fixed(r.price),c=fixed(r.cost)
   if(!id.trim()||!r.name.trim()||!units.includes(unit)||!w||!h||!q||p===null||c===null){flag(id,'第 '+(i+1)+' 行缺少有效规格、数量或价格',true);return null}
   if(seen.has(id))flag(id,'编号重复',true)
   seen.add(id)
   let b=originals.get(id)
   if(!b)flag(id,'底表外项目')
   else for(const [k,label] of Object.entries({name:'名称',unit:'单位',...(a?{w:'宽',h:'高'}:{}),q:'数量',price:'单价',cost:'成本'})){
    if((k==='name'||k==='unit')?r[k]!==b[k]:fixed(r[k],3)!==fixed(b[k],3))flag(id,label+'变更 · 原 '+b[k])
   }
   if(p<c)flag(id,'报价低于成本')
   let qty=w*h*q,fee=(qty*p+500000000n)/1000000000n
   sub+=fee;cost+=(qty*c+500000000n)/1000000000n
   return {qty:String(qty/1000000000n)+(qty%1000000000n?'.'+String(qty%1000000000n).padStart(9,'0').replace(/0+$/,''):''),fee:Number(fee)}
 })
 for(let b of d.base)if(!d.rows.some(r=>r.id===b.id))flag(b.id,'漏项 · '+b.name)
 let tax=(sub*(t||0n)+5000n)/10000n,all=sub+tax
 if(all>999999999999n||cost>999999999999n)flag('','超出金额范围',true)
 let upper=valid?capital(all):''
 if(valid&&d.words&&d.words.trim()!==upper)flag('','大写金额与合计不一致')
 if(valid&&d.amount&&fixed(d.amount.replaceAll(',',''))!==all)flag('','小写金额与合计不一致')
 return {lines,issues,valid,sub:Number(sub),tax:Number(tax),all:Number(all),cost:Number(cost),upper}
}
function parse(text,db,ids){
 const out=[]
 for(let clause of text.split(/[，,。；;\n、]/)){
  let s=clause.split(/不要|无需|不含|不需要|不做|取消/)[0]
  for(let r of db){
   let a=[r.name,...r.alias.split('|')].filter(Boolean).find(x=>s.toLowerCase().includes(x.toLowerCase()))
   if(!a)continue
   let m=s.match(/(\d+(?:\.\d+)?)\s*(?:米|m)?\s*(?:宽[， ]*高?|[×xX*乘]\s*高?)\s*(\d+(?:\.\d+)?)\s*(?:米|m)?/i)
   let n=s.match(/(\d+(?:\.\d+)?)\s*(?:套|件|张|块|个|份|天|面|台|条)/)
   if(r.unit==='米')n=s.match(/(\d+(?:\.\d+)?)\s*(?:米|m)/i)
   let area=r.unit==='㎡'
   out.push({...r,w:area&&m?m[1]:'',h:area&&m?m[2]:'',q:n?n[1]:area&&m?'1':''})
  }
 }
 for(let id of ids){
  let r=db.find(x=>x.id===id)
  if(r&&!out.some(x=>x.id===id)&&!(/不要|无需|不含|不需要|不做|取消/.test(text)))out.push({...r,w:'',h:'',q:''})
 }
 let used=new Set()
 return out.map(r=>{let id=r.id,i=1;while(used.has(id))id=r.id+'-'+(++i);used.add(id);return {...r,id}})
}
module.exports={calc,seed,blank,parse,fixed,units}


