import json,urllib.request,base64,collections,os
keys=json.load(open('keys.json'))
byval=collections.defaultdict(list)
for k in keys:
  if k['val'].startswith(('sk_live','rk_live')): byval[k['val']].append(k)
res=[]
def get(v,path):
  r=urllib.request.Request('https://api.stripe.com/v1/'+path,headers={'Authorization':'Bearer '+v,'Stripe-Version':'2024-06-20'})
  return json.load(urllib.request.urlopen(r,timeout=20))
for v,ks in byval.items():
  e={'mask':v[:8]+'…'+v[-4:],'paths':sorted({k['path'].replace('/Volumes/Sistemas/','') for k in ks})}
  try:
    a=get(v,'account'); e['acct']=a['id']; bp=a.get('business_profile') or {}
    e['name']=(a.get('settings') or {}).get('dashboard',{}).get('display_name') or bp.get('name')
  except Exception as ex: e['err']=str(ex)[:60]
  try:
    p=get(v,'products?active=true&limit=100'); e['products']=len(p['data'])
  except Exception as ex: e['perr']=str(ex)[:40]
  res.append(e)
json.dump(res,open('accounts.json','w'),indent=1)
for e in sorted(res,key=lambda x:x.get('acct','zz')):
  print(e.get('acct','?'),'|',e.get('name'),'|',e['mask'],'| prod',e.get('products',e.get('perr')),'|',e.get('err',''),'|',' ; '.join(p for p in e['paths'] if 'all-saas' not in p)[:140])
