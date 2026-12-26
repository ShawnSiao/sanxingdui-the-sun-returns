"""太阳归城 | 128s. Render a stereo, sample-free score with python, numpy, scipy and ffmpeg."""
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
from pathlib import Path
import sys,subprocess
out=Path(sys.argv[1])
R=48000
rng=np.random.default_rng(934)
mix=np.zeros((128*R,2))
pi=np.pi
def time(d): return np.arange(int(d*R))/R
def f(n): return 440*2**((n-69)/12)
def put(s,x,pan=0):
    i=round(R*s)
    if i>=len(mix): return
    l=min(len(mix)-i,len(x))
    mix[i:i+l]+=x[:l,None]*np.sqrt([1-pan,1+pan])
def noise(t,a,b):
    return signal.sosfilt(signal.butter(3,[a,b],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))*np.sqrt(R/(b-a))
def env(t,a,b):return (1-np.exp(-t/a))*np.exp(-t/b)
def note(s,n,v=.12,p=0,k=0):
    # bronze partials / silk string
    t=time(6 if k else 3.4)
    a=f(n)
    y=0
    for j,r in enumerate([1,1.006,2.71,3.91,5.38,7.66] if k else [1,2.001,3.003,4.009,5.02,6.04,7.07]):
        u=2*pi*a*r*(t-.00018*np.exp(-21*t)+.000025*np.sin(25*t)*np.minimum(1,t*2))
        y+=np.sin(u)*env(t,.006 if k else .002,(1.5 if k else .58)/(1+j*.42))*(.78**j)
    put(s,v*(y+noise(t,1500,6200)*.17*np.exp(-80*t)),p)
def drum(s,v=1,p=0):
    t=time(2.6)
    a=t*48+1.15*(1-np.exp(-50*t))+.33*(1-np.exp(-6*t))
    y=np.sin(2*pi*a)+.53*np.sin(2*pi*1.53*a)*np.exp(-3*t)+.31*np.sin(2*pi*2.55*a)*np.exp(-5*t)
    put(s,.45*v*(y*env(t,.001,.36)+noise(t,130,520)*.33*env(t,.001,.08)+noise(t,450,2400)*.18*np.exp(-60*t)),p)
def reed(s,n,d,v,p):
    t=time(d)
    phi=2*pi*f(n)*(t-.005*(1-np.exp(-22*t))+.00025*np.sin(29*t)*np.minimum(t,1))
    E=np.sin(pi*(t/d)**.75)**.7
    put(s,v*E*(np.sin(phi)+.2*np.sin(2*phi)+.07*np.sin(3*phi)+.045*noise(t,850,4500)),p)
def wash(s,d,a,b,v,p=0,fast=False):
    t=time(d); u=t/d
    put(s,v*noise(t,a,b)*(np.sin(pi*u)**1.7 if not fast else np.sin(pi*u**3)**2),p)
# One day in the Bronze Age. A brass overtone returns when the skyline lights up.
def pad(start,d,n,vol,chord):
    t=time(d);env=np.sin(pi*t/d)**1.32
    for i,off in enumerate(chord):
        a=f(n+off)
        for side in [-1,1]:
            w=2*pi*a*((1+side*.0019)*t+.00038*np.sin(4.7*t+side+i))
            y=np.sin(w)+.28*np.sin(2*w)+.17*np.sin(3*w)+.11*np.sin(w*4)+.08*np.sin(5*w)
            put(start,y*env*(vol/(1+.45*i))*(1+.12*np.sin(t*2+i)),side*.58)
for i in (-1,1):
    wash(0,128,49,212,.012,i*.96)
    wash(0,18,73,340,.024,i*.77)
    wash(7,14,370,1200,.027,i*.64)
    wash(9,10,2300,5400,.012,i*.7)
    wash(17,33,1100,4800,.006,i*.48)
    wash(36,51,96,480,.012,i*.9)
    wash(102,26,70,270,.036,i*.69)
for j,n in enumerate([38,33,34,36,38,38,31,33,34,33,38,38,36,34,38,33,34,36,38,33,34,36,34,31,33,38,34,36,41,38,38,38]):
    pad(j*4,8,n,.052 if j<8 else (.068 if j<18 else .085),[-12,0,7,12,19])
for i,n in enumerate([62,65,69,74,72,69,65,62]):
    note(1.5+i*1.08,n,.063,.41,1)
for s,n,d in [(2,57,4),(6,62,2),(8,65,2.4),(11,69,1.6),(13,72,.72),(13.7,74,2.8),(17,69,2.6),(21,65,2.1),(23,62,2),(26,57,2.2),(38,57,3),(41,62,2.2),(47,65,2.2),(49,69,1.6),(52,74,3),(55,72,1.5),(57,69,2.4),(60,65,2.1),(62,69,2.44),(65,72,1.68),(67,74,2.7),(69.8,77,2.8),(73,81,2),(77,69,1),(78,74,3),(81,77,2),(83,81,3.5),(87,84,1.2),(88,81,2.6),(91,77,1.07),(92,74,3.64),(96,69,2.22),(99,62,3.2)]:
    reed(s+24*(s>=59),n,d,.069,.23)
