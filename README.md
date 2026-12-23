# SupplyPilot

SupplyPilot is an offline purchase planner for convenience stores. Given a weekly budget, sales history, and current stock, it recommends which products to restock and how many whole packs to buy for the next seven days.

## About the study

This CSC 171 study asks which purchasing strategy fulfills more customer demand on the same budget.

- **Hill Climbing** adds or swaps packs to cover more of the estimated shortage. If two orders cover the same number of units, it prefers the cheaper one.
- **Greedy** buys one pack at a time, choosing the pack that reduces the estimated shortage the most per peso.

The study uses 60 synthetic datasets with 100 products across nine categories. Both algorithms plan orders using 90 days of store history. Each faces stable and changing demand at weekly budgets of ₱500, ₱1,500, and ₱3,000.

The next seven days of customer requests are reserved for evaluation. Across 180 paired comparisons, **Greedy fulfilled 60.30%** of requested units on average and **Hill Climbing fulfilled 59.58%**.

## Quick start

Clone the repository or download and extract the ZIP. If `SupplyPilot.html` is included, open it in a browser to try the planner and view the study results. No installation is required.

If the HTML file is missing, the Python setup below builds it.

## Reproduce the study with Python

1. Install Python 3.12. The study uses only the Python standard library.
2. Open a terminal in the project folder containing `run.py`.
3. Run the full study with the command below. It replaces generated datasets, result CSVs, and `SupplyPilot.html`.

```powershell
python run.py all
```

The command generates 60 datasets, completes **810 runs** (360 main and 450 supplementary), and verifies the results. Look for `PASS` in the terminal. Open `SupplyPilot.html` to explore the results or review the CSV files in `results/`.

## Other commands

| Command | Purpose |
| --- | --- |
| `python demo.py` | Plan an order interactively and save it to `exports/`. |
| `python run.py study` | Reuse existing datasets to rebuild the results and offline planner. |
| `python run.py verify` | Check saved orders, budget limits, and test-week fulfillment. |
| `python -m unittest discover -s tests -v` | Run the 13 unit tests. |
