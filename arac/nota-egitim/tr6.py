import numpy as np,torch,torch.nn as nn,glob,sys,time
torch.manual_seed(2);torch.set_num_threads(4);D=650;H=300;K=216
G=int(sys.argv[1]);T=float(sys.argv[2]);out=sys.argv[3]
def ld(n):
    x=np.fromfile(n+'.x',np.uint8).reshape(-1,H,D);y=np.fromfile(n+'.y',np.uint8).reshape(-1,H,51);return torch.from_numpy(x),torch.from_numpy(y)
def giris(x): # 43 ms, 85 ms, 32 ms önceki 43 ms, vuruştan beri, 21 ms, seviye değişimi
    a=x[...,:K];r=(x[...,649:650]-.5)*2/2.5;e=torch.zeros_like(a);e[:,6:]=a[:,:-6]-r[:,6:];return torch.cat([x[...,:432],e.clamp(0,1.2),x[...,648:649],x[...,432:648],x[...,649:650]],-1)
class Net(nn.Module):
    def __init__(s):
        super().__init__();s.a=nn.Linear(866,192);s.b=nn.Linear(192,96);s.g=nn.GRU(96,G,batch_first=True);s.o=nn.Linear(G+96,102)
        w=torch.load('m2.pt')
        with torch.no_grad():
            s.a.weight.zero_();s.a.weight[:,:649]=w['0.weight'];s.a.bias.copy_(w['0.bias']);s.b.weight.copy_(w['3.weight']);s.b.bias.copy_(w['3.bias']);s.o.weight[:,:G]*=.1;s.o.weight[:51,G:]=w['6.weight'];s.o.bias[:51]=w['6.bias'];s.o.weight[51:,G:]=w['6.weight']*.5;s.o.bias[51:]=-4
    def forward(s,x):
        d=nn.functional.dropout;a=d(torch.relu(s.a(x)),.1,s.training);b=torch.relu(s.b(a));g,_=s.g(d(b,.05,s.training));return s.o(torch.cat([d(g,.1,s.training),b],-1))
net=Net()
L=[ld(f[:-2]) for f in sorted(glob.glob('v6/s4*.x')+glob.glob('s45*.x'))];X=torch.cat([l[0] for l in L]);Y=torch.cat([l[1] for l in L]);del L;print(X.shape,sum(p.numel() for p in net.parameters()),flush=True);vx,vy=ld('sval')
if len(sys.argv)>4: net.load_state_dict(torch.load(sys.argv[4]))
LR=1e-3;opt=torch.optim.AdamW(net.parameters(),lr=LR,weight_decay=1e-2);t0=time.time();st=0;bs=24;S=100
def ev():
    net.eval()
    with torch.no_grad(): p=torch.sigmoid(torch.cat([net(giris(vx[i:i+20].float()/200)) for i in range(0,len(vx),20)]))
    r=[]
    for nm,q,y,ths in (('nota',p[...,:51],vy&3,(.5,.7,.85)),('vur',p[...,51:],vy>>2,(.3,.5,.7))):
        for th in ths:
            o=q>th;tp=(o&(y==1)).sum().item();fp=(o&(y==0)).sum().item();fn=((~o)&(y==1)).sum().item();r.append(f'{nm}{th}: P{tp/(tp+fp+1e-9):.3f} R{tp/(tp+fn):.3f}')
    print('  ',' '.join(r),flush=True);net.train()
ev();l=nn.functional.binary_cross_entropy_with_logits
def kaydet():
    torch.save(net.state_dict(),out+'.pt');buf=b''
    for n,w in net.state_dict().items():
        w=w.numpy()
        if w.ndim==2:
            s=np.abs(w).max(1,keepdims=True)/127;buf+=s.astype('<f4').tobytes()+np.round(w/s).astype(np.int8).tobytes()
        else: buf+=w.astype('<f4').tobytes()
    open(out+'.bin','wb').write(buf);print('kayıt',st,len(buf),flush=True)
while True:
    el=time.time()-t0
    if el>T: break
    for g in opt.param_groups: g['lr']=LR*min(1,(st+1)/100)*max(.02,.5*(1+np.cos(np.pi*el/T)))
    i=torch.randint(0,len(X),(bs,));o=int(torch.randint(0,H-S+1,(1,))) if torch.rand(1)<.75 else 0
    x=X[i,o:o+S].float()/200;y=Y[i,o:o+S];m=(torch.rand(bs,1,1)<.3);k=torch.randint(0,216,(bs,1,1));w=torch.randint(4,30,(bs,1,1));j=torch.arange(216)[None,None];z=((j>=k)&(j<k+w)&m).repeat(1,1,3);x=torch.cat([torch.where(z,x[...,:648]*.6,x[...,:648])+torch.randn(bs,S,648)*.02,x[...,648:]],-1).clamp(0,1.2)
    p=net(giris(x));a=y&3;b=y>>2;wa=torch.where(a==1,1.0,1.5)*(a!=2);wb=torch.where(b==1,1.0,1.0)*(b!=2)
    if o: wa[:,:12]=0;wb[:,:12]=0
    L1=(l(p[...,:51],(a==1).float(),reduction='none')*wa).sum()/wa.sum()+.5*(l(p[...,51:],(b==1).float(),reduction='none')*wb).sum()/wb.sum()
    opt.zero_grad();L1.backward();nn.utils.clip_grad_norm_(net.parameters(),1.);opt.step();st+=1
    if st%500==0: print(st,f'{L1.item():.4f}',int(el));ev()
    if st%2000==0: kaydet()
ev();kaydet()
