import re,glob,json,os,subprocess,numpy as np,collections
from concurrent.futures import ThreadPoolExecutor
NM=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11);G='/tmp/gd/';S=collections.defaultdict(lambda:collections.defaultdict(list))
for k in ('direct','clean'):
    for f in glob.glob(G+f'electric-guitar-FSBS-{k}/samples/bridge/*'):
        m=re.match(r'([A-G])(#?)(\d)_s\d_(soft_)?(\d+)\.',os.path.basename(f))
        if m: S[f'fsbs_{k}_{"y" if m[4] else ""}{int(m[5])}'][NM[m[1]]+(m[2]=='#')+12*(int(m[3])+1)].append(f)
for f in glob.glob(G+'spanish*/samples/*.flac'):
    m=re.match(r'([A-G])(#?)(\d)',os.path.basename(f));S['spanish_1'][NM[m[1]]+(m[2]=='#')+12*(int(m[3])+1)].append(f)
for c in ('black','green'):
    for a in ('ord','stac','hammer'):
        for f in glob.glob(G+f'karo*/Samples/{c}/{a}/*.wav'):
            m=re.match(r'[a-z]+_([a-g])(b?)(\d)_(.*)\.wav',os.path.basename(f))
            if m: S[f'karo_{c}_{a}_{m[4]}'][NM[m[1].upper()]-(m[2]=='b')+12*int(m[3])].append(f)
def oku(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-t','2.3','-f','f32le','-'],capture_output=True).stdout,np.float32)
    if len(x)<6000: return None
    pk=np.abs(x[:24000]).max()
    if pk<.0005: return None
    i=max(0,int(np.argmax(np.abs(x)>.05*pk))-24);return x[i:i+91200]/pk
def perde(x,m): # beklenen perdeye göre sapma (yarım ses)
    y=x[3000:3000+16384]*np.hanning(min(16384,len(x)-3000)) if len(x)<19384 else x[3000:19384]*np.hanning(16384)
    F=np.abs(np.fft.rfft(y,1<<17));f0=440*2**((m-69)/12);b=[]
    for d in np.arange(-13,13.01,.1):
        f=f0*2**(d/12);b.append((sum(np.log(1e-9+F[int(round(f*k/48000*(1<<17)))]) for k in range(1,7)),d))
    return max(b)[1]
def yap(n):
    ix={};out=[];pos=0;src={};sap=[]
    for m,fs in S[n].items():
        x=oku(sorted(fs)[0])
        if x is None: continue
        d=perde(x,m);sap.append(round(d,1))
        if abs(d)>.6: continue
        src[m]=(x,d)
    if len(src)<8: return n,'az',len(src),sap[:12]
    for m in range(38,89):
        k=min(src,key=lambda q:abs(q-m))
        if abs(k-m)>3: continue
        x,d=src[k];r=2**((m-k-d)/12);t=np.arange(0,len(x)-1,r);y=np.interp(t,np.arange(len(x)),x).astype('<f4');ix[m]=[pos,len(y)];pos+=len(y);out.append(y)
    np.concatenate(out).tofile(f'/tmp/nn/w2/{n}.f32');json.dump(ix,open(f'/tmp/nn/w2/{n}.json','w'));return n,len(ix),len(src),collections.Counter(sap).most_common(3)
os.makedirs('/tmp/nn/w2',exist_ok=True)
with ThreadPoolExecutor(4) as e:
    for r in e.map(yap,sorted(S)): print(*r,flush=True)
