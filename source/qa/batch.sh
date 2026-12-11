#!/bin/bash
# One batch: N workers, one seed each, summed into the ledger.
N=${N:-4}; STEPS=${STEPS:-40}; BASE=${BASE:-900}; OUTDIR=/tmp/qa-artifacts
for i in $(seq 1 $N); do
  SEED=$((BASE+i))
  node cli.mjs walk --seed $SEED --steps $STEPS --port $((8900+i)) > /tmp/batch-$SEED.log 2>&1 &
done
wait
python3 - "$N" "$BASE" <<'PY'
import json,sys,os
n=int(sys.argv[1]); base=int(sys.argv[2])
tot={'steps':0,'assertions':0,'states':0,'edges':0,'failures':0}
states=set(); edges=set(); fails=[]
for i in range(1,n+1):
    seed=base+i
    p=f'/tmp/qa-artifacts/seed-{seed}/summary.json'
    if not os.path.exists(p): print('missing',seed); continue
    s=json.load(open(p))
    tot['steps']+=s['steps']; tot['assertions']+=s['assertions']
    tot['states']+=s['states']; tot['edges']+=s['edges']; tot['failures']+=s['failures']
    g=f'/tmp/qa-artifacts/seed-{seed}/graph.json'
    if os.path.exists(g):
        gr=json.load(open(g)); states.update(gr.get('states',[])); edges.update([e[0] for e in gr.get('edges',[])])
    f=f'/tmp/qa-artifacts/seed-{seed}/failures.json'
    if os.path.exists(f):
        for x in json.load(open(f))[:3]: fails.append((seed,x['action'],x['problems'][:1]))
ledger='/tmp/havix/source/qa/state/ledger.json'
os.makedirs(os.path.dirname(ledger),exist_ok=True)
L=json.load(open(ledger)) if os.path.exists(ledger) else {'runs':[],'steps':0,'assertions':0,'failures':0,'states':0,'edges':0}
L['runs'].append({'base':base,'steps':tot['steps'],'assertions':tot['assertions'],'failures':tot['failures'],'states':tot['states'],'edges':tot['edges']})
L['steps']+=tot['steps']; L['assertions']+=tot['assertions']; L['failures']+=tot['failures']
L['states']=max(L.get('states',0),len(states)); L['edges']=max(L.get('edges',0),len(edges))
json.dump(L,open(ledger,'w'),indent=1)
print(json.dumps({'batch':{'base':base,**tot},'cumulative':{'steps':L['steps'],'assertions':L['assertions'],'states':L['states'],'edges':L['edges'],'failures':L['failures']}}))
for f in fails[:4]: print('FAIL',f[0],f[1],f[2])
PY
