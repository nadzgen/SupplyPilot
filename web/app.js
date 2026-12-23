'use strict';
// Python replaces the marker below when building the offline page.
const data=Object(/*DATA*/);
const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-PH'), money=n=>'₱'+fmt(n), pct=n=>n.toFixed(2)+'%';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const paths={
  steady:'M2 12h5m4 0h3m4 0h4M8 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0m7 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  trend:'m2 17 7-8 5 5 8-9m-7 0h7v7',
  peaks:'m2 19 9-15 9 15H2Zm6-10 3 3 3-3m1 1 3-4 5 9',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',
  history:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3.5 2.5',
  layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  grid:'M4 4h2v2H4zM11 4h2v2h-2zM18 4h2v2h-2zM4 11h2v2H4zM11 11h2v2h-2zM18 11h2v2h-2zM4 18h2v2H4zM11 18h2v2h-2zM18 18h2v2h-2z',
  dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  steps:'M2 3h6v5H2zM16 16h6v5h-6zM8 5.5h7a3.2 3.2 0 0 1 0 6.5H9a3.25 3.25 0 0 0 0 6.5h7',
  sliders:'M3 6h3m5 0h10M3 18h9m5 0h4M8.5 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5m6 12a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  box:'M3 7l9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10M7.5 4.5l9 5',
  target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 5-5m0 0h3l2-3h-3V1l-2 3z',
  bag:'M4 7h16l1 14H3L4 7Zm4 2V6a4 4 0 0 1 8 0v3',
  chart:'M3 3v17h18M8 15V9m5 6V4m5 11v-4',
  wallet:'M19 8V4H6a3 3 0 0 0 0 6h15v11H6q-3 0-3-3V7m18 6h-4a1 1 0 0 0 0 5h4',
  right:'M9 6l6 6-6 6',down:'m6 9 6 6 6-6',left:'m15 6-6 6 6 6',
  reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  pulse:'M2 12h4l3-9 5 18 3-9h5',
  database:'M20.5 5.5a8.5 3.5 0 1 1-17 0 8.5 3.5 0 1 1 17 0Zm-17 0v13a8.5 3.5 0 0 0 17 0v-13m-17 6.5a8.5 3.5 0 0 0 17 0',
  network:'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4m-7 4v-4h14v4',
  flask:'M9 3h6M10 3v7L4 19c-.7 1.2 0 2 1.3 2h13.4c1.3 0 2-.8 1.3-2l-6-9V3M7 15c3-2 6 2 10 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2.2c-1.3 1-2 1-2 2.8m0 3h.01',
  x:'m6 6 12 12M6 18 18 6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 16v-5m0-3.5h.01',
  done:'M21.6 10a9.5 9.5 0 1 1-5.2-6.4M8 11l4 4L21 4',
  compare:'M3 7h17l-4-4m5 14H4l4 4',arrow:'M4 12h16m-6-6 6 6-6 6'
};
function icon(id){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
}
document.querySelectorAll('i[data-icon]').forEach(t=>t.outerHTML=icon(t.dataset.icon));

