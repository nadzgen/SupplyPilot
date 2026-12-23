"""SupplyPilot command-line entry point. Examples are in README.md."""
import argparse
import sys
from pathlib import Path
from supplypilot.common import ROOT, SEEDS, SCENARIOS, catalog, dataset, write
from supplypilot.history import forecast, reconstruct
from supplypilot.planner import hill_climb, greedy, details
from supplypilot.experiment import run_all, versions
from supplypilot.simulate import generate_all
from supplypilot.verify import verify_all


def plan(args):
    if args.budget < 0:
        raise ValueError('Budget must be zero or more whole pesos.')
    if args.folder:
        if args.method!='updated':
            raise ValueError('Custom data uses the standard adjusted estimate.')
        products = catalog(args.folder/'catalog.csv')
        needs = forecast(products,reconstruct(products,args.folder))
    else:
        if args.method=='fixed' and args.scenario!='changing':
            raise ValueError('The fixed comparison is available for changing demand.')
        products = catalog()
        records = reconstruct(products,dataset(args.scenario,args.seed))
        needs = versions(products,records,args.scenario)[args.method]
    result = (greedy(needs,args.budget) if args.algorithm=='greedy'
              else hill_climb(needs,args.budget,args.seed))
    data = list(details(needs,result))
    print(f'SupplyPilot | {args.algorithm} | budget PHP {args.budget:,}')
    print('SKU   Product                          Stock  Est.   Gap  Packs Units    PHP')
    for row in data:
        if row['packs']:
            print('{sku:5} {name:32.32} {stock:5} {weekly:5} {shortage:5} {packs:6} {purchased:5} {spend_php:6}'.format(**row))
    print(f'Spent PHP {result.cost:,} | Remaining PHP {args.budget-result.cost:,} | Covered {result.coverage} units')
    filename = args.out or ROOT/'exports'/(f'{"custom" if args.folder else args.scenario}-{args.seed}-'
                                          f'{args.algorithm}-{args.method}-{args.budget}.csv')
    write(filename,data)
    print('Full plan:',filename)


def main():
    parser = argparse.ArgumentParser(description='Simulate, plan and evaluate convenience-store orders.')
    sub = parser.add_subparsers(dest='command',required=True)
    for key,helptext in [('generate','Rebuild synthetic CSV histories from the catalog and rates'),
                         ('study','Run the 810 plans and rebuild result CSVs and the offline demo'),
                         ('verify','Audit ledgers, caps, test-week sales and paired summaries'),
                         ('all','Regenerate synthetic data, run the study and verify outputs')]:
        sub.add_parser(key,help=helptext)
    cmd = sub.add_parser('plan',help='Make a single recommendation using sales and receipts only')
    cmd.add_argument('--budget',type=int,default=500)
    cmd.add_argument('--scenario',choices=SCENARIOS,default='stable')
    cmd.add_argument('--seed',type=int,default=1001,metavar='1001..1030')
    cmd.add_argument('--algorithm',choices=['hc','greedy'],default='hc')
    cmd.add_argument('--method',choices=['updated','ordinary','fixed','single'],default='updated')
    cmd.add_argument('--folder',type=Path,help='Custom folder with catalog.csv, receipts.csv and sales.csv')
    cmd.add_argument('--out',type=Path,help='Optional path to the exported plan CSV')
    args = parser.parse_args()
    if args.command=='plan':
        if not args.folder and args.seed not in SEEDS:
            parser.error('Bundled data seeds run from 1001 to 1030.')
        plan(args)
    if args.command in ('generate','all'):
        generate_all()
    if args.command in ('study','all'):
        run_all()
    if args.command in ('verify','all'):
        verify_all()


if __name__=='__main__':
    try:
        main()
    except (ValueError,KeyError,OSError) as e:
        sys.exit(f'SupplyPilot: {e}')
