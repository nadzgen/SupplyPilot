# SupplyPilot

SupplyPilot is a proposed restocking tool for convenience stores. It would use sales history, current stock, and a weekly budget to recommend what to buy and how many packs to order. It could run as a point-of-sale (POS) plugin.

## Simulation

This repository contains a Python simulation and an offline demo that compare two ways to plan weekly orders.

- **Hill Climbing** adds or swaps packs to reduce expected shortages.
- **Greedy** buys one pack at a time, choosing the pack that covers the most unmet demand per peso.

The simulation uses 100 products, stable and changing demand, and weekly budgets of ₱500, ₱1,500, and ₱3,000. Across 180 paired comparisons, Greedy fulfilled **60.30%** of requested units on average and Hill Climbing fulfilled **59.58%**. These results can guide the design of SupplyPilot's recommendations.

## Try the demo

Download and extract the repository ZIP. Open `SupplyPilot.html` in a browser, choose a budget, and switch between algorithms to compare orders.

## Run the simulation

Use Python 3.14. From the project folder, run the following command.

```bash
python run.py all
```

This runs and verifies all 810 purchase plans. It overwrites the generated datasets, the CSV files in `results/`, and `SupplyPilot.html`.
