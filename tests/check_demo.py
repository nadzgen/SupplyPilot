"""Optional developer check. Node.js is used only for the offline JS math, without a browser."""
import csv
import json
from pathlib import Path
import subprocess
import shutil
root = Path(__file__).resolve().parents[1]
if not shutil.which('node'):
    raise SystemExit('Install Node.js to run this optional cross-check.')
source=(root/'SupplyPilot.html').read_text(encoding='utf-8').split('<script>')[1].split('</script>')[0]
pure=source[source.index('const data='):source.index('const $=')]+source[source.index('const sum='):source.index('let state,')]
test="""
const result={};
for(const [key,ref] of Object.entries(data.reference)){
  const [s,k,b,v]=key.split('-');
  const a=simulate(s+'-'+k,Number(b),v==='greedy'?'greedy':'hc',
       v==='fixed'||v==='ordinary'?v:'updated',v==='single');
  if(!ref.every((x,i)=>x===[a.cost,a.score,a.served,a.closing][i]))throw Error(key);
  result[key]=a.q;
}
for(const budget of [0,1,239,1234,100000]){
 for(const algo of ['hc','greedy']){
  const plan=simulate('stable-1001',budget,algo,'updated',false);
  if(plan.cost>budget||plan.left<0||plan.score>plan.gap)throw Error('Budget');
 }
}
console.log(JSON.stringify(result));
"""
subprocess.run(['node','--check'],input=source,text=True,check=True,encoding='utf-8')
all_orders=json.loads(subprocess.check_output(['node'],input=pure+test,text=True,encoding='utf-8'))
assert len(all_orders)==810
with open(root/'results'/'orders.csv',encoding='utf-8-sig',newline='') as f:
    count = 0
    for r in csv.DictReader(f):
        assert all_orders[r['run_id']][int(r['sku'][1:])-1]==int(r['packs'])
        count += 1
assert count==81000
print('PASS | Offline JS matches all 810 Python orders and all 81,000 SKU decisions.')
