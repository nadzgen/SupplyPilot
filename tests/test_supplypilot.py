from unittest import TestCase
from random import Random
from collections import Counter
from supplypilot.common import catalog, Product, dataset
from supplypilot.history import Need, estimate, forecast, reconstruct
from supplypilot.planner import greedy, hill_climb, validate
from supplypilot.simulate import groups, poisson


def need(sku, pack, price, shortage):
    return Need(Product(str(sku),'Sample','Demo',pack,price),0,1,7,7,shortage,False)


class DemandTests(TestCase):
    def setUp(self):
        self.p = Product('A','Sample','Food',12,108)

    def test_catalog_and_groups(self):
        items = catalog()
        self.assertEqual(len(items),100)
        self.assertEqual(len(set(p.category for p in items)),9)
        self.assertEqual(Counter(groups(items).values()),{'increase':20,'decrease':20,'unchanged':60})

    def test_paper_example_and_pack_limit(self):
        n = estimate(self.p, [[0,0,0]]*7+[[15,5,10]]*21,end=28)
        self.assertEqual((n.sold,n.days,n.weekly,n.shortage,n.cap),(105,21,35,25,3))

    def test_available_zero_sales_and_partial_stockouts(self):
        h = [[6,6,0]]*26+[[8,0,8],[8,3,5]]
        self.assertEqual(estimate(self.p,h,28).weekly,11)
        self.assertEqual(estimate(self.p,h,28,False).weekly,40)

    def test_history_fallback(self):
        h = [[5,2,3]]*30+[[0,0,0]]*60
        n = estimate(self.p,h)
        self.assertTrue(n.fallback)
        self.assertEqual((n.start,n.end,n.weekly,n.stock),(3,30,14,0))

    def test_insufficient_history(self):
        n = estimate(self.p,[[0,0,0]]*90)
        self.assertEqual((n.weekly,n.cap),(None,0))

    def test_earlier_estimates_keep_current_stock(self):
        h = [[6,5,1]]*62+[[8,1,7]]*28
        n = estimate(self.p,h,62)
        self.assertEqual((n.weekly,n.stock,n.shortage),(35,7,28))

    def test_zero_rate(self):
        self.assertEqual(poisson(0,Random(1)),0)

    def test_same_preshift_history(self):
        items = catalog()
        a,b=[reconstruct(items,dataset(sc,1001)) for sc in ('stable','changing')]
        for p in items:
            self.assertEqual(a[p.sku][:62],b[p.sku][:62])


class SearchTests(TestCase):
    def test_zero_small_or_excess_budget(self):
        needs = [need('A',6,150,5)]
        for func in (greedy,lambda a,b:hill_climb(a,b,10)):
            for budget in [0,149]:
                self.assertEqual(func(needs,budget).cost,0)
            result = func(needs,500)
            self.assertEqual((result.coverage,result.cost,result.packs),(5,150,(1,)))
            with self.assertRaises(ValueError):
                func(needs,-1)

    def test_cost_breaks_tie(self):
        needs = [need('A',5,80,5),need('B',5,60,5)]
        p = hill_climb(needs,80,0)
        self.assertEqual((p.packs,p.cost),((0,1),60))
        self.assertEqual(p.steps[-1][0],'exchange')

    def test_final_pack_marginal_score(self):
        needs = [need('A',10,40,11),need('B',5,40,5)]
        self.assertEqual(greedy(needs,80).packs,(1,1))
        self.assertEqual(greedy([need('A',5,20,5),need('B',5,20,5)],20).packs,(1,0))

    def test_bad_quantity_and_budget(self):
        for q, budget in [([-1],100),([2],100),([1],10),([0.5],100)]:
            with self.assertRaises(ValueError):
                validate([need('A',6,15,4)],q,budget)

    def test_independent_local_optimum(self):
        # Enumerate the complete legal neighborhood of many small final plans.
        rng = Random(2026)
        for seed in range(150):
            ns = [need(i,rng.randint(1,12),rng.randint(1,30),rng.randint(0,25))
                  for i in range(7)]
            b = rng.randint(0,160)
            plan = hill_climb(ns,b,seed)
            self.assertEqual(hill_climb(ns,b,seed),plan)
            scores = [(s[3],-s[4]) for s in plan.steps]
            self.assertTrue(all(a<b for a,b in zip(scores,scores[1:])))
            for i in range(len(ns)):
                for j in range(-1,len(ns)):
                    q = list(plan.packs)
                    q[i]+=1
                    if j>=0:
                        q[j]-=1
                    if any(n<0 or n>p.cap for n,p in zip(q,ns)):
                        continue
                    cost=sum(n*p.product.price for n,p in zip(q,ns))
                    score=sum(min(p.shortage,n*p.product.pack) for n,p in zip(q,ns))
                    if cost<=b:
                        self.assertLessEqual((score,-cost),(plan.coverage,-plan.cost))