for s in [0,10,18,25,32,40,49,56,64,71,79,86,96,102,109,116,124]:
    drum(s,.81 if s<32 else 1.3)
    note(s,38 if s in (32,59,84) else 50,.13,-.14,1)
    wash(s,3,55,260,.048);wash(s,2.4,320,1700,.016)
    if s>1: wash(s-2.3,2.43,87,1080,.046 if s<70 else .083,fast=True)
# Whistling calls above the river, paddle strokes, stone rubbing and shells in a bronze mouth
for s in [4,6,12,12.33,16.4,22.3]:
    t=time(.446)
    put(s,.018*np.sin(2*pi*(1390*t+109*t*t+18*np.sin(11*t)))*np.sin(pi*t/.446)**3,rng.uniform(-.92,.86))
for i in range(8):
    wash(10.3+i*1.08,1.12,630,3900,.022,(-1)**i*.63)
for i in range(11):
    wash(32.1+i*.59,.55,1400,6100,.016,-.4)
    wash(32.05+i*.59,.5,228,1610,.032,.27)
# Every cowrie at the lip in world.js falls about 46 cm under gravity.
for i in range(13):
    s=56.934+.198*i+.054*np.sin(i*8.15)+np.sqrt((.457+.004*i/13)/4.9)
    t=time(.542)
    d=.6+.28*np.sin(2.4*i)
    ring=sum(np.sin(2*pi*h*t)*np.exp(-t*k) for h,k in [(1163,13),(1946,18),(3049,29),(4516,48)])
    click=noise(t,1600,7900)*np.exp(-t*118)*.137
    y=(1.-np.exp(-t*2300))*(click+ring*.021)*d
    put(s,y,.22*np.sin(i)); put(s+.114,.34*y,.23*np.sin(i))
# The line of people passes the listener on either side of the central aisle.
for side in (-1,1):
    for j in range(14):
        s=43.15+j*.4+rng.uniform(-.067,.067)
        t=time(.39)
        step=(.032*noise(t,63,182)*env(t,.009,.073)+
              .038*noise(t,480,2700)*env(t,.008,.042)+
              .011*noise(t,2300,6200)*env(t,.031,.104))
        put(s,step*(.35+.65*np.sin(j*pi/14)),side*.58)
    wash(42,7,261,731,.011,side*.85)
    # A rolling ignition at the foot of the steps, then embers receding.
    wash(108.49,5.94,92,546,.033,side*.73)
    wash(108.74,5.91,1030,4730,.012,side*.92)
    for j in range(71):
        s=109.+rng.random()*5.91
        t=time(.114)
        put(s,.056*noise(t,880,8000)*env(t,.0004,.008)*rng.uniform(.19,.93),side*.8)
# The grove of birds, then a held breath at the eyes of the mask.
for j in range(4):
    s=93.84+.29*j
    t=time(.33)
    y=np.sin(2*pi*((1540+79*j)*t+129*t*t+2.7*np.sin(19*t)))*np.sin(pi*t/.33)**3
    put(s,.013*y,.55-.28*j)
for s in [32,36,40,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116]:
    for d,v in [(0,.38),(.75,.21),(1,.35),(1.5,.25),(2,.71),(2.47,.17),(3.05,.28),(3.72,.21)]:
        drum(s+d,v*(1 if s<70 else 1.25),rng.uniform(-.58,.58))
for j in range(9):
    note(86.8+j*.89,[62,65,69,72,74,77,81,84,86][j],.08,(j%3-1)*.63,1)
for s in [10.5,19,26,32,52,62,69,76,84,94,101,109,116]:
    for j,n in enumerate([62,65,69,74,72,69,65,57]):
        note(s+[0,.39,.76,1.08,1.52,2.1,2.78,3.51][j],n,.064,rng.uniform(-.62,.62))
for s in [106,110,114,118,122]:
    pad(s-2,7,50 if s%8==2 else 46,.039,[0,7,12,19,24])
# Pull the music away from the mask and let the sun disk start the final phrase.
t=np.arange(6*R)/R
still=np.clip((t-1.27)/1.94,0,1)
mix[96*R:102*R]*=(1-.87*still*still*(3.-2*still))[:,None]
note(99.54,50,.038,-.12,1)
note(102.016,62,.147,.27,1)
for j in range(2):
    wash(100.65,1.39,89,1081,.049,j*1.5-.75,fast=True)
for ch in range(2):
    t=time(4);ir=noise(t,150,5630)*np.exp(-1.99*t)
    ir[:1728]=0;ir*=.44/np.linalg.norm(ir)
    mix[:,ch]+=signal.oaconvolve(mix[:,ch],ir)[:len(mix)]
mix=np.tanh(mix*1.08)*.89
mix[-R*4:]*=np.linspace(1,0,R*4)[:,None]
write(out/'score.wav',R,(mix*32767).astype('int16'))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(out/'score.wav'),'-c:a','libmp3lame','-b:a','192k',str(out/'score.mp3')],check=True)
