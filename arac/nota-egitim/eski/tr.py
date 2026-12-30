import numpy as np,torch,torch.nn as nn,glob,sys,time,json
torch.manual_seed(1);torch.set_num_threads(4);D=649
def ld(n):
    x=np.fromfile(n+'.x',np.uint8).reshape(-1,D);y=np.fromfile(n+'.y',np.uint8).reshape(-1,51);return torch.from_numpy(x),torch.from_numpy(y)
fs=sorted(f[:-2] for f in glob.glob('t[0-9]*.x'));L=[ld(f) for f in fs];X=torch.cat([l[0] for l in L]);Y=torch.cat([l[1] for l in L]);print(X.shape)
V={n:ld(n) for n in ['val','vtr']}
H1,H2=int(sys.argv[1]),int(sys.argv[2]);T=float(sys.argv[3]);out=sys.argv[4]
net=nn.Sequential(nn.Linear(D,H1),nn.ReLU(),nn.Dropout(.15),nn.Linear(H1,H2),nn.ReLU(),nn.Dropout(.05),nn.Linear(H2,51))
if len(sys.argv)>5: net.load_state_dict(torch.load(sys.argv[5]))
opt=torch.optim.AdamW(net.parameters(),lr=1.5e-3,weight_decay=2e-2);bs=1024;t0=time.time();N=len(X);st=0
def prep(x,aug=False):
    x=x.float()/200
    if aug:
        # rastgele bant kaybı ve gürültü
        m=torch.rand(len(x),1)<.3;k=torch.randint(0,216,(len(x),1));w=torch.randint(4,30,(len(x),1));i=torch.arange(216)[None];z=((i>=k)&(i<k+w)&m).repeat(1,3);x=torch.cat([torch.where(z,x[:,:648]*.6,x[:,:648]),x[:,648:]],1);x[:,:648]=(x[:,:648]+torch.randn(len(x),648)*.02).clamp(0,1.2)
    return x
def ev():
    net.eval()
    for n,(x,y) in V.items():
        with torch.no_grad(): p=torch.sigmoid(net(prep(x)))
        s=[]
        for th in (.5,.7,.85):
            o=p>th;tp=(o&(y==1)).sum().item();fp=(o&(y==0)).sum().item();fn=((~o)&(y==1)).sum().item();s.append(f'{th}: P{tp/(tp+fp+1e-9):.3f} R{tp/(tp+fn):.3f}')
        print('  ',n,' '.join(s),flush=True)
    net.train()
tot=None;lr0=1.5e-3
while True:
    el=time.time()-t0
    if el>T: break
    for g in opt.param_groups: g['lr']=lr0*max(.02,.5*(1+np.cos(np.pi*el/T)))
    i=torch.randint(0,N,(bs,));x=prep(X[i],True);y=Y[i];l=nn.functional.binary_cross_entropy_with_logits(net(x),(y==1).float(),reduction='none');w=torch.where(y==1,1.0,1.3)*(y!=2);l=(l*w).sum()/w.sum();opt.zero_grad();l.backward();opt.step();st+=1
    if st%1500==0: print(st,f'{l.item():.4f}',int(el));ev()
ev();torch.save(net.state_dict(),out+'.pt')
W=[p.detach().numpy() for p in net.state_dict().values()];buf=b'';meta=[]
for w in W:
    if w.ndim==2:
        s=np.abs(w).max(1,keepdims=True)/127;q=np.round(w/s).astype(np.int8);buf+=s.astype('<f4').tobytes()+q.tobytes()
    else: buf+=w.astype('<f4').tobytes()
    meta.append(list(w.shape))
open(out+'.bin','wb').write(buf);print(meta,len(buf))
