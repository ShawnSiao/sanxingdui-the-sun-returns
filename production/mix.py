"""Layer the field effects and orchestral score with the original bronze cues."""
from pathlib import Path
import sys
import subprocess
import numpy as np
from scipy.io.wavfile import read, write
from scipy import signal

root = Path(sys.argv[1])
rate = 48000
def source(p):
    sr, data = read(p)
    assert sr == rate and data.shape[1] == 2
    return data.astype(np.float32) / 32768
def frame(t):
    return round(t*rate)
orchestra = source(next(root.glob('music-90s-*.wav')))
foley = source(next(root.glob('music-46s-*.wav')))
legacy = source(root.parent/'sanxingdui-reborn'/'score.wav')

def add(stem, source_start, dest_start, length, rms, attack=.32, tail=.6):
    a = frame(dest_start)
    n = min(frame(length), len(mix)-a, len(stem)-frame(source_start))
    clip = stem[frame(source_start):frame(source_start)+n]
    t = np.arange(n)/rate
    gain = np.minimum(1, np.minimum(t/attack, (n/rate-t)/tail))
    gain = np.sin(gain*np.pi*.5)**2
    mix[a:a+n] += clip*(rms/(np.mean(clip**2)**.5+1e-8))*gain[:,None]

def finish(name):
    # Retain the relative scale of quiet moments and the final crescendo.
    track = signal.sosfilt(signal.butter(2, 30, 'high', fs=rate, output='sos'),mix,axis=0)
    track = .937*np.tanh(track*1.36)
    write(root/(name+'.wav'),rate,(track*32767).round().astype('int16'))
    print(name, len(track)/rate, 'dBFS peak and RMS', 20*np.log10([np.abs(track).max(),np.mean(track**2)**.5]))
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(root/(name+'.wav')),'-c:a','libmp3lame','-b:a','256k',str(root/(name+'.mp3'))],check=True)

mix = np.zeros((128*rate,2),np.float32)
# On the long cut the river, craft and bronze sounds share the original
# time base. The musical cadence breaks at the mask and comes back at sunset.
add(legacy,0,0,128,.052,.012,1.68)
add(orchestra,0,0,24,.069,.014,4)
add(orchestra,23.9,39,28.1,.071,2.15,5)
add(orchestra,42,83,21.8,.049,4,.61)
add(orchestra,64.1,104.68,23.32,.101,.165,2.63)
add(foley,.1,8.27,10.76,.048,1.44,.91)
add(foley,11.5,31.83,5.74,.044,.38,.54)
for j in range(4):
    add(foley,19.51+.67*j,42.47+.244*j,7.62,.021,.77,1.72)
add(foley,33,105.36,12.99,.068,.19,1.66)
finish('score')

mix = np.zeros((90*rate,2),np.float32)
add(orchestra,0,0,90,.091,.008,1.14)
add(foley,.11,6.36,10.08,.037,1.75,.91)
add(foley,11.36,20.5,4.65,.038,.37,.7)
for j in range(3):
    add(foley,19.25+j*.38,24.27+j*.224,5.81,.018,.62,1.73)
add(legacy,56.62,30.87,3.27,.032,.21,.54)
add(legacy,89,45,6.21,.025,.98,1.34)
add(foley,33,64.92,12.99,.063,.19,2.26)
finish('competition')
