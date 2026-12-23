"""Build the 60 histories and independent holdout request streams."""
from math import ceil, exp
from random import Random
from .common import DATA, SEEDS, SCENARIOS, catalog, parameters, write, dataset


def poisson(mean, rng):
    # Product-of-uniforms sampler, appropriate for the small rates in this catalog.
    threshold, product, count = exp(-mean), 1.0, 0
    while True:
        product *= rng.random()
        if product <= threshold:
            return count
        count += 1


def groups(items):
    ids = [p.sku for p in items]
    Random(171).shuffle(ids)
    return {sku: ('increase' if i < 20 else 'decrease' if i < 40 else 'unchanged')
            for i, sku in enumerate(ids)}


def target(p, mean):
    return p.pack * max(1, ceil(mean * 7 / p.pack))


def generate(items, base, changed, seed, scenario):
    folder = dataset(scenario, seed)
    targets = {p.sku: target(p, base[p.sku]) for p in items}
    stock = dict(targets)
    receipts = [dict(day=1, sku=p.sku, units=stock[p.sku]) for p in items]
    audit, sales, test = [], [], []
    for day in range(1, 98):
        # Reset the independent demand and transaction streams daily. Changes in
        # transaction sizes or timestamps must never alter daily unit counts.
        demand_rng = Random(f'{seed}-{day}-counts')
        times_rng = Random(f'{seed}-{day}-times')
        for p in items:
            code = p.sku
            if day < 91 and day > 1 and (day - 1) % 7 == 0:
                missing = targets[code] - stock[code]
                delivery = max(0, -(-missing // p.pack)) * p.pack
                if delivery:
                    stock[code] += delivery
                    receipts.append(dict(day=day, sku=code, units=delivery))
            rate = changed[code] if scenario == 'changing' and day >= 63 else base[code]
            total = remaining = poisson(rate, demand_rng)
            events = []
            while remaining:
                size = times_rng.randint(1, min(3, remaining))
                remaining -= size
                second = times_rng.randrange(8 * 3600, 20 * 3600)
                stamp = f'{second//3600:02}:{second//60%60:02}:{second%60:02}'
                events.append((stamp, size))
            opening = stock[code]
            for stamp, size in sorted(events):
                if day > 90:
                    test.append(dict(day=day, time=stamp, sku=code, requested=size))
                    continue
                sold = min(size, stock[code])
                if sold:
                    sales.append(dict(day=day, time=stamp, sku=code, sold=sold))
                    stock[code] -= sold
            if day <= 90:
                sold = opening - stock[code]
                audit.append(dict(day=day, sku=code, opening=opening, requested=total,
                                  sold=sold, missed=total-sold, closing=stock[code]))
    for data, name in ((sales, 'sales'), (test, 'holdout')):
        data.sort(key=lambda r: (r['day'], r['time'], r['sku']))
        for number, r in enumerate(data, 1):
            r['id'] = number
        write(folder / (name + '.csv'), data)
    write(folder / 'receipts.csv', receipts)
    write(folder / 'audit.csv', audit)


def generate_all():
    items = catalog()
    base, group = parameters(items), groups(items)
    changed = {sku: round(x * {'increase': 1.5, 'decrease': 0.5, 'unchanged': 1}[group[sku]], 8)
               for sku, x in base.items()}
    write(DATA / 'scenarios.csv',
          (dict(sku=p.sku, stable_daily=base[p.sku], change_group=group[p.sku],
                changing_from_day_63=changed[p.sku], initial_units=target(p, base[p.sku]))
           for p in items))
    for scenario in SCENARIOS:
        for seed in SEEDS:
            generate(items, base, changed, seed, scenario)
        print(f'Created {len(SEEDS)} {scenario} datasets.', flush=True)
