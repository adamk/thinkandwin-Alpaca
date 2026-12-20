import { buildSpreads, chooseDelta, spreadRisk, expirationPnl, normalizeWorkbenchFile } from '/src/workbench.mjs';
const $ = id => document.getElementById(id);
let data = null, selected = null;
const money = n => Number.isFinite(n) ? n.toLocaleString('en-US',{style:'currency',currency:'USD'}) : '—';
const fixed = (n,p=2) => Number.isFinite(n) ? n.toFixed(p) : '—';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when = n => Number.isFinite(n) ? new Date(n).toLocaleString('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',month:'short',day:'numeric',hour12:true})+' ET':'Unavailable';
let available = [];
function paint(){
  if (!data) return;
  const now=Date.parse(data.capturedAt);
  const side=$('side').value,width=Number($('width').value),delta=Number($('delta').value);
  const qty=Number($('qty').value), fee=Number($('fee').value);
  const spot=Number.isFinite(data.spot)?data.spot:null;
  available=buildSpreads(data.rows,{side,width,spot,now,expirationCode:data.expirationCode});
  $('spot').textContent=spot==null?'UNAVAILABLE':spot.toLocaleString('en-US',{maximumFractionDigits:2});
  $('spotTime').textContent=data.spotTime?when(data.spotTime):'No entitlement / unavailable';
  $('contractCount').textContent=data.rows.length.toLocaleString();
  $('captured').textContent=when(now).split(' ET')[0];
  $('date').textContent='Expiration '+data.date;
  const fresh=data.rows.filter(r=>Number.isFinite(r.time)&&now>=r.time&&now-r.time<15000).length;
  $('dataQuality').textContent=`${fresh} / ${data.rows.length}`;
  $('qualityDesc').textContent='Rows <15s old at capture';
  $('sourceBadge').textContent=data.source.feedRequested.toUpperCase()+(data.source.feedRequested==='synthetic'?' DEMO':' REQUESTED');
  $('sourceDetails').textContent=`${data.source.provider} · ${data.source.pages??1} page(s) · ${data.rows.length} usable quotes`;
  $('warning').textContent=[...(data.warnings??[]),'No API writes or orders. Price improvement, queue position, and combo fills are unverified.'].join(' ');
  let requestedStrike=Number($('strike').value);
  let active = delta ? chooseDelta(available,delta) : available.find(p=>p.shortStrike===requestedStrike);
  if (selected && selected.side===side && selected.width===width && available.some(p=>p.short===selected.short)) {
    active = available.find(p=>p.short===selected.short);
  }
  // Deliberately retain manual row if previously clicked; changing side, width, or delta clears it.
  selected=active||null;
  $('pairCount').textContent=`${available.length} PAIRS`;
  const rows=available.slice().sort((a,b)=>Math.abs(a.shortDelta??1)-Math.abs(b.shortDelta??1));
  $('table').innerHTML=rows.length?rows.map((p,i)=>`<tr data-index="${i}" class="${p.short===selected?.short?'selected':''}">
    <td><strong>${esc(p.shortStrike)} / ${esc(p.longStrike)} ${p.side}</strong><small>${p.width}-point vertical</small></td>
    <td>${p.shortDelta==null?'N/A':fixed(100*Math.abs(p.shortDelta),1)+' Δ'}</td>
    <td>${p.distance==null?'SPX spot unavailable':fixed(p.distance,1)+' pts'}</td>
    <td>${fixed(p.naturalCredit)}</td><td>${fixed(p.midpoint)}</td>
    <td>${p.maxDisplayedLots??'UNKNOWN'}</td>
    <td><span class="tag">${p.referenceOnly?'REFERENCE':'OPRA REQUEST'}</span></td>
  </tr>`).join(''):'<tr><td colspan="7">No fresh and valid pairs at this width in the selected expiration. Refresh a full snapshot or load the synthetic demo.</td></tr>';
  for (const tr of $('table').querySelectorAll('tr[data-index]')) {
    tr.onclick=()=>{selected=rows[Number(tr.dataset.index)];$('delta').value='0';$('strike').value=selected.shortStrike;paint();};
  }
  if (!selected){
    $('selectionMsg').textContent=available.length?'No delta match. Select Manual strike or click a pair.':'No valid, fresh SPXW pair found.';
    for(const id of ['shortLeg','longLeg','natural','mid','credit','maxProfit','maxLoss','breakeven','scenarioPnl'])$(id).textContent='—';
    $('pairDetails').textContent='Select an eligible spread';$('chart').replaceChildren();return;
  }
  const credit=$('pricing').value==='mid'?selected.midpoint:selected.naturalCredit;
  const risk=spreadRisk(selected,{credit,quantity:qty,feePerContractPerSide:fee});
  $('shortLeg').textContent=`${selected.shortStrike} ${side==='P'?'PUT':'CALL'}`;
  $('longLeg').textContent=`${selected.longStrike} ${side==='P'?'PUT':'CALL'}`;
  $('pairDetails').textContent=`${selected.shortDelta==null?'Delta not available':fixed(Math.abs(selected.shortDelta)*100,1)+'-delta short'} · ${selected.distance==null?'Distance unknown':selected.distance+' pts from SPX'} · As of ${when(now)}`;
  $('natural').textContent=fixed(selected.naturalCredit);
  $('mid').textContent=fixed(selected.midpoint,3);
  $('credit').textContent=fixed(credit,3);
  $('maxProfit').textContent=risk?money(risk.maxProfitAfterEstimatedFees):'INVALID';
  $('maxLoss').textContent=risk?money(risk.feeAdjustedMaxLoss):'INVALID';
  $('breakeven').textContent=risk?fixed(risk.breakEvenAtExpiration):'—';
  const s=Number($('futureSpot').value);
  const pnl=expirationPnl(selected,{credit,quantity:qty,feePerContractPerSide:fee,spotAtExpiration:s});
  $('scenarioPnl').textContent=money(pnl);
  $('scenarioPnl').style.color=pnl===null?'var(--text)':pnl>=0?'#a3eed5':'var(--red)';
  $('selectionMsg').textContent=selected.referenceOnly?'Reference-only feed: do NOT infer trade execution quality.':
    `Spread selected. ${selected.maxDisplayedLots==null?'Displayed size unavailable.':`Min. displayed leg size ${selected.maxDisplayedLots} lots.`} Quoted market does not guarantee a complex-order fill.`;
  drawChart(selected,credit,qty,fee,spot||s);
}
function drawChart(spread,credit,qty,fee,center){
  const svg=$('chart'); svg.replaceChildren();
  const NS='http://www.w3.org/2000/svg';
  const add=(tag,attrs,text)=>{const x=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>x.setAttribute(k,v));if(text!=null)x.textContent=text;svg.append(x);return x;};
  const left=Math.min(spread.longStrike,spread.shortStrike,center)-spread.width*2;
  const right=Math.max(spread.longStrike,spread.shortStrike,center)+spread.width*2;
  const x=s=>60+(s-left)/(right-left)*790;
  const y0=expirationPnl(spread,{credit,quantity:qty,feePerContractPerSide:fee,spotAtExpiration:left});
  const y1=expirationPnl(spread,{credit,quantity:qty,feePerContractPerSide:fee,spotAtExpiration:right});
  const maxAbs=Math.max(Math.abs(y0??0),Math.abs(y1??0),100);
  const y=p=>135-(p/maxAbs)*93;
  for(let p of [-maxAbs,0,maxAbs]){add('line',{x1:55,y1:y(p),x2:856,y2:y(p),stroke:p===0?'#83b5ae':'#2a414d','stroke-width':p===0?1.5:1});add('text',{x:5,y:y(p)+4,fill:'#a1b8bc','font-size':'11'},money(p).replace(/\.00$/,''));}
  for(const strike of [spread.longStrike,spread.shortStrike]){add('line',{x1:x(strike),y1:30,x2:x(strike),y2:237,stroke:'#597786','stroke-dasharray':'3 6'});add('text',{x:x(strike)-16,y:258,fill:'#a1b8bc','font-size':'11'},String(strike));}
  let d='';for(let i=0;i<=150;i++){const at=left+(right-left)*i/150;const pnl=expirationPnl(spread,{credit,quantity:qty,feePerContractPerSide:fee,spotAtExpiration:at});d+=`${i===0?'M':'L'}${x(at).toFixed(2)} ${y(pnl).toFixed(2)} `;}
  add('path',{d,stroke:'#78d9c2',fill:'none','stroke-width':3,'stroke-linejoin':'round'});
  const point=expirationPnl(spread,{credit,quantity:qty,feePerContractPerSide:fee,spotAtExpiration:center});
  add('circle',{cx:x(center),cy:y(point),r:5,fill:'#e3b578',stroke:'#fff','stroke-width':1});
}
async function load(dataObj) {
  try {data=normalizeWorkbenchFile(dataObj);selected=null;$('strike').value='';$('futureSpot').value=data.spot||6900;paint();}
  catch(e){$('warning').textContent='Cannot load snapshot: '+e.message;}
}
async function loadDemo(){const res=await fetch('/examples/demo.json',{cache:'no-store'});if(!res.ok)throw Error('Demo unavailable');await load(await res.json());}
$('demo').onclick=()=>loadDemo().catch(e=>$('warning').textContent=e.message);
$('file').onchange=async ev=>{const f=ev.target.files?.[0];if(!f)return;if(f.size>8*1024*1024){$('warning').textContent='Snapshot exceeds 8 MB.';return;}try{await load(JSON.parse(await f.text()));}catch(e){$('warning').textContent='Invalid JSON: '+e.message;}finally{ev.target.value='';}};
for(const id of ['side','width','delta'])$(''+id).onchange=()=>{selected=null;paint();};
for(const id of ['qty','pricing','fee','strike','futureSpot'])$(id).oninput=()=>{if(id==='strike'){selected=null;$('delta').value='0';}paint();};
loadDemo().catch(e=>$('warning').textContent=e.message);
