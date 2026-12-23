'use strict';
// Embedded data are produced by the Python study. No file server or network is required.
const data=Object(/*DATA*/);
const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-PH'), money=n=>'₱'+fmt(n), pct=n=>n.toFixed(2)+'%';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={export:'M12 3v12m-5-5 5 5 5-5M4 14v6h16v-6',settings:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h7m4 0h7M7 4v4m10 8v4m-7-10v4',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',box:'m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10m-5-17 9 5',target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-4 0v4h4',bag:'M4 7h16l1 14H3L4 7Zm5 2V6a3 3 0 0 1 6 0v3',chart:'M4 3v17h17M7 15l4-5 4 3 6-8',wallet:'M20 8H5a2 2 0 0 1 0-4h12v4M3 6v13h17V8m0 4h-5v4h5',right:'m9 6 6 6-6 6',jar:'M7 3h10M8 3v4l-2 3v10h12V10l-2-3V3M6 12h12M6 17h12',cup:'M5 6h13v8a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5V6Zm13 2h2a3 3 0 0 1 0 6h-2M4 22h15M9 2v1m4-1v1',egg:'M20 14a8 8 0 1 1-16 0C4 9 8 2 12 2s8 7 8 12ZM8 14q0 3 3 4'};
function icon(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'}
document.querySelectorAll('i[data-icon]').forEach(t=>t.outerHTML=icon(t.dataset.icon));
for(let n=1001;n<=1030;n++)$('seed').add(new Option(n,n));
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
let state,showAll=false;
function metric(title,value,iconKey,caption,dark=false){
 return '<div class="panel metric '+(dark?'dark':'')+'"><div class="row">'+title+icon(iconKey)+'</div><div class="number">'+value+'</div>'+caption+'</div>';
}
function refresh(){
 const valid=$('budget').checkValidity();
 $('error').hidden=valid;$('output').hidden=!valid;$('export').disabled=!valid;
 if(!valid)return;
 const key=$('scenario').value+'-'+$('seed').value, algo=$('algo').value;
 const method=$('method').value,single=$('soap').value==='single';
 const s=state=simulate(key,Number($('budget').value),algo,method,single);
 const other=simulate(key,s.budget,algo==='hc'?'greedy':'hc',method,single);
 const used=s.budget?100*s.cost/s.budget:0;
 $('cards').innerHTML=metric('Purchasing cost',money(s.cost),'wallet','<div class="progress"><div style="width:'+used+'%"></div></div><small>'+money(s.left)+' left of '+money(s.budget)+'</small>',true)+
 metric('Products to buy',s.ordered+' <small>of '+s.items.length+'</small>','bag','<small>'+sum(s.q)+' packs · '+fmt(s.bought)+' retail units</small>')+
 metric('Shortage covered',fmt(s.score)+' <small>units</small>','target','<small>Of '+fmt(s.gap)+' estimated missing units</small>')+
 metric('Test week fulfillment',pct(100*s.served/s.requests),'chart','<div class="other">'+(algo==='hc'?'Greedy':'Hill Climbing')+' &nbsp;<b>'+pct(100*other.served/other.requests)+'</b></div><div class="desc">'+fmt(s.served)+' of '+fmt(s.requests)+' units served</div>');
 $('selected').textContent='To buy ('+s.ordered+')';
 const studyVariant=algo==='greedy'?(method==='updated'&&!single?'greedy':null):
   (single?(method==='updated'?'single':null):method);
 const ref=data.reference[key+'-'+s.budget+'-'+studyVariant];
 const match=ref&&ref.every((x,i)=>x===[s.cost,s.score,s.served,s.closing][i]);
 $('context').textContent=(match?'Study run':'Custom run')+' · '+$('method').selectedOptions[0].text+
   (single?' · Single bars':' · Soap in packs')+' · Evaluated on Days 91–97';
 renderItems();
}
function renderItems(){
 const query=$('search').value.trim().toLowerCase();
 const visible=state.items.filter(p=>(showAll||p.packs)&&(p.id+' '+p.name+' '+p.cat).toLowerCase().includes(query));
 $('all').classList.toggle('active',showAll);$('selected').classList.toggle('active',!showAll);
 $('list').innerHTML=visible.map(p=>{
  const symbol=p.id==='P099'?'egg':p.cat.startsWith('Coffee')?'cup':p.cat==='Condiments'?'jar':'box';
  return '<tr class="item" data-index="'+p.i+'"><td><div class="inline"><span class="symbol c'+(p.i%4)+'">'+icon(symbol)+'</span><button><span class="name">'+esc(p.name)+'</span><span class="sku">'+esc(p.id)+' · '+money(p.price)+' / pack</span></button></div></td>'+
  [p.stock,p.weekly??'N/A',p.gap,p.pack,'<span class="packs">'+p.packs+(p.packs===1?' pack':' packs')+'</span>',p.units,'<b>'+money(p.cost)+'</b>',icon('right')].map(x=>'<td>'+x+'</td>').join('')+'</tr>';
 }).join('')||'<tr><td colspan="9"><div class="empty">'+(query?'No products match your search.':'No eligible purchase fits this budget. Try a larger amount or view all products.')+'</div></td></tr>';
 $('count').textContent=visible.length+' products shown · Select a row to see its calculation';
}
function modal(title,html){$('dh').textContent=title;$('body').innerHTML=html;$('drawer').showModal();$('drawer').scrollTop=0}
function facts(list){return '<div class="facts">'+list.map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('')+'</div>'}
function detail(p){
 const why=!p.days?'No fully available day in this period or earlier. This product needs manual review.':
 !p.gap?'Existing stock covers the estimated week.':
 !p.packs?'The order leaves this gap open. The algorithm allocated the budget to other products or could not afford a pack.':
 'This purchase covers '+p.cover+' of '+p.gap+' estimated missing units.'+(p.units>p.gap?' The pack size adds '+(p.units-p.gap)+' extra.':'');
 modal(p.name,'<small>'+esc(p.id)+' · '+esc(p.cat)+'</small><h3>1. Estimate the week</h3>'+
 (p.days?facts([['Days '+p.start+'–'+p.end+' · usable days',p.days],['Average daily sales',p.sold+' ÷ '+p.days+' = '+(p.sold/p.days).toFixed(2)],['Weekly estimate, rounded up',p.weekly+' units'],['Stock on Day 90',p.stock+' units'],['Estimated shortage',p.gap+' units']]):'<p>Insufficient sales history.</p>')+
 '<h3>2. Choose whole packs</h3>'+facts([['Purchase',p.packs+' × '+p.pack+' units'],['Expense',p.packs+' × '+money(p.price)+' = '+money(p.cost)]])+
 '<div class="note">'+why+'</div><h3>3. Replay the test week</h3>'+facts([['Requested',p.requests],['Fulfilled',p.filled],['Unfulfilled',p.requests-p.filled],['Closing stock',p.closing]]));
}
function csv(name,rows){
 const raw=rows.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.download=name+'.csv';
 a.href=URL.createObjectURL(new Blob(['\ufeff'+raw],{type:'text/csv;charset=utf-8'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
$('export').onclick=()=>{
 const fields=['id','name','cat','stock','start','end','days','sold','weekly','gap','pack','price','packs','units','cost','cover','requests','filled','closing'];
 const s=state,info=[s.key,s.budget,s.algo,s.method,s.single?'single':'pack'];
 csv('SupplyPilot-'+info.join('-'),[['dataset','budget_php','algorithm','estimate','soap',...fields],...s.items.map(p=>[...info,...fields.map(k=>p[k])])]);
};
$('trace').onclick=()=>modal('Search steps','<p>'+($('algo').value==='hc'?'The first row is the seeded starting order. Each exchange replaces one pack. Equal coverage requires lower cost.':'Each step adds the affordable pack with the most additional coverage per peso.')+'</p><table><thead><tr><th>Move</th><th>Covered</th><th>Cost</th></tr></thead><tbody>'+state.steps.map(([name,units,cost])=>'<tr><td>'+esc(name)+'</td><td>'+units+'</td><td>'+money(cost)+'</td></tr>').join('')+'</tbody></table>');
$('explain').onclick=()=>modal('How it works','<h3>Plan for seven days</h3><p>The planner uses real calculations on synthetic transaction histories. Adjusted estimates exclude days that ended with no stock. Fully available days with no sales stay in the average. A pack is one supplier unit, which may contain just one item.</p><h3>Compare purchasing lists</h3><p>Hill Climbing starts with a shuffled feasible order, then adds or exchanges packs. Greedy buys one pack at a time according to extra shortage covered per peso. Only the estimated shortage earns credit.</p><h3>Check what happened</h3><p>Fulfillment is the share of all requested units served from existing stock plus purchases during Days 91–97. The planner cannot use those requests to choose products. Select any row to see the numbers.</p><p>Budgets of ₱500, ₱1,500 and ₱3,000 are the study conditions. Other budgets are exploratory. The CSV export includes all products and the test-week outcomes.</p>');
$('list').onclick=e=>{const row=e.target.closest('tr.item');if(row)detail(state.items[Number(row.dataset.index)])};
$('close').onclick=()=>$('drawer').close();
$('opts').onclick=()=>{$('extra').hidden=!$('extra').hidden;$('opts').setAttribute('aria-expanded',String(!$('extra').hidden))};
$('reset').onclick=()=>{for(const id of ['seed','scenario','algo','method','soap'])$(id).selectedIndex=0;$('budget').value=500;$('search').value='';showAll=false;refresh()};
$('search').oninput=renderItems;
$('selected').onclick=()=>{showAll=false;renderItems()};$('all').onclick=()=>{showAll=true;renderItems()};
$('budget').oninput=refresh;
for(const id of ['scenario','seed','algo','method','soap'])$(id).onchange=refresh;
const comparisons={
 hc_minus_greedy:['updated','greedy','Hill Climbing','Greedy','Both planners use the same stock, sales estimates, packaging and test-week requests.'],
 updated_minus_fixed:['updated','fixed','Updated','Earlier','Hill Climbing with Days 63–90 vs. Days 35–62 under changing demand. Both use Day 90 inventory.'],
 adjusted_minus_ordinary:['updated','ordinary','Adjusted','All days','Hill Climbing using fully available days vs. all 28 days, including stockouts.'],
 single_minus_pack:['single','updated','Single bars','Packs of six','Only bar soap changes. Both options cost ₱25 per bar. Fulfillment covers the entire store.']
};
let exportRows;
function study(){
 const type=$('comparison').value,[a,b,first,second,description]=comparisons[type];
 const rows=data.outcomes.filter(r=>r.comparison===type);
 const value=(r,k)=>data.summary.find(s=>s.variant===k&&s.scenario===r.scenario&&s.budget===r.budget).fulfillment_pct_mean;
 const signed=n=>(n>0?'+':'')+n.toFixed(2);
 const n=sum(rows.map(r=>r.n)), diff=sum(rows.map(r=>r.n*r.diff_pp_mean))/n;
 $('studyCaption').textContent=description;
 let html='<div class="row findings"><div class="inline legend"><span><i class="chip"></i>'+first+'</span><span><i class="chip blue"></i>'+second+'</span></div><b>'+signed(diff)+' pp across '+n+' pairs</b></div><div class="barChart">';
 for(const sc of ['stable','changing']){
   const section=rows.filter(r=>r.scenario===sc);
   if(!section.length)continue;
   html+='<div><h3>'+(sc==='stable'?'Stable':'Changing')+' demand</h3>';
   for(const r of section){
     html+='<div class="cluster"><span>'+money(r.budget)+'</span><div>'+[a,b].map(k=>'<div class="track"><div class="bar '+(k===b?'alt':'')+'" style="width:'+value(r,k)+'%">'+pct(value(r,k))+'</div></div>').join('')+'</div></div>';
   }
   html+='</div>';
 }
 $('chart').innerHTML=html+'</div><small>Mean fulfillment · Scale from 0% to 100%</small>';
 exportRows=[['scenario','budget_php',a+'_pct',b+'_pct','difference_pp','wins','ties','losses']];
 $('summary').innerHTML='<div class="scroll"><table><thead><tr>'+['Scenario','Budget',first,second,'Difference','Wins','Ties','Losses'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>{
   exportRows.push([r.scenario,r.budget,value(r,a),value(r,b),r.diff_pp_mean,r.wins,r.ties,r.losses]);
   return '<tr>'+[r.scenario==='stable'?'Stable':'Changing',money(r.budget),pct(value(r,a)),pct(value(r,b)),signed(r.diff_pp_mean)+' pp',r.wins,r.ties,r.losses].map(t=>'<td>'+t+'</td>').join('')+'</tr>';
 }).join('')+'</tbody></table></div>';
}
$('download').onclick=()=>csv('SupplyPilot-'+$('comparison').value,exportRows);
$('comparison').onchange=study;
for(const id of ['planner','study'])$(id+'Nav').onclick=()=>{
 for(const name of ['planner','study']){$(name).hidden=name!==id;$(name+'Nav').classList.toggle('active',name===id)}
 if(id==='study')study();
};
refresh();
