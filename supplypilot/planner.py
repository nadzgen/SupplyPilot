"""Both planners use only observable estimates, stock, pack terms and budget."""
from random import Random
from dataclasses import dataclass


@dataclass(frozen=True)
class Plan:
    packs: tuple
    cost: int
    coverage: int
    steps: tuple  # (action, dropped SKU, added SKU, coverage after move, spend)


def order(size, seed):
    indices = list(range(size))
    Random(seed).shuffle(indices)
    return indices


def validate(needs, q, budget):
    """Recompute feasibility and totals independently of the incremental scores."""
    if len(needs) != len(q) or budget < 0:
        raise ValueError('Invalid plan dimensions or budget')
    cost = coverage = 0
    for need, n in zip(needs, q):
        if type(n) is not int or not 0 <= n <= need.cap:
            raise ValueError(f'Invalid quantity for {need.product.sku}')
        cost += n * need.product.price
        coverage += min(need.shortage, n * need.product.pack)
    if cost > budget:
        raise ValueError('Over budget')
    return cost, coverage


def hill_climb(needs, budget, seed):
    """Best improvement. Scan all additions, then all one-for-one exchanges.
    Compare coverage first, then spend. Ties retain the first encountered move.
    """
    if budget < 0:
        raise ValueError('Budget must be nonnegative.')
    size = len(needs)
    q = [0]*size
    prices = [x.product.price for x in needs]
    packs = [x.product.pack for x in needs]
    short = [x.shortage for x in needs]
    left = budget
    for i in order(size, seed):
        q[i] = min(needs[i].cap, left // prices[i])
        left -= q[i]*prices[i]
    cost, score = validate(needs, q, budget)
    trace = [('initial', '', '', score, cost)]
    while True:
        # Only the last pack of a product can deliver partial coverage.
        gain = [(i, min(packs[i], short[i]-q[i]*packs[i]))
                for i in range(size) if q[i]*packs[i] < short[i]]
        drop = [(j, min(packs[j], short[j]-(q[j]-1)*packs[j]))
                for j in range(size) if q[j]]
        best, move = (0, 0), None
        for i, benefit in gain:
            delta = (benefit, -prices[i])
            if prices[i] <= left and delta > best:
                best, move = delta, (None, i)
        for j, loss in drop:
            for i, benefit in gain:
                if i == j or prices[i] > left + prices[j]:
                    continue
                delta = (benefit - loss, prices[j] - prices[i])
                if delta > best:
                    best, move = delta, (j, i)
        if move is None:
            break
        j, i = move
        if j is not None:
            q[j] -= 1
        q[i] += 1
        cost -= best[1]
        left = budget-cost
        score += best[0]
        old = needs[j].product.sku if j is not None else ''
        trace.append(('exchange' if old else 'add', old, needs[i].product.sku, score, cost))
    if validate(needs, q, budget) != (cost, score):
        raise ArithmeticError('Inconsistent search score')
    return Plan(tuple(q), cost, score, tuple(trace))


def greedy(needs, budget):
    """Highest additional covered units per peso. Inputs are in ascending SKU order."""
    q, left, score, trace = [0]*len(needs), budget, 0, []
    while True:
        best, units, price = None, 0, 1
        for i, need in enumerate(needs):
            p = need.product
            benefit = min(p.pack, need.shortage-q[i]*p.pack)
            # Cross multiply to avoid rounding ties between two ratios.
            if p.price <= left and benefit * price > units * p.price:
                best, units, price = i, benefit, p.price
        if best is None:
            break
        q[best] += 1
        left -= price
        score += units
        trace.append(('add', '', needs[best].product.sku, score, budget-left))
    if validate(needs, q, budget) != (budget-left, score):
        raise ArithmeticError('Inconsistent greedy score')
    return Plan(tuple(q), budget-left, score, tuple(trace))


def explain(need, packs):
    p = need.product
    if not need.days:
        return 'No fully available day in the eligible history. Review manually.'
    if not need.shortage:
        return 'Current inventory covers estimated weekly demand.'
    if not packs:
        return 'Shortage remains. No pack selected under this allocation.'
    supplied = packs*p.pack
    if supplied == need.shortage:
        return f'Covers the full shortage of {supplied} units.'
    if supplied < need.shortage:
        return f'Covers {supplied} of {need.shortage} units. Gap of {need.shortage-supplied}.'
    return f'Covers the shortage of {need.shortage}. Packaging adds {supplied-need.shortage} extra.'


def details(needs, plan):
    for need, count in zip(needs, plan.packs):
        p = need.product
        yield dict(sku=p.sku, name=p.name, stock=need.stock, start=need.start,
                   end=need.end, days_used=need.days, sales_used=need.sold,
                   fallback=int(need.fallback), weekly=need.weekly,
                   shortage=need.shortage, pack_units=p.pack, pack_php=p.price,
                   packs=count, purchased=count*p.pack, spend_php=count*p.price,
                   covered=min(need.shortage, count*p.pack), reason=explain(need, count))
