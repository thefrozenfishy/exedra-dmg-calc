import re,glob,collections,sys
def parse(css):
    css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
    out=[]
    def blocks(text, media=''):
        pos=0
        while True:
            m=re.search(r'([^{}]+)\{',text[pos:])
            if not m: break
            sel=m.group(1).strip(); start=pos+m.end()
            depth=1; j=start
            while depth and j<len(text):
                if text[j]=='{': depth+=1
                elif text[j]=='}': depth-=1
                j+=1
            body=text[start:j-1]
            if sel.startswith('@'):
                if sel.startswith('@media') or sel.startswith('@supports'): blocks(body, re.sub(r'\s+',' ',sel))
            else:
                decl=tuple(sorted(re.sub(r'\s+',' ',d.strip()) for d in body.split(';') if d.strip()))
                for s in sel.split(','):
                    out.append((media, re.sub(r'\s+',' ',s.strip()), decl))
            pos=j
    blocks(css)
    return out
files=sorted(set(glob.glob('src/**/*.vue',recursive=True)))
by_sel=collections.defaultdict(list)
for f in files:
    t=open(f,encoding='utf-8').read()
    for m in re.finditer(r'<style([^>]*)>(.*?)</style>',t,flags=re.S):
        for media,sel,decl in parse(m.group(2)):
            by_sel[(media,sel)].append((f.replace('src/',''),'scoped' in m.group(1),decl))
gl={(m,s):d for m,s,d in parse(open('src/style.css',encoding='utf-8').read())}
res=[]
for k,v in by_sel.items():
    fs=set(x[0] for x in v)
    if len(fs)<2: continue
    decls=collections.Counter(x[2] for x in v)
    res.append((len(fs),k,len(decls),decls.most_common(1)[0][1],k in gl,v))
res.sort(key=lambda r:(-r[0],r[1]))
if len(sys.argv)>1:
    for n,k,nd,top,ing,v in res:
        if k[1]==sys.argv[1]:
            for f,sc,d in v: print(f, sc, '; '.join(d))
else:
    for n,k,nd,top,ing,v in res[:120]:
        print(f"{n:2d} files variants={nd} same={top} glob={'Y' if ing else '-'}  {k[0]+' ' if k[0] else ''}{k[1]}")