const sum=a=>a.reduce((x,y)=>x+y,0);
// Same SKU order, shuffled start, tie rules and marginal changes as planner.py.
function optimize(items,order,budget,algo){
 const q=items.map(()=>0), steps=[];
 let left=budget,score=0;
 if(algo==='hc'){
   for(const i of order){
     const {gap,pack,price}=items[i];
     q[i]=Math.min(Math.ceil(gap/pack),Math.floor(left/price));
     left-=q[i]*price;
     score+=Math.min(gap,q[i]*pack);
   }
   steps.push(['Initial order',score,budget-left]);
 }
 for(;;){
   const gain=items.map((p,i)=>Math.min(p.pack,p.gap-q[i]*p.pack));
   let add=-1,remove=-1,delta=0,saving=0;
   for(let i=0;i<items.length;i++){
     const price=items[i].price;
     if(gain[i]<=0||price>left)continue;
     if(algo==='greedy'?(add<0||gain[i]*items[add].price>delta*price):
        (gain[i]>delta||(gain[i]===delta&&-price>saving))){
       delta=gain[i];saving=-price;add=i;
     }
   }
   if(algo==='hc')for(let j=0;j<items.length;j++){
     if(!q[j])continue;
     const from=items[j],loss=Math.min(from.pack,from.gap-(q[j]-1)*from.pack);
     for(let i=0;i<items.length;i++){
       if(i===j||gain[i]<=0)continue;
       const net=gain[i]-loss, save=from.price-items[i].price;
       if(left+save>=0&&(net>delta||(net===delta&&save>saving))){
         delta=net;saving=save;remove=j;add=i;
       }
     }
   }
   if(add<0)break;
   if(remove>=0)q[remove]--;
   q[add]++; left+=saving;score+=delta;
   steps.push([(remove>=0?items[remove].id+' → ':'Add ')+items[add].id,score,budget-left]);
 }
 return {q,steps,cost:budget-left,score,left};
}
function simulate(key,budget,algo,method,single){
 const ds=data.datasets[key];
 const items=data.items.map(([id,name,cat,pack,price],i)=>{
   if(single&&id==='P056'){pack=1;price=25}
   const [start,end,days,sold]=ds.forecasts[method][i],stock=ds.stock[i];
   const weekly=days?Math.ceil(7*sold/days):null;
   return {i,id,name,cat,pack,price,start,end,days,sold,stock,weekly,gap:Math.max(0,weekly-stock)};
 });
 const plan=optimize(items,ds.order,budget,algo);
 // Test-week demand enters after the order has been chosen.
 items.forEach((p,i)=>{
   p.packs=plan.q[i];p.units=p.packs*p.pack;p.cost=p.packs*p.price;
   p.cover=Math.min(p.units,p.gap);p.requests=ds.test[i];
   p.filled=Math.min(p.stock+p.units,p.requests);p.closing=p.stock+p.units-p.filled;
 });
 const total=k=>sum(items.map(p=>p[k]));
 return {...plan,items,key,algo,budget,method,single,served:total('filled'),requests:total('requests'),
   closing:total('closing'),bought:total('units'),gap:total('gap'),ordered:items.filter(p=>p.packs).length};
}
let state, showAll=false, page=0, sortBy='', descending=false;
let method='updated';
const perPage=10;
const methodName={updated:'Adjusted · Days 63–90',ordinary:'All days · Days 63–90',fixed:'Earlier · Days 35–62'};
const plural=(n,word)=>fmt(n)+' '+word+(n===1?'':'s');
const algName=id=>id==='hc'?'Hill Climbing':'Greedy';
const sep='<span class="sep">·</span>';
// Contours behind the budget summary are decorative. Only the fulfillment ring encodes data.
$('terrain').innerHTML=Array.from({length:22},(_,i)=>
  '<path d="M330 '+(220+i*4)+' Q505 '+(80+i*5)+' 670 '+(150+i*4)+' T995 '+(-70+i*7)+'" stroke="#8ffbd3" opacity=".105" stroke-width=".8"/>'
).join('');
function metric(label,symbol,number,sub,ring){
  const size=ring===undefined?'':'<svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" fill="none" stroke="#ffffff2e" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="#7cf0be" pathLength="100" stroke-dasharray="'+ring+' 100" stroke-linecap="round" stroke-width="5"/></svg>';
  return '<div class="metric"><div class="mname">'+icon(symbol)+label+'</div><div class="gauge"><div class="number'+(symbol==='wallet'&&number.length>8?' long':'')+'">'+number+'</div>'+size+'</div><div class="sub">'+sub+'</div></div>';
}
const choiceOf=id=>$(id).querySelector('input:checked').value;
// Seed controls share one value. Keyboard navigation moves focus without changing the plan.
const seeds=Object.keys(data.datasets).filter(k=>k.startsWith('stable-')).map(k=>k.slice(7)).sort();
$('seedGrid').innerHTML=seeds.map(seed=>'<button value="'+seed+'">'+seed+'</button>').join('');
function displaySeed(){
  const seed=$('seed').value;
  $('seedNumber').textContent=seed;
  $('seed').setAttribute('aria-label','Choose dataset seed, current seed '+seed);
  $('seedPrev').disabled=seed===seeds[0];
  $('seedNext').disabled=seed===seeds[seeds.length-1];
  for(const button of $('seedGrid').children){
    button.setAttribute('aria-pressed',String(button.value===seed));
    button.tabIndex=button.value===seed?0:-1;
  }
}
function setSeed(value){
  if(!seeds.includes(value))return;
  $('seed').value=value;
  refresh();
}
function advanceSeed(delta){
  setSeed(seeds[seeds.indexOf($('seed').value)+delta]);
}
$('seedPrev').onclick=()=>advanceSeed(-1);
$('seedNext').onclick=()=>advanceSeed(1);
$('seed').onclick=()=>{
  displaySeed();
  openPanel($('seedPicker'));
  $('seedGrid').querySelector('[aria-pressed="true"]').focus();
};
$('seed').onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();advanceSeed(e.key==='ArrowLeft'?-1:1);
  }
};
$('seedGrid').onclick=e=>{
  const target=e.target.closest('button');
  if(target){setSeed(target.value);$('seedPicker').close()}
};
$('seedGrid').onkeydown=e=>{
  const cells=Array.from($('seedGrid').children);
  const columns=getComputedStyle($('seedGrid')).gridTemplateColumns.split(' ').length;
  const i=cells.indexOf(e.target);
  const index={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-columns,ArrowDown:i+columns,Home:0,End:cells.length-1}[e.key];
  if(index===undefined)return;
  e.preventDefault();
  if(cells[index]){
    e.target.tabIndex=-1;cells[index].tabIndex=0;cells[index].focus();
  }
};
function refresh(){
  displaySeed();
  const key=choiceOf('scenario')+'-'+$('seed').value,algo=choiceOf('algo');
  const hasEarlier=Boolean(data.datasets[key].forecasts.fixed);
  $('earlier').disabled=!hasEarlier;
  $('earlierHelp').textContent=hasEarlier?'Use stockout-adjusted sales from before the Day 63 change.':'Select Changing demand to compare sales before the Day 63 shift.';
  if(!hasEarlier&&method==='fixed'){
    method='updated';
    tell('Switched to the adjusted estimate. Earlier is only available under Changing demand.');
  }
  $('expSummary').textContent=methodName[method];
  $('opts').classList.toggle('changed',method!=='updated');
  const valid=$('budget').validity.valid, budget=$('budget').valueAsNumber;
  $('budget').setAttribute('aria-invalid',String(!valid));
  $('error').hidden=valid;$('invalid').hidden=valid;$('output').hidden=!valid;
  $('trace').disabled=$('export').disabled=!valid;
  document.querySelectorAll('[data-amount]').forEach(b=>b.setAttribute('aria-pressed',String(valid&&Number(b.dataset.amount)===budget)));
  if(!valid)return;
  const s=state=simulate(key,budget,algo,method,false);
  const other=simulate(key,budget,algo==='hc'?'greedy':'hc',method,false);
  const rate=100*s.served/s.requests;
  $('cards').innerHTML=
    metric('Purchasing cost','wallet',money(s.cost),'<b>'+money(s.left)+'</b> left of '+money(budget))+
    metric('Products to buy','box',s.ordered+' <small>of '+s.items.length+'</small>',(s.items.some(p=>p.pack===1&&p.packs)?'Total of '+plural(s.bought,'retail unit'):plural(sum(s.q),'pack')+sep+plural(s.bought,'unit')))+
    metric('Shortage covered','target',fmt(s.score)+' <small>units</small>',(s.gap?(s.score*100/s.gap).toFixed(1)+'% of '+fmt(s.gap)+' needed':'No shortage estimated'))+
    metric('Test week fulfillment','chart',pct(rate),fmt(s.served)+' of '+fmt(s.requests)+' units served',rate);
  $('qty').textContent=s.ordered;
  const variant=algo==='greedy'?(method==='updated'?'greedy':null):method;
  const ref=data.reference[key+'-'+budget+'-'+variant];
  const studyRun=ref&&ref.every((v,i)=>v===[s.cost,s.score,s.served,s.closing][i]);
  $('context').innerHTML=(studyRun?icon('done')+'<strong>Study run</strong>':icon('flask')+'Custom run')+sep+'Test week · Days 91–97';
  $('other').innerHTML=algName(other.algo)+' fulfillment<b>'+pct(100*other.served/other.requests)+'</b>'+sep+
    '<button id="switchAlgo" class="vs">Switch to '+algName(other.algo)+icon('arrow')+'</button>';
  $('switchAlgo').onclick=()=>{$(other.algo).checked=true;refresh();$('switchAlgo').focus()};
  page=0;renderItems();
}
// Original product pictograms. The default four products have individual pack designs.
function productArt(p){
  let paper='#eef1f6',ink='#6d7991',shape='';
  const sauce=p.cat==='Condiments',coffee=p.cat==='Coffee and powdered drinks';
  if(p.id==='P099'){
    paper='#fff0d7';
    shape='<ellipse fill="#efd1a3" cx="20" cy="32" rx="14" ry="2"/><path d="M22 23C22 16 28 7 31 15c5 11-1 14-5 13Z" fill="#b4602a"/><path d="M8 24C0 21 10 5 14 10s5 16-6 14" fill="#e09a5c"/><path d="M14 21C14 13 20 3 24 11s4 16-5 15Z" fill="#ffcb85"/><path d="M7 25C8 18 13 13 16 16s5 11 1 14Z" fill="#f9b570"/><path d="M3 22l9-2 6 3 15-3 4 2-3 9-16 3-12-3Z" fill="#a0a789"/><path d="M3 22l15 2 19-2-3 4-15 2-14-2Z" fill="#d5d9b9"/><path d="M7 26l2 5m5-4 1 5m8-4-1 4m8-5-1 4" stroke="#717d67" stroke-width="2"/>';
  }else if(sauce||coffee||p.cat==='Snacks and biscuits'){
    const creamer=p.id==='P089'||p.id==='P091';
    paper=sauce?'#f9e7de':creamer?'#e2f1fa':coffee?'#f6e9db':'#fff0cf';
    ink=sauce?'#953b20':creamer?'#4781a5':coffee?'#683623':'#db8126';
    const label=sauce?'#efaf55':creamer?'#fffdf1':coffee?'#ca7c3d':'#a83320';
    shape='<g transform="rotate('+(sauce?'9':creamer?'8':'-9')+' 20 20)"><path d="M9 4h22l-1 6v19l1 7H9l1-7V10Z" fill="'+ink+'"/><path d="M10 8h20m-20 24h20" stroke="#fff" opacity=".6"/><path d="M11 10q9 4 18 0v18q-10-3-18 1Z" fill="'+label+'"/><path fill="#fff" opacity=".19" d="M11 4h3v32h-3z"/>';
    if(coffee)shape+='<g fill="'+(creamer?'#5b99bf':'#fff2cf')+'"><path d="M14 18h11q0 8-5 8t-6-8"/><path d="M24 19q7 0-1 5" fill="none" stroke="currentColor" stroke-width="1.2" style="color:'+(creamer?'#5b99bf':'#fff2cf')+'"/></g><ellipse cx="19.5" cy="18" rx="5.4" ry="1.5" fill="#492715"/><path d="M18 16q-3-1 0-3m3 3q-2-2 0-3" fill="none" stroke="'+(creamer?'#5b99bf':'white')+'"/>';
    else shape+='<circle cx="20" cy="20" r="6.6" fill="#fff2c2"/><path d="M14 21h12q-6 9-12 0M16 19l8-3" stroke="'+ink+'" fill="'+ink+'" stroke-width="1.4"/>';
    shape+='</g>';
  }else if(p.cat==='Beverages'){
    paper='#e4f2fb';shape='<rect x="16" y="4" width="9" height="5" rx="1" fill="#2368a0"/><path fill="#79bcd8" d="M16 9h9v3l4 4v17q-8 3-17 0V16l4-4Z"/><path d="M12 19h17v9H12Z" fill="#2978aa"/><path d="M15 16v16" stroke="white" opacity=".6"/>';
  }else if(p.cat==='Canned goods'){
    paper='#fce8e1';shape='<rect x="9" y="8" width="22" height="24" rx="3" fill="#cd564e"/><ellipse cx="20" cy="8" rx="11" ry="3" fill="#969a99"/><ellipse cx="20" cy="8" rx="8" ry="2" fill="#e4e3de"/><path d="M9 16h22v9H9z" fill="#ffe9aa"/><path d="M11 31h18" stroke="#969a99" stroke-width="2"/>';
  }else if(p.id==='P056'){
    paper='#e8f6ef';shape='<g transform="rotate(-18 20 20)"><rect x="5" y="12" width="30" height="19" rx="7" fill="#46a898"/><rect x="5" y="9" width="30" height="18" rx="7" fill="#8ed9be"/><ellipse cx="20" cy="18" rx="9" ry="4" fill="none" stroke="#dcfff8" stroke-width="1.6"/></g>';
  }else{
    const pair=({'Household supplies':['#e5f4ed','#318778'],'Instant noodles':['#fae6dd','#cb5b36'],'Personal care':['#eee8f6','#946db4']})[p.cat];
    if(pair)[paper,ink]=pair;
    shape='<path d="m6 13 14-7 14 7v15l-14 7-14-7z" fill="'+ink+'"/><path d="m6 13 14 7 14-7m-14 7v15M13 9.5l14 7v6" fill="none" stroke="#fff" opacity=".8" stroke-width="2"/>';
  }
  return '<span class="art" aria-hidden="true" style="background:'+paper+'"><svg viewBox="0 0 40 40">'+shape+'</svg></span>';
}
const columns=[['name','Product'],['stock','In stock'],['weekly','7-day demand'],['gap','Shortage'],['pack','Pack size'],['packs','Order'],['units','Units added'],['cost','Cost']];
$('columns').innerHTML=columns.map(([k,title])=>'<th scope="col"><button data-key="'+k+'" title="Sort by '+title.toLowerCase()+'">'+title+'</button></th>').join('')+'<th aria-label="Details"></th>';
function renderItems(){
  const query=$('search').value.trim().toLowerCase();
  const visible=state.items.filter(p=>(showAll||p.packs)&&(p.id+' '+p.name+' '+p.cat).toLowerCase().includes(query));
  $('all').setAttribute('aria-pressed',String(showAll));
  $('selected').setAttribute('aria-pressed',String(!showAll));
  document.querySelectorAll('#columns button').forEach(btn=>{
    if(btn.dataset.key===sortBy)btn.parentNode.setAttribute('aria-sort',descending?'descending':'ascending');
    else btn.parentNode.removeAttribute('aria-sort');
  });
  if(sortBy)visible.sort((a,b)=>(descending?-1:1)*(sortBy==='name'?a.name.localeCompare(b.name):a[sortBy]-b[sortBy]));
  const n=visible.length,from=page*perPage;
  $('list').innerHTML=visible.slice(from,from+perPage).map(p=>{
    const cells=[p.stock,p.weekly??'N/A',p.gap,p.pack,
      p.packs?'<span class="packs">'+plural(p.packs,p.pack===1?'unit':'pack')+'</span>':'<span class="none">—</span>',
      p.units,'<b>'+money(p.cost)+'</b>'];
    return '<tr class="item" data-index="'+p.i+'"><td><button class="item-main" aria-haspopup="dialog">'+productArt(p)+'<span><span class="name">'+esc(p.name)+'</span><span class="sku">'+esc(p.id)+' · '+money(p.price)+' / '+(p.pack===1?'unit':'pack')+'</span></span></button></td>'+
      cells.map((x,i)=>'<td data-label="'+columns[i+1][1]+'">'+x+'</td>').join('')+'<td class="arrow">'+icon('right')+'</td></tr>';
  }).join('')||'<tr><td class="empty" colspan="9">'+icon(query?'search':'bag')+
    (query?'No matches in '+(showAll?'the catalog.':'this order.'):'No purchase fits this plan.')+
    '<button class="link" id="showCatalog">'+(query&&showAll?'Clear search':'View all products')+'</button></td></tr>';
  if($('showCatalog'))$('showCatalog').onclick=()=>{if(showAll)$('search').value='';setCategory(true)};
  const pager=n>perPage;
  $('count').innerHTML=pager?(from+1)+'–'+Math.min(n,from+perPage)+' of '+n+
    '<span class="pager"><button id="prev" aria-label="Previous page" '+(page?'':'disabled')+'>'+icon('left')+'</button><button id="next" aria-label="Next page" '+(from+perPage>=n?'disabled':'')+'>'+icon('right')+'</button></span>':
    icon('info')+(n?'Select a product to see its calculation.':'No products shown');
  $('total').innerHTML='Order total <b>'+money(state.cost)+'</b>';
  if(pager){
    const move=delta=>{page+=delta;renderItems();$('productsBox').scrollIntoView({block:'nearest'});const next=$(delta>0?'next':'prev');(next.disabled?$(delta>0?'prev':'next'):next).focus({preventScroll:true})};
    $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
  }
}
function setCategory(all){page=0;showAll=all;renderItems()}
$('selected').onclick=()=>setCategory(false);
$('all').onclick=()=>setCategory(true);
$('search').oninput=()=>{page=0;renderItems()};
$('columns').onclick=event=>{
  const button=event.target.closest('button');if(!button)return;
  descending=button.dataset.key===sortBy&&!descending;sortBy=button.dataset.key;page=0;renderItems();
};
$('list').onclick=event=>{
  const row=event.target.closest('tr.item');
  if(row)detail(state.items[Number(row.dataset.index)]);
};
$('budget').oninput=refresh;
$('scenario').onchange=$('algo').onchange=refresh;
$('presets').onclick=event=>{
  const button=event.target.closest('button');
  if(button){$('budget').value=button.dataset.amount;refresh()}
};
$('reset').onclick=()=>{
  $('seed').value=seeds[0];$('stable').checked=true;$('hc').checked=true;
  $('budget').value=500;$('search').value='';method='updated';
  showAll=false;sortBy='';descending=false;refresh();tell('Default plan restored.');
};

