exec(open('/root/quran/build/cmp2.py').read().split("def n(x)")[0])
import unicodedata,difflib
def base(x):
  x=x.replace('\u0640','').replace('\u00a0',' ').replace('ى','ي')
  x=x.replace('\u0623','ا\u0654').replace('\u0625','ا\u0655').replace('\u0626','ي\u0654').replace('\u0624','و\u0654').replace('آ','ا\u0653')
  # tanween written for iqlab with small meem: one encoding keeps tanween, other single haraka
  x=re.sub('[ۖ-ۜ۞۩]','',x); x=re.sub(r'\s+',' ',x).strip()
  x=re.sub('([\u064b-\u065f\u0670\u06df-\u06ed]+)',lambda m:''.join(sorted(m[0])),x)
  return x
def nv(x): return base(x.replace('\u0652','#').replace('\u06df','@'))
def ne(x): return base(x.replace('\u06e1','#').replace('\u0652','@').replace('\u0657','ً').replace('\u065e','ٌ').replace('\u0656','ٍ'))
c=0
for k in S['val']:
  A,B=nv(S['val'][k]),ne(S['enc'][k])
  if A!=B:
    o=[(A[max(0,a-3):b+2],B[max(0,x-3):y+2],[hex(ord(z)) for z in A[a:b]],[hex(ord(z)) for z in B[x:y]]) for t,a,b,x,y in difflib.SequenceMatcher(None,A,B,False).get_opcodes() if t!='equal']
    c+=1; print(k,o)
print('remaining',c)
