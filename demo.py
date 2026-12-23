"""Interactive Python planner. Run from a terminal or use the Windows launcher."""
from argparse import Namespace
from run import plan


def ask(label, default, valid):
    while True:
        raw = input(f'{label} [{default}] > ').strip().lower() or str(default)
        if valid(raw):
            return raw
        print('Please choose a valid value.')


def main():
    print('SupplyPilot | Offline purchase planner')
    print('Press Enter to keep the defaults. The initial order reproduces Table 6.')
    while True:
        scenario = ask('Demand (stable/changing)', 'stable', {'stable','changing'}.__contains__)
        seed = int(ask('Dataset seed (1001-1030)',1001,lambda x:x.isdecimal() and 1001<=int(x)<=1030))
        budget = int(ask('Weekly budget in whole PHP',500,lambda x:x.isdecimal() and len(x)<=9))
        algorithm = ask('Algorithm (hc/greedy)','hc',{'hc','greedy'}.__contains__)
        choices = ['updated','ordinary','single']
        if scenario=='changing':
            choices.append('fixed')
        method = ask('Forecast or packaging ('+'/'.join(choices)+')','updated',choices.__contains__)
        plan(Namespace(scenario=scenario,seed=seed,budget=budget,algorithm=algorithm,
                       method=method,folder=None,out=None))
        if input('Plan another order? [y/N] > ').strip().lower() not in ('y','yes'):
            break


if __name__=='__main__':
    try:
        main()
    except (EOFError,KeyboardInterrupt):
        print()
