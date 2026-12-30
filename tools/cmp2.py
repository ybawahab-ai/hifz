import json,re,collections
exec(open('/root/quran/build/cmp.py').read().split("for k in S: print")[0])
S['qa']={(v['chapter'],v['verse']):v['text'] for v in json.load(open(R+'qa.json'))['quran'] if v['chapter']>77}
def n(x):
  x=x.replace('\u200f','').replace('\u0640','').replace('\u00a0',' ')
  for a,b in [('ۡ','ْ'),('ࣰ','ً'),('ࣱ','ٌ'),('ࣲ','ٍ'),('\u0657','ً'),('\u065e','ٌ'),('\u0656','ٍ'),('آ','آ')]: x=x.replace(a,b)
  x=re.sub('[ۖ-ۜ۞۩ۛ]','',x)  # pause marks
  import unicodedata
  x=re.sub(r'\s+',' ',x).strip()
  # order marks
  return re.sub('([\u064b-\u0655\u0670\u06df-\u06ed]+)',lambda m:''.join(sorted(m[0])),x)
for b in ['enc','ara-quranuthmanihaf','qa']:
  d=[k for k in S['val'] if n(S['val'][k])!=n(S[b][k])]
  print(b,'diff',len(d)); 
  c=collections.Counter()
  import difflib
  for k in d:
    A,B=n(S['val'][k]),n(S[b][k])
    for o in difflib.SequenceMatcher(None,A,B,False).get_opcodes():
      if o[0]!='equal': c[(' '.join('%04x'%ord(z) for z in A[o[1]:o[2]]),' '.join('%04x'%ord(z) for z in B[o[3]:o[4]]))]+=1
  for x in c.most_common(25): print('  ',x)
# words mapping vs simple
P=set('ۖۗۚۛۙۘۜ۞۩')
w=lambda x:[z for z in x.split() if z not in P]
bad=[k for k in S['tz'] if len(w(S['tz'][k]))!=len(S['val'][k].split())]
print('wordcount diffs',bad); print([ (k,S['val'][k]) for k in bad if k not in[(82,6),(84,6),(89,27),(109,1)]])
print('pause in val',collections.Counter(z for v in S['val'].values() for z in v if '\u06d6'<=z<='\u06ed'),'tz',collections.Counter(z for v in S['tz'].values() for z in v if z in P))
