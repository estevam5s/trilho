import os,re,sys,json
roots=sys.argv[1:]
pat=re.compile(r'^\s*(?:export\s+)?([A-Z0-9_]*)\s*=\s*["\']?((?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]+|whsec_[A-Za-z0-9]+)')
out=[]
skip={'node_modules','.git','.next','dist','build','.vercel','.turbo','venv','.venv'}
for r in roots:
  for d,ds,fs in os.walk(r):
    ds[:]=[x for x in ds if x not in skip and not x.startswith('._')]
    for f in fs:
      if f.startswith('._'): continue
      if not (f.startswith('.env') or f.endswith('.env') or f in('config.json',)): continue
      p=os.path.join(d,f)
      try: txt=open(p,errors='ignore').read()
      except: continue
      for line in txt.splitlines():
        m=pat.match(line)
        if m: out.append({'path':p,'var':m.group(1),'val':m.group(2)})
json.dump(out,open('keys.json','w'))
for o in out: print(o['path'],o['var'],o['val'][:8]+'…'+o['val'][-4:])
print(len(out),'linhas')
