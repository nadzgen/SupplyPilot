"""Paired design. Plans are frozen before reading the held-out week."""
from dataclasses import replace
from statistics import mean, stdev
import json

from .common import (DATA, OUT, ROOT, SEEDS, BUDGETS, SCENARIOS, SOAP, catalog,
                     rows, dataset, write)
from .history import forecast, reconstruct
from .planner import hill_climb, greedy, details, order

METRICS = ('fulfillment_pct', 'unfulfilled', 'cost_php', 'remaining_units',
           'coverage', 'fulfilled', 'requested', 'bought_units', 'left_php',
           'soap_units', 'soap_php', 'increase', 'decrease', 'unchanged')
MODES = ('updated', 'ordinary', 'single', 'fixed')


def versions(items, records, scenario):
    current = forecast(items, records)
    single = tuple(replace(n, product=replace(n.product, pack=1, price=25))
                   if n.product.sku == SOAP else n for n in current)
    variants = {'updated': current, 'ordinary': forecast(items, records, adjusted=False),
                'single': single}
    if scenario == 'changing':
        variants['fixed'] = forecast(items, records, end=62)
    return variants


def held_out(items, folder):
    # No restocking, returns or substitution in the test week. Summing requests
    # by product before applying the available stock gives the same unit counts.
    result = {p.sku: 0 for p in items}
    for r in rows(folder / 'holdout.csv'):
        if not 91 <= int(r['day']) <= 97 or not 1 <= int(r['requested']) <= 3:
            raise ValueError(f'Invalid holdout row {r}')
        result[r['sku']] += int(r['requested'])
    return result


def evaluate(info, needs, plan, requests, group, line_items, actions):
    spent = plan.cost
    bought = {x: 0 for x in ('increase','decrease','unchanged')}
    served = closing = bars = soap_php = 0
    for row in details(needs, plan):
        sku = row['sku']
        available = row['stock'] + row['purchased']
        filled = min(available, requests[sku])
        served += filled
        closing += available-filled
        bought[group[sku]] += row['purchased']
        if sku == SOAP:
            bars, soap_php = row['purchased'], row['spend_php']
        line_items.append(dict(run_id=info['run_id'], **row, requested=requests[sku],
                               fulfilled=filled, closing=available-filled))
    for step, (action, old, new, score, cost) in enumerate(plan.steps):
        actions.append(dict(run_id=info['run_id'], step=step, action=action,
                            drop_sku=old, add_sku=new, coverage=score, cost_php=cost))
    total = sum(requests.values())
    if not total:
        raise ValueError('Undefined fulfillment rate for a week without requests.')
    return dict(**info, requested=total, fulfilled=served, fulfillment_pct=100*served/total,
                unfulfilled=total-served, cost_php=spent, left_php=info['budget']-spent,
                remaining_units=closing, coverage=plan.coverage, bought_units=sum(bought.values()),
                skus_ordered=sum(x>0 for x in plan.packs), soap_units=bars, soap_php=soap_php,
                **bought, fallback_skus=sum(n.fallback and n.days>0 for n in needs),
                no_history=sum(n.days == 0 for n in needs))


def stats(records, metrics=METRICS):
    result = {}
    for metric in metrics:
        values = [r[metric] for r in records]
        result[metric+'_mean'] = round(mean(values), 6)
        result[metric+'_sd'] = round(stdev(values), 6)
    return result


def pair(name, a, b):
    # Always compute first minus second. Use raw counts for exact W/T/L.
    if any(a[f] != b[f] for f in ('scenario','seed','budget','requested')):
        raise ValueError('Unmatched conditions.')
    diff = a['fulfilled']-b['fulfilled']
    return dict(comparison=name, scenario=a['scenario'], seed=a['seed'], budget=a['budget'],
                first=a['run_id'], second=b['run_id'], result='W' if diff>0 else 'L' if diff<0 else 'T',
                diff_pp=a['fulfillment_pct']-b['fulfillment_pct'], diff_served=diff,
                cost_diff=a['cost_php']-b['cost_php'], coverage_diff=a['coverage']-b['coverage'])


def summaries(runs, pairs):
    groups, outcomes = [], []
    for sc in SCENARIOS:
        for b in BUDGETS:
            def match(r):
                return r['scenario'] == sc and r['budget'] == b
            for name in (*MODES, 'greedy'):
                subset = [r for r in runs if match(r) and r['variant']==name]
                if subset:
                    groups.append(dict(scenario=sc, budget=b, variant=name,
                                       n=len(subset), **stats(subset)))
            for name in ('hc_minus_greedy','updated_minus_fixed','adjusted_minus_ordinary',
                         'single_minus_pack'):
                subset = [r for r in pairs if match(r) and r['comparison']==name]
                if subset:
                    counts = [sum(r['result']==key for r in subset) for key in 'WTL']
                    outcomes.append(dict(comparison=name,scenario=sc,budget=b,n=len(subset),
                                         wins=counts[0], ties=counts[1], losses=counts[2],
                                         **stats(subset, ('diff_pp','diff_served','cost_diff','coverage_diff'))))
    return groups, outcomes


