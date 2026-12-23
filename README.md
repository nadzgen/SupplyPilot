# SupplyPilot

SupplyPilot compares Hill Climbing and Greedy for a seven-day convenience store order under a fixed budget. The CSC 171 study uses 100 synthetic products across nine categories. All prices, pack sizes and demand rates are simulation inputs.

## Quick start

**Offline demo.** Download or clone the repository and open `SupplyPilot.html` in a desktop browser. It works immediately. Choose a budget, scenario, dataset and algorithm. Select a product to see the demand calculation or **View search steps** to follow the purchasing decisions.

**Python planner.** Use Python 3.12 from the folder containing `run.py`. The core project uses the Python standard library. On Windows, `py -3.12` can replace `python`.

```sh
python run.py generate
python demo.py
```

Run `generate` once after cloning to build the sales and delivery histories. Press Enter through the planner prompts for the default ₱500 order. It spends ₱492 and covers 71 estimated shortage units. Each plan is saved in `exports/`.

For a small example that works before generating the full dataset, run `python run.py plan --folder example_input --budget 500 --algorithm hc`.

## Reproduce the experiments

```sh
python run.py all
python -m unittest discover -s tests -v
```

The first command creates the 60 datasets from `data/catalog.csv` and `data/rates.csv`, runs all 810 plans, builds the results and offline demo, and verifies them. It also handles the initial generation step if starting from a fresh clone. It replaces generated histories, result CSVs and `SupplyPilot.html`. Edit the demo through `web/template.html` and `web/app.js`. The repository includes the built HTML for immediate use and ignores generated data, exports and result CSVs.

Use the original P001–P100 IDs for reproduction. The packaging experiment expects P056 to be six bars at ₱150. The original runs used CPython 3.12.16.

| Command | Purpose |
| --- | --- |
| `python run.py plan --scenario stable --seed 1001 --budget 500 --algorithm hc` | Create a single order using generated histories. |
| `python run.py plan --scenario changing --seed 1011 --budget 1500 --algorithm greedy` | Try the Greedy baseline. |
| `python run.py study` | Reuse generated histories to repeat the study and rebuild the HTML. |
| `python run.py verify` | Audit the generated data and results after the study. |
| `python tests/check_demo.py` | Optionally compare all Python and JavaScript orders after the study. Requires Node.js. |
| `python study/make_figures.py` | Optionally recreate the three charts after the study. Install Matplotlib with `python -m pip install matplotlib` first. |

## How the data is organized

All CSVs use UTF-8 with a byte order mark for Excel, a comma delimiter and one header row. The simulation uses numbered days, whole retail units and Philippine pesos. The same SKU identifies a product in all files.

| File | Meaning |
| --- | --- |
| data/catalog.csv | SKU, name, category, retail units per supplier pack and price of one pack in PHP. A pack size of one means individual purchasing. |
| data/rates.csv | Expected daily units used only to simulate demand. |
| data/scenarios.csv | Actual group assignment for the simulated change, the base and shifted rates, and initial inventory. This file takes precedence over illustrative changed rates in earlier drafts. |
| data/stable/1001/receipts.csv | Day 1 initial balances and later before-opening receipts in retail units. Same layout in all 60 case folders. |
| sales.csv in each case | Successful historical sale lines, including partially filled requests, ordered by day and time. The ID numbers sale lines within the file. |
| audit.csv in each case | Daily simulator totals for each product, including unmet units. Used only for verification. |
| holdout.csv in each case | Previously unseen requests on Days 91–97. Used only after planning for scoring and auditing. |
| results/runs.csv | One row for each of the 810 runs, including total units, costs, fulfillment and group quantities. |
| results/orders.csv | Every product in every plan, including zeros, forecast inputs, cost, reason and held-out outcome. Filter by run_id. |
| results/steps.csv | Initial Hill Climbing score and each accepted move, or each Greedy purchase. Each added or dropped SKU represents one pack. |
| results/pairs.csv | One row per comparison, including the first and second run IDs, difference and W/T/L. The same reference run can be used in several comparisons. |
| results/summary.csv and paired_summary.csv | Means, sample standard deviations, pair counts and signed differences per condition. |
| results/table_06.csv through table_13.csv | Inputs for the numbered tables in the results document. “updated” is the reference Hill Climbing plan. |
| web/template.html and web/app.js | Editable source of the offline demo. Use the generated SupplyPilot.html at the top level to run it. |

