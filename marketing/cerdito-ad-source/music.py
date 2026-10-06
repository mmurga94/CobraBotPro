import math, random, struct, wave
SR, DUR, BPM = 44100, 41.0, 104
N = int(SR * DUR)
L = [0.0] * N
beat = 60 / BPM
random.seed(1)

def add(t0, fn, dur, gain):
    s = int(t0 * SR)
    for i in range(int(dur * SR)):
        if s + i >= N: break
        L[s + i] += gain * fn(i / SR)

def mtof(m): return 440 * 2 ** ((m - 69) / 12)

# Chords: C - G - Am - F (I V vi IV), one bar each
chords = [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]]
bar = beat * 4
t, k = 0.0, 0
while t < DUR:
    ch = chords[k % 4]
    for n in ch:
        f = mtof(n)
        add(t, lambda x, f=f: (math.sin(2*math.pi*f*x) + .3*math.sin(4*math.pi*f*x)) * min(1, x/.3) * math.exp(-x*.35), bar, .05)
    b = mtof(ch[0] - 24)
    for j in range(4):  # bass on each beat
        add(t + j*beat, lambda x, f=b: math.sin(2*math.pi*f*x) * math.exp(-x*5), beat, .22)
    # plucky arpeggio in 8ths
    arp = ch + [ch[0] + 12]
    for j in range(8):
        f = mtof(arp[j % 4] + 12)
        add(t + j*beat/2, lambda x, f=f: (1 if math.sin(2*math.pi*f*x) > 0 else -1) * math.exp(-x*14), beat/2, .025)
    t += bar; k += 1

# drums: start full groove after the hook (4s)
for i in range(int(DUR / beat)):
    bt = i * beat
    if bt >= 4.4:
        add(bt, lambda x: math.sin(2*math.pi*(50 + 120*math.exp(-x*30))*x) * math.exp(-x*9), .3, .5)  # kick
        add(bt + beat/2, lambda x: random.uniform(-1, 1) * math.exp(-x*60), .06, .08)  # hat
        if i % 2 == 1:
            add(bt, lambda x: random.uniform(-1, 1) * math.exp(-x*18), .2, .16)  # clap

# SFX
def pop(t, f=880):
    add(t, lambda x: math.sin(2*math.pi*(f + 600*math.exp(-x*40))*x) * math.exp(-x*22), .2, .25)
def chime(t):
    for d, f in ((0, 1046.5), (.09, 1568), (.18, 2093)):
        add(t + d, lambda x, f=f: math.sin(2*math.pi*f*x) * math.exp(-x*6), .8, .13)
# pencil scratches for each handwritten line, then a 'thud' when the note shakes
for i in range(8):
    add(.7+i*.27, lambda x: random.uniform(-1,1)*math.exp(-x*9)*(.6+.4*math.sin(x*180)), .22, .12)
add(2.9, lambda x: math.sin(2*math.pi*(70+60*math.exp(-x*20))*x)*math.exp(-x*7), .5, .6)
pop(7.7, 700); pop(8.3, 900)
D = 4.0  # base timeline shift (+1s longer hook, +3s 'two options' scene)
add(8.5+D, lambda x: random.uniform(-1,1)*math.exp(-x*25), .25, .3)
for t in (8.8, 12.6, 17.0, 22.4, 27.2): pop(t+D, 500)
add(10.7+D, lambda x: random.uniform(-1,1)*math.exp(-x*12)*math.sin(x*40), .35, .25)
pop(13.6+D, 1100); pop(14.6+D, 1100); pop(20.6+D, 800); pop(23.1+D, 900)
for i in range(5): pop(31.2+D+i*.18, 900+i*120)
chime(4.6); chime(11.0+D); chime(29.4+D); chime(34.4+D)
# fade in/out + normalize
peak = max(abs(v) for v in L) or 1
out = bytearray()
for i, v in enumerate(L):
    t = i / SR
    g = min(1, t/.3) * min(1, (DUR - t)/1.5)
    s = int(max(-1, min(1, v/peak*.9*g)) * 32767)
    out += struct.pack('<hh', s, s)
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(bytes(out))
