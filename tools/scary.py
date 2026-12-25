# Builds the high-altitude ambiences and creature sounds by slowing, reversing, stretching and
# echoing recordings that are already in audio/. Usage: python3 tools/scary.py
import subprocess, os, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
from fractions import Fraction
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); SR = 44100; R = np.random.default_rng(7)
def load(n):
    b = subprocess.run(['ffmpeg','-v','error','-i',f'{A}/{n}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).astype(float)
def rate(x, r): f = Fraction(1/r).limit_denominator(60); return resample_poly(x, f.numerator, f.denominator)  # r < 1: slower and deeper
def filt(x, lo=None, hi=None, o=2):
    if lo: x = sosfilt(butter(o, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(o, hi, 'low', fs=SR, output='sos'), x)
    return x
def norm(x, p=1.): return x * p / (np.abs(x).max() + 1e-9)
def verb(x, sec=3., hi=4000, wet=.6):
    n = int(sec*SR); ir = filt(R.standard_normal(n)*np.exp(-np.arange(n)/SR*6.9/sec), 120, hi); ir /= np.sqrt((ir**2).sum())
    y = fftconvolve(x, ir); d = np.zeros_like(y); d[:len(x)] = x; return d*(1-wet) + y*wet
def stretch(x, secs, win=.35):  # paulstretch: smears any recording into a long pad
    n = int(win*SR)//2*2; w = np.hanning(n); out = np.zeros(int(secs*SR)+n); hop = n//2; k = int(secs*SR/hop)
    if len(x) < n+1: x = np.pad(x, (0, n+1-len(x)))
    for i in range(k):
        s = int(i/k*(len(x)-n)); f = np.fft.rfft(x[s:s+n]*w); out[i*hop:i*hop+n] += np.fft.irfft(np.abs(f)*np.exp(2j*np.pi*R.random(len(f))))*w
    return out[:int(secs*SR)]
N = 16; L = int((N+3)*SR); T = np.arange(L)/SR
def lay(ev, amp=1.):  # drop sounds at given times into the bed
    o = np.zeros(L)
    for t, x, a in ev:
        i = int(t*SR); m = min(len(x), L-i)
        if m > 0: o[i:i+m] += x[:m]*a
    return o*amp
def lfo(per, lo, hi, ph=0): k = max(1, round(N/per)); return lo+(hi-lo)*(.5+.5*np.sin(2*np.pi*k*T/N+ph))
def choir(src, notes, q=60): # push a crowd through tuned resonators until it sings
    o = np.zeros(L); base = stretch(src, N+3, .5)[:L]; F = np.fft.rfft(base); f = np.fft.rfftfreq(L, 1/SR)
    for n in notes:
        g = np.zeros_like(f)
        for h, a in [(1,1),(2,.5),(3,.28),(4,.14)]: g += a*np.exp(-((f-n*h)/(n*h/q))**2)
        y = np.fft.irfft(F*g, L); o += norm(y)
    return norm(o)
wind = lambda lo, hi: norm(filt(R.standard_normal(L), lo, hi))
crowd, cheer, metal, plate, deep, deep2, boom, punch, bing, boing, space = [load(n) for n in 'crowd cheer metal plate deep deep2 boom punch bing boing space'.split()]
voices = [load('v_'+n) for n in 'ready record mission level congrats winner power combo'.split()]; go = load('v_go'); clicks = [load(n) for n in ['click','select','chips']]; zap = load('zap'); thrust = load('thrust'); plank = load('plank')
whale = norm(verb(np.concatenate([rate(boing, .22)[:int(2.6*SR)][::-1], rate(boing, .3)[:int(1.5*SR)]]), 3.5, 1800, .55))
heart = norm(np.concatenate([rate(punch, .45)[:int(.3*SR)], .7*rate(punch, .4)[:int(.45*SR)]])); groan = norm(verb(rate(metal, .13)[:int(4*SR)], 4, 900, .7)); bell = norm(verb(rate(bing, .25)+.5*np.pad(rate(bing,.3),(0,9**5))[:len(rate(bing,.25))], 5, 5000, .5))
whisp = [norm(verb(filt(v[::-1], 1500, 9000), 1.8, 7000, .5)) for v in voices]
def geiger(rate_hz):
    o = np.zeros(L); t = 0; ck = norm(filt(R.standard_normal(90)*np.exp(-np.arange(90)/14), 1500))
    while t < N+2.9: t += R.exponential(1/(rate_hz*(.25+2.2*(np.sin(2*np.pi*3*t/N)>.35)+.5))); i = int(t*SR); o[i:i+90] += (ck*R.uniform(.45,1))[:max(0, L-i)][:90]
    return o
chit = lambda n, p: np.concatenate([np.pad(norm(filt(rate(plank, p*R.uniform(.85,1.2))[:int(.03*SR)], 900))*R.uniform(.5,1), (0, int(R.uniform(.008,.03)*SR))) for _ in range(n)])
sirenF = 420+230*(.5-.5*np.cos(2*np.pi*2*T/N)); siren = np.sin(2*np.pi*np.cumsum(sirenF)/SR); siren = verb(np.tanh(siren*2), 4, 1400, .85)[:L]
th = 520+260*np.sin(2*np.pi*3*T/N)+130*np.sin(2*np.pi*7*T/N)+14*np.sin(2*np.pi*88*T/N); theremin = np.sin(2*np.pi*np.cumsum(th)/SR)
at = lambda *l: list(l)
BEDS = {
 'a_isles': wind(200,1400)*lfo(5,.12,.4)+.5*choir(crowd,[293.7,440,587.3])*lfo(8,.3,.8),
 'a_jelly': .5*norm(filt(rate(space,.6)[:L],None,1500))+lay([(1.5,whale,.7),(8.4,rate(whale,.8),.6),(12.5,rate(whale,1.25),.35)])+.12*wind(60,400)+lay([(t,np.sin(2*np.pi*np.cumsum(np.linspace(f,f*2.4,3500))/SR)*np.hanning(3500),.12) for t,f in zip(R.uniform(0,18,46),R.uniform(300,800,46))]),
 'a_dragon': .45*choir(cheer,[73.4,110,146.8,155.6],40)+lay([(t,rate(punch,.33),.9 if i%4==0 else .5) for i,t in enumerate(np.arange(0,19,1.0))])+.25*wind(80,500)*lfo(4,.2,1)+lay([(6.2,norm(verb(rate(cheer,.24)[:int(2.4*SR)],3,900,.5)),.5)]),
 'a_saucer': .22*verb(theremin*lfo(4,.2,1),3,3500,.6)[:L]+.35*norm(filt(rate(space,.8)[:L],None,2500))+lay([(t,verb(rate(zap,r),1.5,5000,.5),.2) for t,r in [(2,1.6),(2.4,2),(7.1,.7),(11.5,1.4),(11.8,1.7),(12.1,2.1)]])+.06*wind(2500,7000)*lfo(2,0,1),
 'a_gold': .8*choir(crowd,[146.8,220,293.7,370,440,587.3],90)*lfo(8,.55,1)+lay([(0.5,bell,.5),(5.8,rate(bell,1.335),.4),(10.6,rate(bell,.75),.5)]),
 'a_white': .10*np.sin(2*np.pi*3136*np.round(T*0+1)*T)*lfo(8,.1,1)+.3*wind(300,900)*lfo(8,.1,.8)+lay([(t,whisp[i%8],.55) for i,t in enumerate([.6,2.9,4.1,6.6,8.3,9.2,11.9,13.6])])+lay([(5,norm(verb(rate(plank,.5),5,2500,.8)),.4),(14,norm(verb(rate(plate,.4),5,2500,.8)),.3)]),
 'a_void': .5*np.tanh(2*(np.sin(2*np.pi*55*T)+np.sin(2*np.pi*56*T)+.5*np.sin(2*np.pi*110.5*T)))*lfo(8,.3,.7)+lay([(t,heart,.8) for t in np.arange(.4,19,1.6)])+.35*wind(350,1100)*np.clip(lfo(4,-.6,1),0,1)+lay([(3,groan,.7),(11,rate(groan,.8),.7)]),
 'a_fallout': .55*geiger(14)+.16*np.tanh(3*sum(np.sin(2*np.pi*50*h*T)/h for h in [1,2,3,5]))+.3*norm(siren)*lfo(16,.2,.8)+.3*norm(filt(stretch(rate(thrust,.5),N+3)[:L],None,500)),
 'a_hive': lay([(t,chit(R.integers(8,30),R.uniform(1.4,3)),R.uniform(.25,.7)) for t in R.uniform(0,18,30)])+.2*np.tanh(2*np.sin(2*np.pi*(118*T)+3*np.sin(2*np.pi*22*T)))*lfo(5,.2,1)+.4*choir(cheer,[98,103.8,207.7,220],50)*lfo(8,.3,1),
 'a_edge': .7*choir(crowd,[69.3,98,138.6,146.8,207.7,311.1,329.6],45)*lfo(5,.4,1)+lay([(t,verb(rate(whisp[i%8],.6),2,4000,.5),.5) for i,t in enumerate([1,3.7,6.2,9.4,12.3])])+lay([(t,heart,.8) for t in np.arange(.2,19,.8)])+lay([(7,rate(groan,.7),.7)])+.1*theremin*lfo(3,0,1),
}
def save(n, x, br):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(SR),'-i','-','-c:a','libmp3lame','-b:a',br,f'{A}/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); return os.path.getsize(f'{A}/{n}.mp3')
tot = 0
for n, x in BEDS.items():  # fold the last second under the first, so the loop has no seam; .2 s of overlap on each side for the player to loop inside
    x = x[:L]; X = int(1.5*SR); M = N*SR; f = np.linspace(0, 1, X); y = x[:M].copy(); y[:X] = x[:X]*np.sqrt(f)+x[M:M+X]*np.sqrt(1-f); y = filt(np.tile(y,2), 35)[M:]; y *= .11/np.sqrt((y**2).mean()); y = np.tanh(y*1.1)/1.1; p = int(.2*SR); y = np.concatenate([y[-p:], y, y[:p]]); tot += save(n, y, '56k')
S2 = lambda s: int(s*SR); env = lambda s, k: np.exp(-np.arange(S2(s))/SR*k); fit = lambda x, s: np.pad(x, (0, max(0, S2(s)-len(x))))[:S2(s)]
swp = lambda a, b, s, v=0, vr=0: np.sin(2*np.pi*np.cumsum(np.geomspace(a, b, S2(s))+v*np.sin(2*np.pi*vr*np.arange(S2(s))/SR))/SR)
rumble = filt(R.standard_normal(S2(6)), 30, 900)*env(6, .8)
roar = lambda r, s: norm(verb(np.tanh(3*norm(rate(cheer[S2(1):], r)[:S2(s)]))*np.hanning(S2(s))**.5, 1.6, 2500, .35))
FX = {
 'nuke': np.tanh(1.6*(fit(norm(boom),6)+fit(norm(rate(deep,.5)),6)+.9*fit(norm(rate(deep2,.33)),6)+1.1*norm(rumble)+np.pad(.5*fit(norm(rate(boom,.5)),5),(S2(1),0)))),
 'fuse': .7*swp(1900,700,.6)*np.linspace(.3,1,S2(.6))+.0,
 'warp': fit(np.tanh(2*(norm(filt(R.standard_normal(S2(3)),300,6000))*np.sin(np.linspace(0,np.pi,S2(3)))*.5+.5*swp(70,1500,3,30,9)*np.linspace(.2,1,S2(3)))),3)*np.minimum(1,np.linspace(4,0,S2(3))),
 'warpnear': norm(verb(rate(metal,.35),2.5,3000,.6)[::-1][-S2(2.4):]),
 'whale': whale[:S2(4)], 'growl': roar(.3,1.7), 'bell': bell[:S2(4)],
 'flutter': norm(np.concatenate([fit(norm(filt(rate(load('flip'),.8),200)),.09)*(.5+.5*(i%2)) for i in range(14)])),
 'alien': norm(verb(np.concatenate([swp(a,b,.11,70,31) for a,b in [(700,1300),(1500,800),(500,1700),(1200,1250),(1900,600),(800,1500),(1000,400)]]),.5,6000,.25)),
 'whisper': norm(verb(np.concatenate([whisp[1],whisp[4]]),2,7000,.4))[:S2(3.2)],
 'shriek': norm(verb(np.tanh(4*(swp(900,2300,.9,160,47)*.6+swp(1370,3100,.9,220,61)*.5+.6*norm(filt(rate(cheer[S2(1):],1.7),900)[:S2(.9)])))*np.hanning(S2(.9))**.35,2,5000,.4)),
 'gloop': norm(np.concatenate([fit(swp(a,b,.16)*np.hanning(S2(.16)),.13) for a,b in [(140,420),(110,300),(180,620),(90,260),(150,500)]])),
 'chitter': norm(chit(46,2.2)), 'laugh': norm(verb(np.concatenate([fit(norm(rate(go[S2(.05):S2(.32)],.52-.02*i)),.36)*(1-.07*i) for i in range(6)]),3,2500,.45)),
}
for n, x in FX.items():
    x = norm(x, .8); k = min(len(x), S2(.05)); x[-k:] *= np.linspace(1, 0, k); tot += save('s_'+n, x, '64k'); print(n, round(len(x)/SR, 2), end='  ')
print('\nadded', tot//1024, 'KB')
