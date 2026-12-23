"""Optional. Use matplotlib to recreate the three paper figures."""
import csv
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter
ROOT = Path(__file__).resolve().parents[1]
def read(stem):
    with open(ROOT/'results'/(stem+'.csv'),encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))
green,blue,ink='#007963','#445DA0','#123738'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'text.color':ink,
                     'axes.labelcolor':ink,'xtick.color':ink,'ytick.color':ink,
                     'axes.spines.top':False,'axes.spines.right':False,
                     'axes.spines.left':False,'axes.edgecolor':'#BCD0CD',
                     'xtick.major.size':0,'ytick.major.size':0})
def save(fig,n):
    fig.savefig(ROOT/'study'/f'figure_{n}.png',dpi=240,facecolor='white')
    plt.close(fig)
def setup(ax):
    ax.set_axisbelow(True)
    ax.grid(axis='y',color='#DDE6E3')
    ax.tick_params(pad=7)
fig,ax=plt.subplots(figsize=(7.7,2.75))
setup(ax)
s=[r for r in read('steps') if r['run_id']=='stable-1001-500-updated']
y=[int(r['coverage']) for r in s]
ax.set_ylim(0,max(y)+15)
ax.plot(range(len(s)),y,'o-',color=green,linewidth=2.5,markersize=7)
ax.fill_between(range(len(s)),y,alpha=.07,color=green)
for i,v in enumerate(y):
    ax.annotate(str(v),(i,v),xytext=(0,9),textcoords='offset points',ha='center',weight='bold')
ax.set_xticks(range(len(s)),['Start']+[str(i) for i in range(1,len(s))])
ax.set_xlabel('Accepted move',labelpad=6)
ax.set_ylabel('Shortage units covered',labelpad=8)
fig.tight_layout(pad=.6)
save(fig,1)
def comparison(table,n,one,two,labels):
    groups=[table[:3],table[3:]] if len(table)==6 else [table]
    fig,axes=plt.subplots(1,len(groups),figsize=(8.3,3.35 if n==2 else 2.95),squeeze=False)
    for j,subset in enumerate(groups):
        ax=axes[0,j]
        setup(ax)
        for x,key,c,label in [(-.19,one,green,labels[0]),(.19,two,blue,labels[1])]:
            bars=ax.bar([i+x for i in range(3)],[float(r[key+'_mean_pct']) for r in subset],
                        width=.36,color=c,label=label)
            ax.bar_label(bars,fmt='%.2f',padding=4,fontsize=8.5)
        ax.set_xticks([0,1,2],[f'₱{int(r["budget"]):,}' for r in subset])
        ax.set_yticks(range(0,101,20))
        ax.set_ylim(0,100)
        ax.yaxis.set_major_formatter(PercentFormatter(decimals=0))
        if n==2:
            ax.set_title(subset[0]['scenario'].title()+' demand',fontsize=11,weight='bold',pad=8)
        if j==0:
            ax.set_ylabel('Mean fulfillment',labelpad=6)
    handles,names=axes[0,0].get_legend_handles_labels()
    fig.legend(handles,names,loc='lower center',ncol=2,frameon=False,bbox_to_anchor=(.5,0))
    fig.tight_layout(rect=[0,.11,1,1],pad=.7)
    save(fig,n)
comparison(read('table_07'),2,'updated','greedy',['Hill Climbing','Greedy'])
comparison(read('table_10'),3,'fixed','updated',['Earlier estimate','Updated estimate'])