def tables(runs, pairs, summaries, outcomes):
    """Unrounded calculations. Table numbers correspond to the paper draft."""
    index = {(r['scenario'], r['budget'], r['variant']): r for r in summaries}
    by_pair = {(r['scenario'],r['budget'],r['comparison']): r for r in outcomes}
    t7, t8, t9, t10, t12 = [], [], [], [], []
    for s in SCENARIOS:
        for b in BUDGETS:
            def comparison(first, second, kind):
                x = dict(scenario=s, budget=b)
                for v in (first, second):
                    for stat in ('mean', 'sd'):
                        x[v+'_'+stat+'_pct'] = index[s,b,v]['fulfillment_pct_'+stat]
                return dict(**x, difference_pp=by_pair[s,b,kind]['diff_pp_mean'])
            t7.append(comparison('updated','greedy','hc_minus_greedy'))
            t12.append(comparison('updated','ordinary','adjusted_minus_ordinary'))
            if s == 'changing':
                t10.append(comparison('updated','fixed','updated_minus_fixed'))
            for v in ('updated','greedy'):
                a = index[s,b,v]
                t8.append({k:a[k] for k in a if k in ('scenario','budget','variant')
                           or k.startswith(('unfulfilled_', 'cost_php_', 'remaining_units_', 'coverage_'))})
            r = by_pair[s,b,'hc_minus_greedy']
            t9.append({k:r[k] for k in ('scenario','budget','wins','ties','losses','n')})
    def average(key, variant, changing):
        return mean(r[key] for r in runs if r['variant']==variant
                    and (not changing or r['scenario']=='changing'))
    def compare_averages(keys, first, second, changing):
        for key in keys:
            a, b = average(key, first, changing), average(key, second, changing)
            yield {'metric': key, first:round(a,6), second:round(b,6), 'difference':round(a-b,6)}
    t11 = compare_averages(('increase','decrease','unchanged'),'updated','fixed',True)
    t13 = compare_averages(('soap_units','soap_php','cost_php','left_php','fulfillment_pct'),
                           'single','updated',False)
    for number, records in enumerate((t7,t8,t9,t10,t11,t12,t13),7):
        write(OUT / f'table_{number:02}.csv',records)


def run_all():
    items = catalog()
    if not any(p.sku==SOAP and p.pack==6 and p.price==150 for p in items):
        raise ValueError('Study baseline requires P056 in 6-bar packs at PHP 150.')
    group = {r['sku']:r['change_group'] for r in rows(DATA/'scenarios.csv')}
    runs, pairs, lines, trace = [], [], [], []
    browser = {'items': [[p.sku,p.name,p.category,p.pack,p.price] for p in items],
               'datasets': {}}
    for s in SCENARIOS:
        for seed in SEEDS:
            folder = dataset(s, seed)
            records = reconstruct(items, folder)
            variants = versions(items, records, s)
            plans = {}
            for b in BUDGETS:
                for v, needs in variants.items():
                    plans[b,v] = (needs, hill_climb(needs, b, seed))
                plans[b,'greedy'] = (variants['updated'],greedy(variants['updated'], b))
            requests = held_out(items, folder)
            key = f'{s}-{seed}'
            browser['datasets'][key] = dict(
                order=order(len(items),seed), test=list(requests.values()),
                stock=[n.stock for n in variants['updated']],
                forecasts={v:[[n.start,n.end,n.days,n.sold] for n in needs]
                           for v,needs in variants.items() if v!='single'})
            for b in BUDGETS:
                results = {}
                for (budget,v), (needs, plan) in plans.items():
                    if b != budget:
                        continue
                    info = dict(run_id=f'{key}-{b}-{v}', scenario=s, seed=seed, budget=b,
                                variant=v, algorithm='Greedy' if v=='greedy' else 'HC',
                                experiment='main' if v in ('updated','greedy') else 'supplementary')
                    results[v] = evaluate(info, needs, plan, requests, group, lines, trace)
                    runs.append(results[v])
                ref = results['updated']
                pairs.append(pair('hc_minus_greedy',ref,results['greedy']))
                pairs.append(pair('adjusted_minus_ordinary',ref,results['ordinary']))
                pairs.append(pair('single_minus_pack',results['single'],ref))
                if s=='changing':
                    pairs.append(pair('updated_minus_fixed',ref,results['fixed']))
        print(f'Planned and scored {s} cases.',flush=True)
    if len(runs)!=810 or len(pairs)!=630 or len(lines)!=81000:
        raise ValueError('Incomplete study.')
    summary, outcomes = summaries(runs, pairs)
    for stem, records in [('runs',runs),('pairs',pairs),('orders',lines),('steps',trace),
                          ('summary',summary),('paired_summary',outcomes)]:
        write(OUT / (stem+'.csv'), records)
    tables(runs, pairs, summary, outcomes)
    write(OUT/'table_06.csv', (r for r in lines if r['run_id']=='stable-1001-500-updated' and r['packs']))
    browser['summary'] = summary
    browser['outcomes'] = outcomes
    browser['reference'] = {r['run_id']:[r['cost_php'],r['coverage'],r['fulfilled'],
                                         r['remaining_units']] for r in runs}
    template = (ROOT/'web'/'template.html').read_text(encoding='utf8')
    raw = json.dumps(browser,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    html = template.replace('/*SCRIPT*/', (ROOT/'web'/'app.js').read_text(encoding='utf8'))
    (ROOT/'SupplyPilot.html').write_text(html.replace('/*DATA*/',raw),encoding='utf8')
    print('Saved 810 runs, 630 pairs and results for Tables 6-13.')
