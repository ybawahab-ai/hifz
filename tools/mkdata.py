import json,re,gzip
exec(open('/root/quran/build/cmp2.py').read().split("def n(x)")[0])
r=json.load(open('/tmp/p/_tilawa_core/package/assets/ref-v6-45.json'))
P=set('ۖۗۚۛۙۘۜ۞۩')
rr={(a[0],a[1]):[r['dict'][i][0] for i in a[2]] for a in r['packedAyahs'] if a[0]>77}
w=lambda x:[z for z in x.split() if z not in P]
bad=[k for k in S['val'] if w(S['val'][k])!=rr[k]]
print('Tanzil(uthmani) vs QUL: ayat differing',len(bad),[(k,w(S['val'][k]),rr[k]) for k in bad[:4]])
def smap(k):
  a=w(S['tz'][k]);b=w(S['val'][k]);m=[];j=0;i=0
  while i<len(a):
    if a[i]=='يَا': m+= [j,j]; i+=2; j+=1
    else: m.append(j); i+=1; j+=1
  assert j==len(b) and len(m)==len(a),k
  return m
def skel(x): # consonant skeleton without weak letters
  x=re.sub('[^\u0621-\u064a\u0671]','',x); x=re.sub('[اأإآٱىيوؤئء\u0640]','',x); return x.replace('ة','ت')
for k in S['tz']:
  m=smap(k);a=w(S['tz'][k]);b=w(S['val'][k])
  for i,j in enumerate(m):
    if a[i]=='يَا':continue
    A,B=skel(a[i]),skel(b[j])
    if A!=B: print('skel',k,a[i],b[j])
# meanings
muy={}
for s in range(78,115):
  j=json.load(open(R+f'muy{s}.json')); j=j if isinstance(j,list) else j['ayahs']
  for a in j: muy[(s,a['ayah'])]=a['text'].split('[التفسير]')[-1].strip()
sir={}
for k,x in S['ara-sirajtafseer'].items():
  m=re.search(r'\((.*)\)\s*$',x,re.S); sir[k]=m[1].strip() if m else ''
names=json.load(open('/tmp/p/quran-validator/package/data/quran-surahs.json')); print(str(names[77])[:300])
qj={c['id']:c for c in json.load(open('/tmp/p/quran-json/package/dist/quran.json'))}
D=[]
for s in range(78,115):
  n=len(t[s-1]); ay=[];last=None;st=0
  for i in range(1,n+1):
    k=(s,i); mu=muy[k]
    # grouped tafsir: same text covers several ayat
    if i>1 and mu==muy[(s,i-1)]: ref=st
    else: st=i; ref=0
    e={'t':S['val'][k],'g':sir[k]}
    if ref: e['mr']=ref
    else: e['m']=mu
    ay.append(e)
  D.append({'n':s,'ar':qj[s]['name'],'en':qj[s]['transliteration'],'type':qj[s]['type'],'a':ay})
T={}
for rid,f in [('muallim','Husary_Muallim_128kbps'),('husary','Husary_128kbps'),('alafasy','Alafasy_128kbps'),('minshawi','Minshawy_Murattal_128kbps')]:
  g=json.loads(gzip.open(R+f+'.gz').read()); print(rid,{k:(len(v)) for k,v in g.items() if k[0]=='~'}, g.get('~u'))
  o={}
  for k in S['tz']:
    v=g['%d:%d'%k]; m=smap(k); q=[]
    for z in range(0,len(v),4):
      a,b,x,y=v[z:z+4]; q+=[m[a],m[b-1]+1,x,y]
    assert max(q[0::4])<len(w(S['val'][k]))
    o['%d:%d'%k]=q
  miss=[k for k in o if set(range(len(w(S['val'][tuple(map(int,k.split(':')))]))))-{j for z in range(0,len(o[k]),4) for j in range(o[k][z],o[k][z+1])}]
  print('  ayat with an untimed word',len(miss),miss[:5], 'total min',round(sum(v[-1] for v in o.values())/60000,1))
  T[rid]=o
import os
os.makedirs('/root/quran/app/data',exist_ok=True)
json.dump(D,open('/root/quran/app/data/juz30.json','w'),ensure_ascii=False,separators=(',',':'))
for r_ in T: json.dump(T[r_],open(f'/root/quran/app/data/t-{r_}.json','w'),separators=(',',':'))
print('no gharib',sum(1 for v in sir.values() if not v),'empty muy',sum(1 for v in muy.values() if not v))
print([ (d['n'],d['ar'],d['en']) for d in D])
L=sorted(((len(v),k) for k,v in muy.items()),reverse=True)[:3];print(L)
