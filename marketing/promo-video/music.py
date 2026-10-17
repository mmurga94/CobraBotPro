import numpy as np, wave
SR=44100; SHIFT=5.4; DUR=32.0+SHIFT; N=int(SR*DUR)  # SHIFT: lo que dura la intro de más (promo.html)
out=np.zeros((N,2))
def add(sig, t0, gain=1.0, pan=0.0):
    i=int(t0*SR); j=min(N,i+len(sig))
    if i>=N: return
    s=sig[:j-i]*gain
    out[i:j,0]+=s*(1-pan)*0.5*2**.5 if False else s*np.sqrt((1-pan)/2)
    out[i:j,1]+=s*np.sqrt((1+pan)/2)
def env(n,a,d,s=0.0,rel=None):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/d)
    return e*(1-s)+s
def note(f): return 440*2**((f-69)/12)
BPM=108; beat=60/BPM; bar=4*beat
# I–V–vi–IV en Do: C G Am F
chords=[[48,55,60,64,67],[43,55,59,62,67],[45,52,60,64,69],[41,53,57,60,65]]
t=np.arange(int(bar*SR))/SR
# Pad
for k in range(int(DUR/bar)+1):
    ch=chords[k%4]; seg=np.zeros(len(t))
    for m in ch[1:]:
        f=note(m)
        seg+= (np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*2*f*t+0.3)+0.15*np.sin(2*np.pi*f*1.003*t))
    a=np.minimum(1,t/0.4)*np.minimum(1,(bar-t)/0.4)
    add(seg*a*0.035, k*bar)
    # Bajo
    f=note(ch[0]-12+12)
    for b in range(4):
        n=int(beat*SR*0.9); tt=np.arange(n)/SR
        bs=np.sin(2*np.pi*f*tt)+0.4*np.sin(2*np.pi*2*f*tt)
        g=0.0 if k*bar+b*beat<5.3 else 0.16
        add(bs*env(n,0.01,0.25)*g, k*bar+b*beat)
    # Arpegio pluck en corcheas
    pattern=[2,3,4,3,1,3,4,2]
    for e8 in range(8):
        m=ch[pattern[e8]]+12; f=note(m); n=int(0.5*SR); tt=np.arange(n)/SR
        pl=(np.sin(2*np.pi*f*tt)+0.5*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*12))*env(n,0.004,0.18)
        tm=k*bar+e8*beat/2
        g=0.04 if tm<5.3 else 0.075
        add(pl*g, tm, pan=0.3 if e8%2 else -0.3)
# Batería desde 3.4 s
rng=np.random.default_rng(3)
def kick():
    n=int(0.35*SR); tt=np.arange(n)/SR
    f=50+120*np.exp(-tt*30); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-tt*9)
def hat():
    n=int(0.06*SR); x=rng.standard_normal(n); x=np.diff(np.concatenate([[0],x]))
    return x*np.exp(-np.arange(n)/SR*70)
def clap():
    n=int(0.2*SR); x=rng.standard_normal(n)
    return x*np.exp(-np.arange(n)/SR*22)
start=5.3
b=0
while True:
    tm=start+b*beat
    if tm>30.6+SHIFT: break
    if not (25.7+SHIFT<tm<26.5+SHIFT):
        add(kick()*0.5, tm)
        add(hat()*0.05, tm+beat/2, pan=0.4)
        if b%2==1: add(clap()*0.07, tm, pan=-0.1)
    b+=1
# SFX
def ding(f0, gain=0.25):
    n=int(1.0*SR); tt=np.arange(n)/SR
    s=(np.sin(2*np.pi*f0*tt)+0.5*np.sin(2*np.pi*f0*2.76*tt)*np.exp(-tt*6))*np.exp(-tt*4)
    s2=np.zeros(n); off=int(0.11*SR); s2[off:]=(np.sin(2*np.pi*f0*1.335*tt[:n-off]))*np.exp(-tt[:n-off]*4)
    return (s+s2)*gain
def pop():
    n=int(0.08*SR); tt=np.arange(n)/SR
    return np.sin(2*np.pi*(900-5000*tt)*tt)*np.exp(-tt*60)*0.35
def chime():
    n=int(1.2*SR); tt=np.arange(n)/SR; s=np.zeros(n)
    for i,m in enumerate([72,76,79,84]):
        o=int(i*0.07*SR); s[o:]+=np.sin(2*np.pi*note(m)*tt[:n-o])*np.exp(-tt[:n-o]*5)
    return s*0.12
def whoosh(d=0.6):
    n=int(d*SR); x=rng.standard_normal(n); tt=np.arange(n)/SR
    # Pasa-banda barato: dos filtros de un polo
    y=np.zeros(n); a=0.0; prev=0.0
    from itertools import accumulate
    k=np.linspace(0.02,0.25,n)
    for i in range(n):
        a+= k[i]*(x[i]-a); y[i]=a-prev*0.6; prev=a
    e=np.sin(np.pi*tt/d)**2
    return y*e*0.25
# Intro: teclas al escribir el monto, golpe en "fastidio", tachones y la solución
for i in range(9): add(pop()*0.5, (0.8 + i*1.4/9 + 0.02*(i%3))*1.15)
def thud():
    n=int(0.5*SR); tt=np.arange(n)/SR
    return np.sin(2*np.pi*(110-60*tt)*tt)*np.exp(-tt*8)*0.45
add(thud(), 1.15); add(thud()*0.8, 3.05)
for i in range(4): add(whoosh(0.25)*0.8, (3.4 + i*0.12)*1.15)
add(chime()*1.3, 5.3); add(pop()*0.7, 6.3); add(whoosh(0.4)*0.7, 6.9); add(ding(1046.5), 7.3)
# Notificaciones y análisis (tiempos de la versión sin intro + SHIFT)
for tm in [4.5, 8.6, 9.6]: add(ding(1046.5), tm+SHIFT)
add(pop(), 6.5+SHIFT); add(chime(), 7.0+SHIFT)
for tm in [3.3, 13.55, 20.5, 23.3, 26.05]: add(whoosh(), tm+SHIFT-0.15)
add(chime()*1.4, 26.45+SHIFT)
# Master: fade in/out + limitador suave
tt=np.arange(N)/SR
out*= np.minimum(1, tt/0.6)[:,None] * np.clip((DUR-tt)/1.6,0,1)[:,None]
out=np.tanh(out*1.6)/np.tanh(1.6)*0.85
w=wave.open('music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
print('ok', np.abs(out).max())
