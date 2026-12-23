"""Independent ledger replay and accounting checks, using raw transaction order."""
from collections import defaultdict, Counter
from math import isclose
from statistics import mean
from itertools import groupby
from .common import DATA, OUT, SEEDS, SCENARIOS, BUDGETS, catalog, dataset, rows


def check(condition, message):
    if not condition:
        raise ValueError(message)


def replay(items, folder):
    codes = [p.sku for p in items]
    receipts, sold = Counter(), Counter()
    previous = (0, '')
    for r in rows(folder/'receipts.csv'):
        receipts[int(r['day']),r['sku']] += int(r['units'])
    for r in rows(folder/'sales.csv'):
        d = int(r['day'])
        check((d,r['time'])>=previous and '08:00:00'<=r['time']<'20:00:00' and
              1<=int(r['sold'])<=3 and d<=90, 'Sale date, time or size')
        previous = (d,r['time'])
        sold[d,r['sku']] += int(r['sold'])
    stock = dict.fromkeys(codes,0)
    n = 0
    for a in rows(folder/'audit.csv'):
        key = (int(a['day']), a['sku'])
        check(key==(1+n//len(items),codes[n%len(items)]),'Missing/repeated product day')
        sku = key[1]
        stock[sku] += receipts[key]
        check(stock[sku]==int(a['opening']) and sold[key]==int(a['sold']) and
              min(stock[sku],int(a['requested']))==sold[key] and
              sold[key]+int(a['missed'])==int(a['requested']),'Inconsistent sales ledger')
        stock[sku] -= sold[key]
        check(stock[sku]==int(a['closing'])>=0,'Invalid daily balance')
        n += 1
    check(n==9000, 'Incomplete history')
    requests=[]
    for r in rows(folder/'holdout.csv'):
        check(91<=int(r['day'])<=97 and '08:00:00'<=r['time']<'20:00:00'
              and 1<=int(r['requested'])<=3,'Invalid held-out transaction')
        requests.append((r['sku'],int(r['requested'])))
    return stock,requests


def verify_all():
    products = catalog()
    pmap = {p.sku:p for p in products}
    runs = {r['run_id']:r for r in rows(OUT/'runs.csv')}
    expected = {f'{s}-{seed}-{b}-{v}' for s in SCENARIOS for seed in SEEDS for b in BUDGETS
                for v in (['updated','greedy','ordinary','single']+(['fixed'] if s=='changing' else []))}
    check(set(runs)==expected and len(list(rows(OUT/'runs.csv')))==810,'Missing or duplicate runs')
    check(sum(r['experiment']=='main' for r in runs.values())==360,'Main run count')
    processed, current, histories = set(), None, 0
    for key, group in groupby(rows(OUT/'orders.csv'), key=lambda r:r['run_id']):
        run = runs[key]
        case = (run['scenario'],int(run['seed']))
        if current!=case:
            stock, requests = replay(products,dataset(*case))
            current = case
            histories += 1
        check(key not in processed,'Duplicate run')
        processed.add(key)
        listing = list(group)
        check([r['sku'] for r in listing]==list(pmap),'Incorrect product set')
        cost = covered = bought = 0
        inventory = stock.copy()
        for line in listing:
            sku=line['sku']
            p=pmap[sku]
            units, price = (1,25) if sku=='P056' and run['variant']=='single' else (p.pack,p.price)
            n = int(line['packs'])
            shortage=max(0,int(line['weekly'] or 0)-stock[sku])
            check(stock[sku]==int(line['stock']) and 0<=n<=(shortage+units-1)//units,key+' cap')
            check(int(line['pack_php'])==price and int(line['pack_units'])==units
                  and int(line['shortage'])==shortage and int(line['spend_php'])==n*price
                  and int(line['purchased'])==n*units
                  and int(line['covered'])==min(shortage,n*units),key+' product')
            cost += n*price
            covered += min(n*units,shortage)
            bought += n*units
            inventory[sku]+=n*units
        count,filled=Counter(),Counter()
        for sku,n in requests:
            take=min(inventory[sku],n)
            inventory[sku]-=take
            count[sku]+=n
            filled[sku]+=take
        for r in listing:
            sku = r['sku']
            check((count[sku],filled[sku],inventory[sku])==
                  tuple(int(r[k]) for k in ('requested','fulfilled','closing')),key+' replay')
        check(cost==int(run['cost_php'])<=int(run['budget']) and
              covered==int(run['coverage']) and bought==int(run['bought_units']) and
              sum(inventory.values())==int(run['remaining_units']) and
              filled.total()==int(run['fulfilled']) and count.total()==int(run['requested']) and
              count.total()-filled.total()==int(run['unfulfilled']) and
              isclose(100*filled.total()/count.total(),float(run['fulfillment_pct'])),key+' totals')
    check(processed==expected and histories==60,'Missing order records')
    pairs = list(rows(OUT/'pairs.csv'))
    check(Counter(p['comparison'] for p in pairs)==
          dict(hc_minus_greedy=180, updated_minus_fixed=90,adjusted_minus_ordinary=180,
               single_minus_pack=180),'Pair counts')
    for p in pairs:
        first, second = runs[p['first']], runs[p['second']]
        diff = int(first['fulfilled']) - int(second['fulfilled'])
        check(all(first[k]==second[k] for k in ['seed','scenario','budget','requested'])
              and p['result']==('W' if diff>0 else 'L' if diff<0 else 'T')
              and isclose(float(p['diff_pp']), 100*diff/int(first['requested']),abs_tol=1e-10),'Pair mismatch')
    for row in rows(OUT/'summary.csv'):
        sample = [r for r in runs.values() if all(r[k]==row[k] for k in ['scenario','budget','variant'])]
        check(len(sample)==30 and all(abs(float(row[k])-mean(float(r[k[:-5]]) for r in sample))<0.000001
              for k in row if k.endswith('_mean')), 'Summary mismatch')
    print('PASS | 60 histories, 540,000 SKU-days, 810 plans, 81,000 product rows, 630 pairs.')
    print('All budgets and pack limits respected. Held-out requests replayed in transaction order.')