// Keep edits local to the dialog until Apply is selected.
function tell(text){
  const el=$('notice');
  el.textContent=text;el.className='toast';
  clearTimeout(tell.timer);
  tell.timer=setTimeout(()=>{el.textContent='';el.className='sr'},3600);
}
const form=$('expForm');
function markChoices(){
  for(const radio of form.querySelectorAll('input')){
    const choice=radio.closest('label');
    choice.classList.toggle('chosen',radio.checked);
    choice.classList.toggle('disabled',radio.disabled);
  }
}
function choose(mode){
  form.elements.method.value=mode;
  markChoices();
}
function openPanel(dialog){
  dialog.showModal();
  dialog.scrollTop=0;
  document.body.classList.add('locked');
}
$('opts').onclick=()=>{choose(method);openPanel($('experiments'))};
form.onchange=markChoices;
$('restore').onclick=()=>choose('updated');
form.onsubmit=event=>{
  event.preventDefault();
  method=form.elements.method.value;
  $('experiments').close();refresh();
};
document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('dialog').forEach(d=>{
  d.addEventListener('close',()=>document.body.classList.remove('locked'));
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
});
function modal(title,html,style){
  $('drawer').className=style||'';
  $('dh').innerHTML=title;
  $('body').innerHTML=html;
  openPanel($('drawer'));
}
function facts(list){
  return '<dl>'+list.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
}
function detail(p){
  const why=!p.days?'No usable history. Review this product manually.':
    !p.gap?'Current stock covers the estimated week.':
    !p.packs?'This order leaves the shortage open. Other products took priority or the purchase exceeded the remaining budget.':
    'The order covers <b>'+p.cover+' of '+p.gap+'</b> estimated missing units.'+
    (p.units>p.gap?' The pack adds '+plural(p.units-p.gap,'extra unit')+' beyond the estimate.':'');
  const rows=[
    ['Sales history','Days '+p.start+'–'+p.end+' · '+plural(p.days,'usable day')],
    ['Average daily sales',p.sold+' ÷ '+p.days+' = '+(p.sold/p.days).toFixed(2)],
    ['7-day estimate, rounded up',plural(p.weekly,'unit')],
    ['Stock at the end of Day 90',plural(p.stock,'unit')],
    ['Estimated shortage',plural(p.gap,'unit')]
  ];
  modal(productArt(p)+'<span>'+esc(p.name)+'<small>'+esc(p.id)+' · '+esc(p.cat)+'</small></span>',
    '<h3>Demand estimate</h3>'+(p.days?facts(rows):'<p>No usable sales records.</p>')+
    (p.days&&p.end!==(method==='fixed'?62:90)?'<p class="hint">The selected period had no fully stocked days. The planner used the latest available earlier period.</p>':'')+
    '<h3>Recommended purchase</h3>'+facts([
      ['Units to add',p.packs+' × '+p.pack+' = '+plural(p.units,'unit')],
      ['Purchase cost',p.packs+' × '+money(p.price)+' = '+money(p.cost)]])+
    '<div class="note">'+why+'</div>'+
    '<h3>Test week <span>Days 91–97</span></h3>'+
    '<div class="units">'+[['Requested',p.requests],['Fulfilled',p.filled],['Unfulfilled',p.requests-p.filled],['Closing stock',p.closing]]
    .map(([label,value])=>'<div>'+label+'<b>'+fmt(value)+'</b></div>').join('')+'</div>','details');
}
function csv(name,rows){
  const raw=rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.download=name+'.csv';
  a.href=URL.createObjectURL(new Blob(['\ufeff'+raw],{type:'text/csv;charset=utf-8'}));a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function exportPlan(s){
  const fields=['id','name','cat','stock','start','end','days','sold','weekly','gap','pack','price','packs','units','cost','cover','requests','filled','closing'];
  const info=[s.key,s.budget,s.algo,s.method,s.single?'single':'pack'];
  csv('SupplyPilot-'+info.join('-'),[['dataset','budget_php','algorithm','estimate','soap',...fields],...s.items.map(p=>[...info,...fields.map(k=>p[k])])]);
}
$('export').onclick=()=>exportPlan(state);
$('trace').onclick=()=>{
  const s=state,hc=s.algo==='hc',first=hc?s.steps[0][1]:0;
  const steps=hc?s.steps:[['Empty order',0,0],...s.steps];
  const names=Object.fromEntries(s.items.map(p=>[p.id,p.name]));
  const moves=steps.map(([move,score,cost],i)=>{
    const title=move.replace(/P\d{3}/g,id=>names[id]||id);
    const old=i?steps[i-1][1]:score;
    return '<tr><td>'+i+'</td><td>'+esc(title)+'</td><td><b>'+score+'</b></td><td class="gain">'+(score>old?'+'+(score-old):'—')+'</td><td>'+money(cost)+'</td></tr>';
  }).join('');
  modal(icon('steps')+'<span>Search steps<small>'+algName(s.algo)+' · '+money(s.budget)+' budget · Seed '+$('seed').value+'</small></span>',
    '<div class="trace-summary"><div>Initial coverage<b>'+first+' units</b></div><div>Final coverage<b>'+fmt(s.score)+' units</b></div><div>Accepted moves<b>'+fmt(steps.length-1)+'</b></div></div>'+
    '<p>'+(hc?'Hill Climbing starts with a shuffled order. Each step adds a pack or swaps one pack for another. A tie in coverage is accepted only if it lowers the cost.':'Greedy adds the affordable pack that covers the most additional shortage per peso. It keeps every earlier purchase.')+'</p>'+
    '<div class="trace-list"><table aria-label="Purchasing moves"><thead><tr><th>Step</th><th>Purchase change</th><th>Covered</th><th>Gain</th><th>Cost</th></tr></thead><tbody>'+moves+'</tbody></table></div>'+
    '<p class="hint">'+(hc?'No feasible one-pack addition or exchange improves this order further.':'No other affordable purchase covers an additional shortage unit.')+'</p>','trace');
};
$('explain').onclick=()=>modal(icon('help')+'How it works',
  '<h3>Build a 7-day order</h3><p>Choose a weekly budget, demand scenario, dataset seed and algorithm. A seed identifies one simulated store history. Use the same seed and settings to compare the two algorithms.</p>'+
  '<h3>Estimate the shortage</h3><p>Multiply average daily sales by seven and round up. Subtract Day 90 stock. Each purchased unit covers at most one missing unit of that product. Extra units stay in inventory.</p>'+
  '<h3>Compare purchasing decisions</h3><p>Hill Climbing improves an initial order through additions and exchanges. Greedy chooses the greatest additional coverage per peso. Open Search steps to see how the order changed.</p>'+
  '<h3>Check the test week</h3><p>After planning, SupplyPilot replays requests for Days 91–97. Fulfillment counts the units supplied from existing stock and new purchases, divided by all requested units.</p>'+
  '<h3>Explore the experiments</h3><p>A study run matches a saved Python result. Other combinations are custom runs. Change the sales history under Demand estimate. Open Study results to compare the algorithms, demand estimates and pack sizes.</p>'+
  '<div class="note">The planner works offline with synthetic data. Export plan saves all 100 products as a CSV, including their test-week outcomes.</div>','guide-dialog');

// The study view always reads the saved aggregate results, independently of the live plan.
const comparisons={
  hc_minus_greedy:['updated','greedy','Hill Climbing','Greedy','Hill Climbing and Greedy use the same inventory, forecasts, pack sizes and test-week requests.'],
  updated_minus_fixed:['updated','fixed','Updated','Earlier','Hill Climbing uses Days 63–90 or Days 35–62 under changing demand. Both use Day 90 stock.'],
  adjusted_minus_ordinary:['updated','ordinary','Adjusted','All days','Hill Climbing estimates demand using fully stocked days or every day from Days 63–90.'],
  single_minus_pack:['single','updated','Single bars','Packs of six','Only Bar Soap (P056) changes. Each bar costs ₱25, sold individually or in packs of six. Fulfillment covers all 100 products.']
};
const signed=n=>(n>0?'+':'')+n.toFixed(2);
let exportRows;
function study(){
  const type=choiceOf('comparison'),[a,b,first,second,description]=comparisons[type];
  const rows=data.outcomes.filter(r=>r.comparison===type);
  const value=(r,k)=>data.summary.find(s=>s.variant===k&&s.scenario===r.scenario&&s.budget===r.budget).fulfillment_pct_mean;
  const n=sum(rows.map(r=>r.n)),weighted=f=>sum(rows.map(r=>r.n*f(r)))/n;
  const diff=weighted(r=>r.diff_pp_mean);
  $('studyCaption').textContent=description;
  $('inspectPacks').hidden=type!=='single_minus_pack';
  $('pairCount').textContent=fmt(n)+' paired comparisons';
  const metrics=[[first,pct(weighted(r=>value(r,a)))],[second,pct(weighted(r=>value(r,b)))],['Mean difference',signed(diff)+' pp']];
  const headline=metrics.map(([name,val],i)=>'<div><span class="legend">'+(i<2?'<i class="key k'+i+'"></i>':'')+name+'</span><b>'+val+'</b></div>').join('');
  const figures=['stable','changing'].map(sc=>{
    const section=rows.filter(r=>r.scenario===sc);
    if(!section.length)return '';
    return '<div><h3>'+(sc==='stable'?'Stable':'Changing')+' demand</h3>'+
      section.map(r=>'<div class="group"><span>'+money(r.budget)+'</span><div>'+[a,b].map((k,i)=>{
        const v=value(r,k);
        return '<div class="bar-line"><div class="track"><div class="bar k'+i+'" style="width:'+v+'%"></div></div><b>'+pct(v)+'</b></div>';
      }).join('')+'</div></div>').join('')+'</div>';
  }).join('');
  $('chart').innerHTML='<div class="scoreline">'+headline+'</div><div class="plots '+(rows.length===3?'one':'')+'">'+figures+'</div><p class="hint">Mean share of requested units fulfilled · Scale from 0% to 100%</p>';
  exportRows=[['scenario','budget_php',a+'_pct',b+'_pct','difference_pp','wins','ties','losses']];
  const columns=['Demand','Budget',first,second,'Difference','Wins','Ties','Losses'];
  $('summary').innerHTML='<table aria-label="Paired comparison results"><thead><tr>'+columns.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>{
    exportRows.push([r.scenario,r.budget,value(r,a),value(r,b),r.diff_pp_mean,r.wins,r.ties,r.losses]);
    return '<tr>'+[r.scenario==='stable'?'Stable':'Changing',money(r.budget),pct(value(r,a)),pct(value(r,b)),signed(r.diff_pp_mean)+' pp',r.wins,r.ties,r.losses].map((t,i)=>'<td data-label="'+columns[i]+'">'+t+'</td>').join('')+'</tr>';
  }).join('')+'</tbody></table>';
  $('definition').textContent='Difference = '+first+' minus '+second+' in percentage points (pp). Wins, ties and losses count how often '+first+' fulfilled more, the same, or fewer units than '+second+'.';
}
// This supplementary comparison is separate from the regular purchase planner.
// Its preview uses the selected dataset and budget without changing the saved study.
$('inspectPacks').onclick=()=>{
  const valid=$('budget').validity.valid;
  const budget=valid?$('budget').valueAsNumber:500;
  const scenario=choiceOf('scenario'),seed=$('seed').value;
  const key=scenario+'-'+seed;
  const plans=[true,false].map(unit=>simulate(key,budget,'hc','updated',unit));
  const product=order=>order.items.find(p=>p.id==='P056');
  const soap=product(plans[0]);
  const scope=(scenario==='stable'?'Stable':'Changing')+' demand · Seed '+seed+' · '+money(budget);
  const example=!soap.days?'No sales history is available for this estimate.':
    soap.gap?'Covering the '+plural(soap.gap,'missing bar')+' would cost '+money(soap.gap*25)+' as singles or '+money(Math.ceil(soap.gap/6)*150)+' in whole packs.':
    'Current stock covers the forecast. Neither order needs more bars.';
  const metrics=[['Bars ordered',p=>product(p).units],['Cost of soap',p=>money(product(p).cost)],
    ['Total order cost',p=>money(p.cost)],['Shortage covered',p=>fmt(p.score)],['Units served',p=>fmt(p.served)],
    ['Store fulfillment',p=>pct(p.served*100/p.requests)]];
  const rows=metrics.map(([label,value])=>'<tr><td>'+label+'</td>'+plans.map(order=>'<td>'+value(order)+'</td>').join('')+'</tr>').join('');
  modal(icon('layers')+'<span>Pack size comparison<small>'+scope+'</small></span>',
    '<p>This example uses Hill Climbing and the adjusted estimate for Days 63–90. '+(valid?'Change the seed or budget in the planner to try another order.':'A sample budget of ₱500 is shown until the planner has a valid amount.')+'</p>'+
    '<div class="note"><b>Bar Soap · P056</b><br>'+soap.stock+' in stock · '+(soap.weekly??'N/A')+' forecast. '+example+'</div>'+
    '<table><thead><tr><th>Order details</th><th>Singles</th><th>Packs of 6</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<div class="actions"><button class="btn" id="exportSingles">'+icon('download')+'Export singles</button><button class="btn" id="exportPacks">'+icon('download')+'Export packs</button></div>', 'pack-report');
  $('exportSingles').onclick=()=>exportPlan(plans[0]);
  $('exportPacks').onclick=()=>exportPlan(plans[1]);
};
$('download').onclick=()=>csv('SupplyPilot-'+choiceOf('comparison'),exportRows);
$('comparison').onchange=study;
for(const id of ['planner','study'])$(id+'Nav').onclick=()=>{
  for(const name of ['planner','study']){
    $(name).hidden=name!==id;
    if(name===id)$(name+'Nav').setAttribute('aria-current','page');
    else $(name+'Nav').removeAttribute('aria-current');
  }
  document.title='SupplyPilot · '+(id==='planner'?'Purchase planner':'Study results');
  if(id==='study')study();
  window.scrollTo(0,0);
};
refresh();
