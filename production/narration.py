"""Edit English dialogue and Foley against the original stereo music stems."""
from pathlib import Path
import sys, subprocess
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt
from scipy.ndimage import uniform_filter1d

root=Path(sys.argv[1])
beds=Path(sys.argv[2]) if len(sys.argv)>2 else root.parent/'sanxingdui-v4'
rate=48000
def pcm(p):
    hz,data=read(p)
    assert hz==rate and data.dtype==np.int16 and data.shape[1]==2
    return data.astype(np.float32)/32768
def wav(name,a):
    write(root/(name+'.wav'),rate,(np.clip(a,-.998,.998)*32767).round().astype(np.int16))
def mp3(name,quality):
    subprocess.run(['ffmpeg','-v','error','-y','-i',root/(name+'.wav'),'-b:a',quality,root/(name+'.mp3')],check=True)
def samples(s):return round(s*rate)
def stamp(t):
    n=round(t*1000)
    return '00:%02d:%02d,%03d'%(n//60000,n//1000%60,n%1000)
def noise(rng,t,lo,hi):
    a=sosfilt(butter(2,[lo,hi],btype='band',fs=rate,output='sos'),rng.normal(size=len(t)))
    return a/np.std(a)
def foley(a,short):
    rng=np.random.default_rng(389)
    def lay(pos,x,pan):
        k=samples(pos)
        a[k:k+len(x)]+=x[:,None]*np.sqrt([1-pan,1+pan])
    def secs(s):return np.arange(samples(s))/rate
    for j in range(9):
        for h in range(4):
            t=secs(.24)
            env=np.sin(np.pi*t/.24)**2
            flap=noise(rng,t,140,820)+.29*noise(rng,t,1200,4700)
            lay(15.16+j*.112+.367*h+rng.uniform(-.03,.03)-(4 if short else 0),.011*env*flap*(1-.14*h),.46-.08*j-.18*h)
    base=23.5 if short else 37
    t=secs(6.05)
    gate=np.minimum(1,np.minimum(t/.38,(6.05-t)/.32))
    currents=noise(rng,t,65,350)*(.017+.026*np.exp(-((t-3.6)**2)/1.45))
    foam=noise(rng,t,820,4600)*(.002+.011*np.exp(-((t-4.2)**2)/1.3))
    lay(base,(currents+foam)*gate,.23)
    for k in range(81):
        t=secs(.098)
        lay(base+rng.uniform(.1,5.8),rng.uniform(.012,.061)*noise(rng,t,900,5200)*np.exp(-t*rng.uniform(90,350)),rng.uniform(-.41,.52))
    for k in range(5):
        t=secs(.46)
        thud=(np.sin(2*np.pi*136*t)*np.exp(-t*21)+.5*np.sin(2*np.pi*362*t)*np.exp(-t*44)+noise(rng,t,380,3100)*np.exp(-t*97))
        lay(base+.71235+k*1.172236,thud*min(.13,.19-.035*k),-.34)
    for i,dt in enumerate([.02,.79,1.24,2.4,3.16,4.74,5.46]):
        t=secs(1.94)
        drum=(np.sin(2*np.pi*(59*t-.46*np.exp(-38*t)))+.46*np.sin(2*np.pi*107*t)*np.exp(-t*3))*np.exp(-t*3.6)
        lay(base+6+dt,(drum+.7*noise(rng,t,170,1880)*np.exp(-t*60))*(.15 if i in [0,3,5] else .081),.23*(-1)**i)

    # Echo the same river wingbeats high in the metal tree. Give the last
    # wing a short, inharmonic bronze decay instead of a second bird call.
    def bronze(pos, hz, gain, pan):
        t=secs(1.61)
        y=sum(g*np.sin(2*np.pi*hz*r*t)*np.exp(-t*d)
              for r,g,d in [(1,1,3.8),(1.012,.31,4.3),(2.71,.25,5.9),
                            (4.328,.17,9.5),(5.74,.081,15.1)])
        lay(pos,gain*y*(1-np.exp(-t*136))*np.minimum(1,(1.61-t)*19),pan)
    bronze(1.625 if short else 2.625,182,.036,-.32)
    bronze(53.84 if short else 83.5,259,.039,.16)
    wings=np.random.default_rng(389)
    at=57.42 if short else 93.425
    for i in range(3):
        t=secs(.24)
        flap=noise(wings,t,140,820)+.29*noise(wings,t,1200,4700)
        lay(at+.367*i+wings.uniform(-.03,.03),(.047-.007*i)*flap*np.sin(np.pi*t/.24)**2,.46-.4*i)
    bronze(at+.84,728,.029,-.24)
    # Stagger footfalls at the actual near-side landings.
    for when,speed in [(45.21,.96),(46.26,1.1),(46.68,.88)]:
        t=secs(.36)
        impact=np.sin(2*np.pi*87*speed*t)*np.exp(-31*t)
        grit=noise(rng,t,410,3900)*np.exp(-18*t)
        lay(when-(43-29.5 if short else 0),(.092*impact+.051*grit)*(1-np.exp(-350*t)),-.36)

arrival=pcm(root.parent/'sanxingdui-v5'/'arrival.wav')
temple=pcm(root/'music-36s-4fc6adb2879b.wav')
# Source in/out, start in film, start in demonstration, transcript.
cues=[
(.11,5.25,.82,.24,'I used to think of Sanxingdui\nas a face behind glass.'),
(5.54,11.32,6.23,5.59,'Then I tried to imagine the city\nthat looked back at it.'),
(11.88,17.38,19.14,16.02,'Three thousand years ago, here in\nwhat is now Sichuan, China.'),
(17.76,23.12,12.98,11.37,'Along the river, I counted nine white birds.'),
(23.39,30.3,32.56, None,'I followed the sound of stone on stone,\nand felt the heat of the bronze.'),
(.0,5.06,43.42,29.62,'Then I heard the drums,\nand everyone stepped aside.'),
(5.085,10.41,56.07,35.44,'I could hear the shells falling,\none by one, into the bowl.'),
(10.46,16.16,79.81,50.76,'I kept wondering\nwhat those huge hands had once held.'),
(16.27,20.88,87.12,None,'And there, high up in the branches,\nI saw them again.'),
(20.98,25.93,92.01,56.63,'The nine birds from the river,\ncast in bronze.'),
(26.10,30.16,99.47,69.48,'I watched the sun slip behind the hills.'),
(30.27,35.7,111.58,75.01,'And one fire at a time,\nthe city gave the light back.')]
# Give the voice space over the forge in the shorter edit.
def mix(short):
    name='competition' if short else 'score'
    bed=pcm(beds/(name+'.wav'))
    foley(bed,short)
    if not short:
        wav('field',.974*np.tanh(bed))
        mp3('field','144k')
    spoken=np.zeros(len(bed),np.float32)
    bg=np.ones(len(bed),np.float32)
    subs=[]
    for i,(si,so,f,r,text) in enumerate(cues):
        pos=r if short else f
        if short and i==3:so=22.71
        if short and i==2:si,so,pos=12.04,17.05,16.35
        if short and i==4:pos=21.49
        if pos is None:continue
        source=arrival if i<5 else temple
        mono=source[samples(si):samples(so)].mean(axis=1)
        mono=sosfilt(butter(2,66,btype='highpass',fs=rate,output='sos'),mono)
        # Preserve the slope of a breath and the relative stresses within a
        # phrase. Very slow gain riding keeps the second take in perspective.
        env=np.sqrt(np.maximum(uniform_filter1d(mono**2,samples(1.45)),0))
        ref=np.percentile(env,66)
        mono*=np.clip((ref/(env+.00002))**.19,.84,1.16)
        mono*=.102/(np.sqrt(np.mean(mono**2))+.00001)
        # The linear path covers normal speech. Limit only exceptional peaks.
        cap=np.maximum(0,abs(mono)-.48)
        mono=np.sign(mono)*(np.minimum(abs(mono),.48)+.29*np.tanh(cap/.29))
        fade=np.linspace(0,1,samples(.027))**2
        mono[:len(fade)]*=fade
        mono[-len(fade):]*=fade[::-1]
        k=samples(pos)
        spoken[k:k+len(mono)]+=mono
        lo=max(0,k-samples(1.32))
        hi=k+len(mono)+samples(1.81)
        t=(np.arange(lo,hi)-k)/rate
        b=np.interp(t,[-1.32,0,so-si-.13,so-si+1.81],[1,.414,.414,1])
        bg[lo:hi]=np.minimum(bg[lo:hi],b)
        # Put a single thought on screen at the natural breath. Shorter
        # lines keep tool contacts, the tusk and the falling shells visible.
        end=pos+so-si-.08
        cut={4:3.29,6:2.36,7:2.02,9:2.52,11:2.54}.get(i)
        if cut:
            first,second=text.split('\n')
            subs.extend([(pos,pos+cut-.04,first),(pos+cut,end,second)])
        else:subs.append((pos,end,text))
    # The score continues through changes of shot. Keep speech dry and centred.
    bg=uniform_filter1d(bg,samples(.39))
    for channel in range(2):
        bed[:,channel]*=bg*.84
        bed[:,channel]+=spoken
    # No echo taps or nonlinear gain on quiet syllables.
    peak=np.maximum(0,abs(bed)-.68)
    wav(name,np.sign(bed)*(np.minimum(abs(bed),.68)+.245*np.tanh(peak/.245)))
    if not short:mp3(name,'256k')
    with (root/('reel.srt' if short else 'film.srt')).open('w',encoding='utf8') as f:
        last=0
        for i,(start,end,text) in enumerate(sorted(subs),1):
            assert start>=last
            f.write(f'{i}\n{stamp(start)} --> {stamp(end)}\n{text}\n\n')
            last=end
    print(name,len(subs),'cues',len(bed)/rate,'s',flush=True)
if '--reel' not in sys.argv:mix(False)
mix(True)
