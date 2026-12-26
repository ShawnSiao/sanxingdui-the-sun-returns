"""Finish the offline film, 90 s exhibition reel and 8 s teaser at 24 fps."""
from pathlib import Path
import argparse
import subprocess
import re
import json

parser = argparse.ArgumentParser()
parser.add_argument("cut", choices=("film","reel","teaser"))
parser.add_argument("media", type=Path)
parser.add_argument("dest", type=Path)
args = parser.parse_args()
media, out = args.media.resolve(), args.dest.resolve()
out.mkdir(exist_ok=True, parents=True)
master = out / "Sanxingdui-The-Sun-Returns-4K.mp4"
hd = out / "Sanxingdui-The-Sun-Returns-1080p.mp4"
short = out / "Sanxingdui-The-Sun-Returns-90s.mp4"
scale = "scale=1920:1080:flags=lanczos,format=yuv420p,setsar=1"
video = ["-c:v","libx264","-preset","fast","-crf","15","-maxrate","18500k","-bufsize","37M"]
def encode(title, target, *args):
    subprocess.run(["ffmpeg","-v","error","-xerror","-y",*args,
                    "-metadata","title="+title,"-movflags","+faststart",target], check=True,cwd=media)
    print(target.name, target.stat().st_size, flush=True)

# The full cut comes from the browser with captions already painted into
# every narrated frame. The shorter edit uses a clean render and its own cues.
def reel_captions():
    cues=(media/'reel.srt').read_text('utf8').strip().split('\n\n')
    assert len(cues)==16
    style="""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Dialogue,Segoe UI Semibold,56,&H00F1FAFF,&H00FFFFFF,&H3806090B,&H7304080B,0,0,0,0,100,100,0,0,1,2.2,1.7,2,54,54,59,1
Style: Object,Georgia,54,&H00C2EBFF,&H00FFFFFF,&H15050302,&H59040301,0,0,0,0,100,100,0,0,1,2.5,1.8,7,0,0,0,1
Style: Role,Segoe UI Semibold,45,&H00F2FAFF,&H00FFFFFF,&H15050302,&H59040301,0,0,0,0,100,100,0,0,1,2.5,1.8,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    def stamp(code):
        h,m,s,ms=map(int,re.split(r'[:,]',code))
        return f'{h}:{m:02d}:{s:02d}.{ms//10:02d}'
    events=[]
    for n,block in enumerate(cues):
        _,span,*words=block.splitlines()
        start,end=span.split(' --> ')
        assert '\\n' not in ''.join(words)
        message=r'\N'.join(words)
        # Leave the casting and gesture controls clear of the text.
        sec=float(start[3:5])*60+float(start[6:].replace(',','.'))
        pos=r'{\an8\pos(960,64)}' if 35<=sec<39 else r'{\an2\pos(960,797)}' if 50<=sec<56.5 else ''
        events.append(f'Dialogue: 0,{stamp(start)},{stamp(end)},Dialogue,,0,0,0,,{pos}{message}')
    def at(t):
        ticks=round(t*100)
        return f'0:{ticks//6000:02d}:{ticks//100%60:02d}.{ticks%100:02d}'
    labels=json.loads((Path(__file__).resolve().parents[1] / 'bronzes.json').read_text('utf-8-sig'))
    for item in labels:
        if 'reel' not in item: continue
        a,b=item['reel']
        right=item['corner']=='tr'
        top=752 if item['id']=='zun' else 223 if 48<=a<56.5 else 95
        for layer_style,y,key in [('Object',top,'title'),('Role',top+56,'role')]:
            pos=rf"{'{'}\an{9 if right else 7}\pos({1810 if right else 110},{y})\fad(190,180){'}'}"
            if item['id']=='wheel':
                pos+=r'{\1c&H15273D&\3c&HDDF3FF&\shad0\bord1.3}'
            events.append(f"Dialogue: 1,{at(a)},{at(b)},{layer_style},,0,0,0,,{pos}{item[key]}")
    (media/'captions.ass').write_text(style+'\n'.join(events)+'\n','utf-8-sig')
if args.cut == "film":
    # Use the PCM mix directly, keeping the browser's native UHD stream.
    encode("Sanxingdui · The Sun Returns",master,"-i",media/"picture-4k.mp4","-i",media/"score.wav",
           "-map","0:v:0","-map","1:a:0","-metadata:s:a:0","language=eng","-c:v","copy","-c:a","aac","-b:a","320k")
    encode("Sanxingdui · The Sun Returns",hd,"-i",master,"-map","0:v:0","-map","0:a:0","-vf",scale,*video,"-c:a","copy")
elif args.cut == "teaser":
    # Half-open source frame ranges. Keep the matched cut intact: frames
    # 2003 and 2004 (83.5 s) become frames 99 and 100, with no dissolve.
    shots = [(38,63), (63,92), (1075,1103), (1986,2022), (2471,2508), (2885,2922)]
    assert sum(b-a for a,b in shots) == 8*24
    take = "+".join(f"between(n,{a},{b-1})" for a,b in shots)
    # One continuous drum phrase. Eye, street, fist, empty hands, sun
    # through the wheel and city lights land within half a frame of a beat.
    # At 48 kHz there are exactly 2,000 samples per video frame.
    start = round(46.16*48000) - 100*2000
    graph = [
        f"[0:v]select='{take}',settb=1/24,setpts=N,setsar=1[v]",
        "[1:a]asplit[bed][ring]",
        f"[bed]atrim=start_sample={start}:end_sample={start+8*48000},asetpts=PTS-STARTPTS[drums]",
        # Bring back the bronze resonance from the original gesture.
        # Its attack is 12,000 samples into this excerpt.
        "[ring]atrim=start=83.25:end=84.5,asetpts=PTS-STARTPTS,highpass=f=210,"
        "afade=in:d=0.2,afade=out:st=0.8:d=0.45,adelay=188000S:all=1[bronze]",
        "[drums][bronze]amix=inputs=2:duration=first:weights='1 0.65':normalize=0,"
        "afade=in:d=0.12,afade=out:st=7.52:d=0.48[a]"
    ]
    encode("Sanxingdui · The Sun Returns",out/"Sanxingdui-The-Sun-Returns-8s.mp4",
           "-threads","3","-i",media/"clean-hd.mp4","-i",media/"field.wav",
           "-filter_complex_threads","2","-filter_complex",";".join(graph),
           "-map","[v]","-map","[a]","-r","24",*video,"-threads","4","-c:a","aac","-b:a","256k")
else:
    reel_captions()
    clean=media/"clean-hd.mp4"
    # Keep river, jade and foundry entrances on the original cuts.
    shots = [(24,168),(240,432),(470,530),(618,678),(780,888),
             (888,1032),(1032,1176),(1353,1449),(1524,1584)]
    assert sum(end-start for start,end in shots) == 42*24
    take = "+".join(f"between(n,{a},{b-1})" for a,b in shots)
    inputs = ["-threads","4","-t","92","-i",clean]
    graph = [f"[0:v]select='{take}',{scale},settb=1/24,setpts=N[a]"]
    # The English UI is an actual stepped screen capture, including the
    # ivory hypothesis, its empty-handed alternative and a user-lit night.
    demos = [("air",144),("alloy",120),("grip",84),("fire",96)]
    for i,(name,count) in enumerate(demos,1):
        for n in range(count):
            assert (media / "demo" / f"{name}{n:03}.jpg").is_file()
        inputs += ["-framerate","24","-i",media/"demo"/(name+"%03d.jpg")]
        graph.append(f"[{i}:v]trim=end_frame={count},{scale},settb=1/24,setpts=N[{name}]")
    for i,(start,length,tag) in enumerate([(92.5,3,"tree"),(100,5.5,"sun"),(107,21,"end")],5):
        inputs += ["-threads","3","-ss",str(start),"-t",str(length),"-i",clean]
        graph.append(f"[{i}:v]{scale},settb=1/24,setpts=N[{tag}]")
    inputs += ["-i",media/"competition.wav"]
    graph.append("[a][air][alloy][grip][tree][sun][fire][end]concat=n=8:v=1:a=0,ass=captions.ass[v]")
    encode("Sanxingdui · The Sun Returns",short,*inputs,
           "-filter_complex_threads","5","-filter_complex",";".join(graph),
           "-map","[v]","-map","8:a:0","-metadata:s:a:0","language=eng","-r","24",*video,"-c:a","aac","-b:a","256k")
