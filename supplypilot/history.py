"""Rebuild availability from the observed sales and receipt ledgers only."""
from dataclasses import dataclass
from .common import Product, rows


@dataclass(frozen=True)
class Need:
    product: Product
    stock: int
    start: int
    end: int
    days: int
    sold: int
    fallback: bool

    @property
    def weekly(self):
        # Upward rounding without floating point error.
        return (7*self.sold + self.days - 1)//self.days if self.days else None

    @property
    def shortage(self):
        return max(0, (self.weekly or 0) - self.stock)

    @property
    def cap(self):
        return -(-self.shortage // self.product.pack)


def reconstruct(items, folder):
    """Before-opening receipts are the only inflows. Closing above zero
    therefore means continuously in stock during that day."""
    records = {p.sku: [[0, 0, 0] for _ in range(90)] for p in items}
    for file, field, j in [('receipts.csv', 'units', 0), ('sales.csv', 'sold', 1)]:
        for row in rows(folder / file):
            code, day, n = row['sku'], int(row['day']), int(row[field])
            if code not in records or not 1 <= day <= 90 or n <= 0:
                raise ValueError(f'Invalid {file} row {row}')
            records[code][day-1][j] += n
    for code, history in records.items():
        stock = 0
        for d, record in enumerate(history, 1):
            record[0] += stock
            stock = record[0] - record[1]
            if stock < 0:
                raise ValueError(f'Negative stock for {code}, day {d}')
            record[2] = stock
    return records


def estimate(product, history, end=90, adjusted=True):
    """end is inclusive. Earlier forecasts still use day 90 closing inventory."""
    if not 1 <= end <= len(history):
        raise ValueError('Estimation day outside available history.')
    start, fallback = max(0, end-28), False
    if adjusted and not any(r[2] for r in history[start:end]):
        fallback = True
        end = next((d for d in range(start, 0, -1) if history[d-1][2] > 0), 0)
        start = max(0, end-28)
    usable = [r[1] for r in history[start:end] if not adjusted or r[2] > 0]
    return Need(product, history[-1][2], start+1 if end else 0, end,
                len(usable), sum(usable), fallback)


def forecast(items, records, end=90, adjusted=True):
    return tuple(estimate(p, records[p.sku], end, adjusted) for p in items)
