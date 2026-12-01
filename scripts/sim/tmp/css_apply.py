import re,glob,sys,collections
DRY = "--apply" not in sys.argv
exec(open('scripts/sim/tmp/css_inv.py').read().split("files=sorted")[0])  # parse()
files=sorted(set(glob.glob('src/**/*.vue',recursive=True)))
GLOBAL = [".setup-page",".page-title",".filters-heading",".chip",".chip.active",".chip input",
  ".filter-chip",".filter-chip input",".filter-chip.active",".filter-chip.disabled",
  ".toolbar-left",".toolbar-right",".btn",".btn:hover",".btn-sm",".btn-accent",".btn-accent:hover",".field-label",
  ".muted",".error-message",".external-link",".external-link:hover",".external-link-icon",".back-to-own",".back-to-own:hover",
  ".clear-chip",".clear-chip:hover",".clear-all-btn",".progress-wrapper",".empty-state",".viewing-banner",".viewing-label",
  ".filter-group",".filter-group-label",".row-hint",".elem-icon"]
# the version to make global when it isn't simply the most common one
PREFER = {".filter-chip": "src/pages/KiokuGridPage.vue"}
# leak fixes: (file, selector) -> props to add to the page's own rule
FIX = {
  ("src/pages/AccountHasPage.vue",".setup-page"): {"max-width":"none","margin":"0"},
  ("src/pages/AnalyticsUserPage.vue",".setup-page"): {"max-width":"none","margin":"0"},
  ("src/pages/KanbanBoardPage.vue",".setup-page"): {"max-width":"none","margin":"0"},
  ("src/pages/TierListMakerPage.vue",".setup-page"): {"max-width":"none","margin":"0"},
  ("src/components/StageEnemySelector.vue",".filters-heading"): {"margin-right":"0"},
  ("src/components/StageWaveRows.vue",".filters-heading"): {"margin-right":"0"},
  ("src/pages/CharacterCrysPage.vue",".filters-heading"): {"margin-right":"0"},
  ("src/pages/PvESimulatorPage.vue",".filters-heading"): {"margin-right":"0"},
  ("src/pages/KanbanBoardPage.vue",".filters-heading"): {"margin-right":"0","flex-shrink":"1"},
  ("src/pages/KanbanBoardPage.vue",".chip"): {"gap":"normal","transition":"none"},
  ("src/pages/KiokuGridPage.vue",".chip"): {"color":"inherit","font-size":"inherit","gap":"normal","user-select":"auto"},
  ("src/pages/PvESimulatorPage.vue",".toolbar-left"): {"gap":"normal"},
  ("src/pages/PvpTeamPage.vue",".toolbar-left"): {"gap":"normal"},
  ("src/pages/SingleTeamPage.vue",".toolbar-left"): {"gap":"normal"},
  ("src/components/CrysImportModal.vue",".toolbar-right"): {"align-items":"normal"},
  ("src/pages/TierListMakerPage.vue",".empty-state"): {"color":"inherit","font-size":"inherit","opacity":"1","text-align":"start"},
}
src={f:open(f,encoding='utf-8').read() for f in files}
# collect top-level (not in @media) rules per selector
def toplevel_rules(text):
    """yield (start, end, selector_text, body) for top-level rules of every <style> block"""
    for m in re.finditer(r'<style[^>]*>(.*?)</style>',text,flags=re.S):
        base=m.start(1); css=m.group(1); pos=0
        while True:
            mm=re.search(r'([^{}]+)\{',css[pos:])
            if not mm: break
            s0=pos+mm.start(1); start=pos+mm.end(); depth=1; j=start
            while depth and j<len(css):
                if css[j]=='{': depth+=1
                elif css[j]=='}': depth-=1
                j+=1
            sel=mm.group(1)
            # keep leading comments/whitespace outside the selector
            lead=re.match(r'(\s*(?:/\*.*?\*/\s*)*)',sel,flags=re.S).group(1)
            yield base+s0+len(lead), base+j, sel[len(lead):].strip(), css[start:j-1]
            pos=j
def decl_of(body): return tuple(sorted(re.sub(r'\s+',' ',d.strip()) for d in re.sub(r'/\*.*?\*/','',body,flags=re.S).split(';') if d.strip()))
occ=collections.defaultdict(list)
for f,t in src.items():
    for s,e,sel,body in toplevel_rules(t):
        if sel.startswith('@'): continue
        for one in [re.sub(r'\s+',' ',x.strip()) for x in sel.split(',')]:
            occ[one].append((f,decl_of(body)))
glob_rules={}
for sel in GLOBAL:
    v=occ[sel]
    if sel in PREFER: d=[d for f,d in v if f==PREFER[sel]][0]
    else: d=collections.Counter(d for f,d in v).most_common(1)[0][0]
    glob_rules[sel]=d
# edits per file
for f in files:
    t=src[f]; edits=[]
    for s,e,sel,body in toplevel_rules(t):
        if sel.startswith('@'): continue
        sels=[re.sub(r'\s+',' ',x.strip()) for x in sel.split(',')]
        d=decl_of(body)
        drop=[x for x in sels if x in glob_rules and glob_rules[x]==d]
        fixes={}
        for x in sels:
            if (f,x) in FIX: fixes.update(FIX[(f,x)])
        if drop:
            keep=[x for x in sels if x not in drop]
            if keep: edits.append((s,e,",\n".join(keep)+" {"+body+"}"))
            else:
                # swallow the trailing newline(s)
                ee=e
                while ee<len(t) and t[ee] in "\n": ee+=1
                if ee-e>=2: ee-=1
                edits.append((s,ee,""))
            print(f"  {f}: drop {drop}" + (f" keep {keep}" if keep else ""))
        elif fixes:
            add="".join(f"\n    {k}: {v};" for k,v in fixes.items())
            nb=body.rstrip()+add+"\n"
            edits.append((s,e,sel+" {"+nb+"}"))
            print(f"  {f}: {sels} + {fixes}")
    for s,e,new in sorted(edits,reverse=True): t=t[:s]+new+t[e:]
    if not DRY and t!=src[f]: open(f,'w',encoding='utf-8').write(t)
css="\n/* ---- Shared page building blocks (moved here from the pages' scoped styles; a page's own scoped rule still wins) ---- */\n"
for sel,d in glob_rules.items():
    css+=f"\n{sel} {{\n"+"".join(f"  {x};\n" for x in d)+"}\n"
print(css)
open('scripts/sim/tmp/global_add.css','w').write(css)
