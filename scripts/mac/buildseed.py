import json, os, re, subprocess
H='/Volumes/Sistemas/'
keys=json.load(open('keys.json')); accs=json.load(open('accounts.json')); browser=json.load(open('browser-capture.json'))
seen_in_browser={'Côra · Café SaaS','Custom Esignature','Donezo','Dr. Schedule','estevamsouza.com.br','Financial Analytics','FinControl','FocusTimer','Gestão de Consumo','Gestão de Equipe','Jarvis','GitHub Sponsors','Propostas Comerciais','Qriar','SaaS com Claude','SaaS Notas','SaaSBoard','SEO','ShiftForm','SmartAgenda','Synthax Analyzer','TaskFlow','Tempero PDV','WhatsMoney','ZapFunil','Zentrya CRM'}
def parse_env(p):
    out={}
    try: lines=open(p,errors='ignore').read().splitlines()
    except: return out
    for l in lines:
        m=re.match(r'^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$',l)
        if not m: continue
        v=m.group(2).strip()
        if len(v)>=2 and v[0]==v[-1] and v[0] in '"\'': v=v[1:-1]
        elif ' #' in v: v=v.split(' #')[0].strip()
        if v: out[m.group(1)]=v
    return out
def kind(n,v):
    if v.startswith(('sk_','rk_')): return 'stripe_secreta'
    if v.startswith('pk_'): return 'stripe_publica'
    if v.startswith('whsec_'): return 'stripe_webhook'
    if v.startswith('price_') or v.startswith('prod_') or 'STRIPE' in n: return 'stripe_config'
    if 'SUPABASE' in n: return 'supabase'
    if re.search(r'DATABASE|POSTGRES|REDIS|UPSTASH',n): return 'banco'
    if re.search(r'SECRET|TOKEN|PASSWORD|_KEY|AUTH|JWT',n): return 'segredo'
    return 'config'
def bad(p): return any(x in p for x in ('all-saas','migracao-vercel','/lixo/','JARVIS','.example','.bak'))
def gitremote(d):
    try:
        u=subprocess.run(['git','-C',d,'remote','get-url','origin'],capture_output=True,text=True,timeout=10).stdout.strip()
        u=re.sub(r'https://[^@/]+@','https://',u); u=re.sub(r'^git@github.com:','https://github.com/',u)
        return re.sub(r'\.git$','',u) or None
    except: return None
def stack(d):
    try:
        pj=json.load(open(os.path.join(d,'package.json'))); deps={**pj.get('dependencies',{}),**pj.get('devDependencies',{})}
        s=[n for n,k in (('Next.js','next'),('Vite','vite'),('React','react'),('Vue','vue'),('Supabase','@supabase/supabase-js'),('Stripe','stripe'),('Tailwind','tailwindcss')) if k in deps]
        return ' · '.join(s) or None
    except: return None
# all-saas sections
sections={}; cur=None
for l in open(H+'SaaS/Saastra/cli/all-saas.env',errors='ignore').read().splitlines():
    m=re.match(r'^# ===== (.+) \((.+)\) =====',l)
    if m: cur=(m.group(1),m.group(2)); sections[cur]={}; continue
    m=re.match(r'^([A-Z0-9_]+)=(.*)$',l)
    if m and cur and m.group(2).strip(): sections[cur][m.group(1)]=m.group(2).strip().strip('"')
projects={}; accounts={}; env=[]
for e in accs:
    if 'acct' not in e: continue
    full=[k for k in keys if k['val'][:8]+'…'+k['val'][-4:]==e['mask']]
    val=full[0]['val']; aid=e['acct']
    prev=accounts.get(aid)
    good=[p for p in e['paths'] if not bad(p)]
    if prev and (prev['key'].startswith('sk_') or not good): 
        if not prev.get('project') and good: pass
        else: continue
    src=(good or e['paths'])[0]
    a={'id':aid,'name':e['name'],'key':val,'key_source':src,'source':'api','dashboard_login':'contato@estevamsouza.com.br' if e['name'] in seen_in_browser else None}
    if good:
        envfile=sorted(good,key=lambda p:(not p.endswith('/.env'),len(p)))[0]
        d=H+os.path.dirname(envfile)
        slug=os.path.basename(d).lower()
        if slug not in projects:
            vars_=parse_env(H+envfile)
            site=next((vars_[k] for k in ('NEXT_PUBLIC_SITE_URL','NEXT_PUBLIC_APP_URL','SITE_URL','APP_URL','VITE_APP_URL','NEXT_PUBLIC_URL') if k in vars_ and vars_[k].startswith('http') and 'localhost' not in vars_[k]),None)
            projects[slug]={'slug':slug,'name':e['name'],'local_path':d,'repo_url':gitremote(d),'site_url':site,'stack':stack(d),
                'deploy':'Vercel' if os.path.exists(d+'/.vercel') or os.path.exists(d+'/vercel.json') else None,
                'status':'ativo' if '/Document-macos/sistemas/' in d else 'parado'}
            for n,v in vars_.items(): env.append({'project':slug,'account':aid,'name':n,'value':v,'kind':kind(n,v),'source_file':envfile})
        a['project']=slug
    accounts[aid]=a
# contas sem pasta: variáveis vindas do all-saas.env
for (nm,slug),vs in sections.items():
    sk=vs.get('STRIPE_SECRET_KEY')
    acc=next((a for a in accounts.values() if a['key']==sk),None)
    if acc and not acc.get('project'):
        for n,v in vs.items(): env.append({'project':None,'account':acc['id'],'name':n,'value':v,'kind':kind(n,v),'source_file':'SaaS/Saastra/cli/all-saas.env'})
        acc['notes']=f'Sem pasta própria no HD. Chave vinda do all-saas.env do Saastra (seção {slug}).'
for b in browser:
    accounts[b['acct']]={'id':b['acct'],'name':b['name'],'source':'navegador','dashboard_login':'contato@estevamsouza.com.br',
        'browser_products':b['products'],'notes':('Conta Express ligada ao GitHub Sponsors; o painel dela pede código de login.' if b.get('type')=='express' else 'Sem chave de API no HD. Produtos lidos pelo navegador em 21/12/2026; cadastre uma chave restrita de leitura para sincronizar.')}
# dedupe env (project,account,name)
seen=set(); env2=[]
for v in env:
    k=(v['project'] or '',v['account'] or '',v['name'])
    if k in seen: continue
    seen.add(k); env2.append(v)
seed={'projects':list(projects.values()),'accounts':list(accounts.values()),'env_vars':env2}
json.dump(seed,open('seed.json','w'),ensure_ascii=False); os.chmod('seed.json',0o600)
print(len(projects),'projetos',len(accounts),'contas',len(env2),'variáveis')
for p in projects.values(): print(' ',p['slug'],'|',p['repo_url'],'|',p['site_url'],'|',p['stack'])
