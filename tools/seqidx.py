# Builds dict/seq.txt: which shard of dict/b holds each JMdict entry, so an entry can be found by its id
# (a Jiten backup names words by JMdict id). Sorted ids, each written as the gap from the one before in base 36,
# followed by its shard number in two base-36 digits; items separated by commas.
import json,glob,os,sys
root=sys.argv[1] if len(sys.argv)>1 else '.'
m={}
for f in sorted(glob.glob(os.path.join(root,'dict/b/*.json'))):
    b=int(os.path.basename(f)[:3])
    for e in json.load(open(f,encoding='utf-8')):m.setdefault(e[0],b)
D='0123456789abcdefghijklmnopqrstuvwxyz'
def b36(n):
    s=''
    while True:
        s=D[n%36]+s;n//=36
        if not n:return s
out=[];p=0
for k in sorted(m):out.append(b36(k-p)+b36(m[k]).rjust(2,'0'));p=k
open(os.path.join(root,'dict/seq.txt'),'w').write(','.join(out))
print(len(out),'entries')
