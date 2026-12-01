import re,subprocess,collections,sys
DRY="--apply" not in sys.argv
_a=open('scripts/sim/tmp/css_apply.py').read()
GLOBAL=eval(re.search(r'GLOBAL = (\[.*?\])\n', _a, flags=re.S).group(1))
def toplevel_rules(text):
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
            sel=mm.group(1); lead=re.match(r'(\s*(?:/\*.*?\*/\s*)*)',sel,flags=re.S).group(1)
            yield base+s0+len(lead), base+j, sel[len(lead):].strip(), css[start:j-1]
            pos=j
norm=lambda x: re.sub(r'\s+',' ',x.strip())
changed=subprocess.run(['git','diff','--name-only','--','src'],capture_output=True,text=True).stdout.split()
for f in [c for c in changed if c.endswith('.vue')]:
    old=subprocess.run(['git','show',f'HEAD:{f}'],capture_output=True,text=True).stdout
    cur=open(f,encoding='utf-8').read()
    cur_sels={norm(x) for s,e,sel,b in toplevel_rules(cur) for x in sel.split(',')}
    old_rules=[(norm(sel),sel,b) for s,e,sel,b in toplevel_rules(old)]
    adds=[]
    for nsel,sel,body in old_rules:
        for one in [norm(x) for x in sel.split(',')]:
            m=re.match(r'^(\.[\w-]+)(\.active|\.disabled|:hover|:disabled)$', one)
            if not m or one not in GLOBAL or one in cur_sels: continue
            base=m.group(1)
            if base in cur_sels:   # the file kept its own base rule: the modifier has to stay local after it
                adds.append((base, one, body))
    if not adds: continue
    for base, one, body in adds:
        # insert after the last top-level rule whose selector list contains the base
        pos=None
        for s,e,sel,b in toplevel_rules(cur):
            if base in [norm(x) for x in sel.split(',')]: pos=e
        print(f"{f}: re-add {one} after {base}")
        cur=cur[:pos]+f"\n\n{one} {{{body}}}"+cur[pos:]
    if not DRY: open(f,'w',encoding='utf-8').write(cur)
