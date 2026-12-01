import re,glob,collections,sys,json
sys.path.insert(0,'scripts/sim/tmp')
exec(open('scripts/sim/tmp/css_inv.py').read().split("files=sorted")[0])  # parse()
files=sorted(set(glob.glob('src/**/*.vue',recursive=True)))
by_sel=collections.defaultdict(list)
templates={}
for f in files:
    t=open(f,encoding='utf-8').read()
    templates[f]=re.sub(r'<style.*?</style>','',t,flags=re.S)
    for m in re.finditer(r'<style([^>]*)>(.*?)</style>',t,flags=re.S):
        for media,sel,decl in parse(m.group(2)):
            by_sel[(media,sel)].append((f,'scoped' in m.group(1),decl))
gl={(m,s):d for m,s,d in parse(open('src/style.css',encoding='utf-8').read())}
cands=[l.strip() for l in open('scripts/sim/tmp/cands.txt') if l.strip()]
def props(decl): return {d.split(':')[0].strip(): d.split(':',1)[1].strip() for d in decl if ':' in d}
for sel in cands:
    v=by_sel.get(('',sel),[])
    if not v: print("??",sel); continue
    cnt=collections.Counter(x[2] for x in v); top=cnt.most_common(1)[0][0]; tp=props(top)
    same=[f for f,_,d in v if d==top]; diff=[(f,d) for f,_,d in v if d!=top]
    cls=re.findall(r'\.([\w-]+)',sel)
    def tokens(t):
        out=set()
        for m in re.finditer(r'\bclass="([^"]*)"',t): out.update(m.group(1).split())
        for m in re.finditer(r':class="([^"]*)"',t): out.update(re.findall(r"'([\w-]+)'|([\w-]+)\s*:",m.group(1)) and [a or b for a,b in re.findall(r"'([\w-]+)'|\b([\w-]+)\s*:",m.group(1))])
        for m in re.finditer(r'className\s*[=:]\s*["\'`]([^"\'`]*)',t): out.update(m.group(1).split())
        return out
    users=[f for f in files if cls and all(c in tokens(templates[f]) for c in cls[:1])]
    definers={f for f,_,_ in v}
    undefined_users=[f.replace('src/','') for f in users if f not in definers]
    print(f"\n{sel}: global={dict(tp)}\n  same({len(same)}): {[f.replace('src/','') for f in same]}")
    for f,d in diff:
        lp=props(d); leak={k:v for k,v in tp.items() if k not in lp}
        print(f"  DIFF {f.replace('src/','')}: {dict(lp)}  LEAK={leak}")
    if (('',sel) in gl): print("  already global:", gl[('',sel)])
    if undefined_users: print("  used without own rule:", undefined_users)