## Implementation and assumptions

1. **supplypilot/simulate.py** shuffles the sorted product IDs with seed 171. The first 20 rates increase by 50%, the next 20 decrease by 50% and 60 stay fixed from Day 63 in changing demand. Both scenarios use the same initial rates. The profile of each product is fixed across the 30 seeds. The stable scenario keeps all rates constant.
2. Each product-day gets a Poisson count. The count and transaction time streams use separate random generators keyed by replication seed, day and purpose. The daily count is split into requests of one to three units, randomly timed between 08:00 inclusive and 20:00 exclusive. The two scenarios share their first 62 days for each seed.
3. Original stock is seven days of base demand rounded up to packs, with a one-pack minimum. Before opening on Days 8, 15, …, 85 the store adds the fewest whole packs needed to reach that original target. This can leave less than one pack of extra inventory. There are no other receipts until the tested purchase before Day 91. Excess demand is lost. No substitutions or backorders occur.
4. **history.py** rebuilds Day 90 stock from receipts and sales only. With all deliveries before opening, a positive closing balance means continuous availability. Days ending at zero are excluded even if the last unit sold late. Fully stocked zero-sale days count. If the latest window has no available day, look backward to the last eligible day and take up to 28 days ending then. With no history, flag the item and order zero.
5. Seven-day demand is the ceiling of seven times mean usable daily sales. A shortage is the positive part of demand minus Day 90 stock. The maximum order is the ceiling of shortage divided by pack size. A purchased unit earns one point until the product’s gap is filled. Extra units earn no points. Total coverage is a count of estimated missing units covered by new purchases.
6. **planner.py** constructs Hill Climbing's initial order in a separate shuffled product order using the replication seed. It buys the maximum feasible packs of each item in turn. It evaluates every one-pack addition and every exchange of one pack for another product’s pack. It accepts the largest improvement in coverage, then lower cost at equal coverage. Exact ties keep the first move, scanning additions first and exchanges by dropped then added SKU. Each accepted step strictly improves that pair of criteria. Removing a pack by itself loses coverage under the pack cap. A local optimum is possible.
7. Greedy picks the largest additional coverage per peso, using exact integer cross multiplication. The lowest SKU wins a tie. It recomputes each gain after every pack. Both methods enforce the same whole-pack caps and budget.
8. **experiment.py** scores independent copies of Day 90 stock with a single delivery before Day 91. With no other receipts or substitutions, units served per product equal the smaller of available stock and total test-week requests. **verify.py** checks this shortcut against transaction-by-transaction replay.
9. The reference forecasts use Days 63–90. The earlier method uses Days 35–62 but retains Day 90 stock. Ordinary averages include all 28 days. The single-bar option changes only the new order for P056. Estimated demand and historical inventory are unchanged.

## Reading the results

Two scenarios × three budgets × 30 seeds × two algorithms give 360 main runs. An additional 90 earlier-window runs, 180 ordinary-average runs and 180 single-bar runs reuse the main Hill Climbing orders as their comparisons. Total runs equal 810, with 180 main pairs and 450 supplementary pairs. All supplementary runs use Hill Climbing.

The variant names are **updated**, **greedy**, **fixed**, **ordinary** and **single**. Each difference takes the first method minus the second as named in the comparison. W/T/L uses actual fulfilled units. Reported means assign equal weight to each run. A percentage-point change subtracts the two fulfillment percentages. It is not the relative change divided by the reference percentage. The same histories recur across budgets, so avoid reporting 180 independent store histories. The study gives descriptive comparisons for one cycle.

The HTML reads compact sales summaries and product orders compiled by Python. Its local JavaScript planner computes pack choices afresh at every budget. Only after planning does the demo score the test week. “Study run” means the settings and displayed scores match a Python reference. Other combinations are exploratory.

## Use separate input files

For a private test, put three files named **catalog.csv**, **receipts.csv** and **sales.csv** under a separate folder and run the following command.

```sh
python run.py plan --folder example_input --budget 500 --algorithm hc
```

A small working example is included. Copy the headers exactly. IDs must be unique in the catalog. Use positive integer prices and pack sizes. Include opening inventory as a Day 1 receipt, then before-opening deliveries. Missing receipts imply zero. Use a full 90-day history with days numbered 1–90. No sales on an in-stock day count as zero. Missing days cannot be distinguished from zero activity, so avoid incomplete records. The custom planner needs no simulated rates, audit records or future requests.
