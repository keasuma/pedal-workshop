# python3 ortala.py a.pt b.pt pay cikti : iki ağın ağırlıklarını ortalar (b'nin payı), 8 bit dosyasını yazar
import torch,sys,numpy as np
a,b=torch.load(sys.argv[1]),torch.load(sys.argv[2]);t=float(sys.argv[3]);c={k:a[k]*(1-t)+b[k]*t for k in a};torch.save(c,sys.argv[4]+'.pt');buf=b''
for n,w in c.items():
    w=w.numpy()
    if w.ndim==2:
        s=np.abs(w).max(1,keepdims=True)/127;buf+=s.astype('<f4').tobytes()+np.round(w/s).astype(np.int8).tobytes()
    else: buf+=w.astype('<f4').tobytes()
open(sys.argv[4]+'.bin','wb').write(buf)
