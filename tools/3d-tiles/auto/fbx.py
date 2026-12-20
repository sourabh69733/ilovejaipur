"""Minimal binary FBX reader: nodes as (name, props, children)."""
import struct, zlib
import numpy as np
def load(path):
    b=open(path,'rb').read(); assert b[:18]==b'Kaydara FBX Binary'; ver,=struct.unpack_from('<I',b,23); big=ver>=7500
    def node(o):
        end,n,_=struct.unpack_from('<QQQ' if big else '<III',b,o); o+=24 if big else 12; l=b[o]; name=b[o+1:o+1+l].decode('latin1'); o+=1+l
        if end==0: return None,o
        P=[]
        for _ in range(n):
            t=chr(b[o]); o+=1
            if t in 'YCIFDL': f={'Y':'<h','C':'<?','I':'<i','F':'<f','D':'<d','L':'<q'}[t]; P.append(struct.unpack_from(f,b,o)[0]); o+=struct.calcsize(f)
            elif t in 'SR': k,=struct.unpack_from('<I',b,o); P.append(b[o+4:o+4+k]); o+=4+k
            else:
                c,e,k=struct.unpack_from('<III',b,o); o+=12; d=b[o:o+k]; o+=k; d=zlib.decompress(d) if e else d; P.append(np.frombuffer(d,{'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'u1'}[t],c))
        K=[]
        while o<end:
            c,o=node(o)
            if c is None: break
            K.append(c)
        return (name,P,K),end
    o=27; R=[]
    while True:
        c,o=node(o)
        if c is None: return ver,R
        R.append(c)
