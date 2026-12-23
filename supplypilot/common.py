"""File layout, reproducible study settings and validated CSV input."""
import csv
from pathlib import Path
from dataclasses import dataclass
from math import isfinite

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
OUT = ROOT / 'results'
BUDGETS = (500, 1500, 3000)
SEEDS = range(1001, 1031)
SCENARIOS = ('stable', 'changing')
SOAP = 'P056'


def rows(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f)


def write(path, records, columns=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    records = iter(records)
    first = next(records, None)
    if first is None and columns is None:
        raise ValueError(f'No data for {path}')
    with open(path, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=columns or list(first), lineterminator='\n')
        w.writeheader()
        if first:
            w.writerow(first)
        w.writerows(records)


def dataset(scenario, seed):
    return DATA / scenario / str(seed)


@dataclass(frozen=True)
class Product:
    sku: str
    name: str
    category: str
    pack: int
    price: int  # whole Philippine pesos


def catalog(path=DATA / 'catalog.csv'):
    items = tuple(sorted((Product(r['sku'], r['name'], r['category'],
                                  int(r['pack_units']), int(r['pack_php']))
                          for r in rows(path)), key=lambda p: p.sku))
    if not items or len({p.sku for p in items}) != len(items):
        raise ValueError('Expected one row per product.')
    if any(not p.sku or not p.name or min(p.pack, p.price) < 1 for p in items):
        raise ValueError('Check product names, IDs, pack sizes and prices.')
    return items


def parameters(items):
    values = {r['sku']: float(r['base_per_day']) for r in rows(DATA / 'rates.csv')}
    if len(items) != 100 or set(values) != {p.sku for p in items}:
        raise ValueError('The study needs the same 100 SKUs in catalog.csv and rates.csv.')
    if not all(isfinite(x) and 0 <= x <= 100 for x in values.values()):
        raise ValueError('This simulator supports finite daily rates from 0 to 100.')
    return values
