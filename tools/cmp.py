import json,re
R='/root/quran/raw/'
S={}
t=json.load(open(R+'t.json'))
S['tz']={(s,i):a for s in range(78,115) for i,a in enumerate(t[s-1],1)}
S['val']={(v['surah'],v['ayah']):v['text'] for v in json.load(open('/tmp/p/quran-validator/package/data/quran-verses.min.json')) if v['surah']>77}
S['enc']={(c['id'],v['id']):v['text'] for c in json.load(open('/tmp/p/quran-json/package/dist/quran.json')) if c['id']>77 for v in c['verses']}
for e in ['ara-quransimple','ara-quranuthmanihaf','ara-sirajtafseer','ara-jalaladdinalmah']:
  S[e]={(v['chapter'],v['verse']):v['text'] for v in json.load(open(R+e+'.json'))['quran'] if v['chapter']>77}
for k in S: print(k,len(S[k])); [print('  ',x,S[k][x]) for x in [(78,1),(82,6),(96,15),(97,4),(112,1),(109,1)]]
m={}
for s in range(78,115):
  j=json.load(open(R+f'muy{s}.json')); j=j if isinstance(j,list) else j['ayahs']
  for a in j: m[(s,a['ayah'])]=a['text']
print('muy',len(m),'missing',[k for k in S['tz'] if not m.get(k,'').strip()][:20])
for x in [(78,1),(78,2),(80,3),(100,3),(90,1)]: print(x,m.get(x))
