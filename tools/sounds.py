# Builds audio/ from the downloaded packs. Usage: python3 tools/sounds.py <download folder>
# Sources and licences are listed in models/credits.json and on the pause screen.
import subprocess,sys,os,glob,json
D=sys.argv[1];OUT=os.path.join(os.path.dirname(__file__),'..','audio');os.makedirs(OUT,exist_ok=True)
K=lambda n:glob.glob(f'{D}/kenney/**/{n}.ogg',recursive=True)[0]
O=lambda n:f'{D}/oga/{n}'
C=O('crowd/Gregor Quendel - Free Crowd Cheering Sounds - MP3/Gregor Quendel - Crowd Cheering Sounds - ')
V=lambda n:f'{D}/kenney/voiceover-pack/Male/{n}.ogg'
F=lambda n:f'{D}/kenney/voiceover-pack-fighter/Audio/{n}.ogg'
# name: (source, start, length, loudness LUFS)
S={
 'coin':(O('coins8/coin8.wav'),0,.3,-17),'coins':(K('handleCoins'),0,1.2,-18),'power':(O('wob/Rise02.aif'),0,.6,-16),'gift':(O('wob/Upper01.aif'),.2,1.4,-17),
 'boing':(O('boing.flac'),0,1.6,-15),'bing':(O('bing_01_0.mp3'),0,.3,-16),'flip':(O('swish/swishes/swish-3.wav'),0,.3,-17),'roll':(O('swish/swishes/swish-7.wav'),0,.3,-17),'whoosh':(O('air_move.wav'),.15,.9,-18),
 'wood1':(K('impactWood_heavy_000'),0,.6,-15),'wood2':(K('impactWood_heavy_002'),0,.6,-15),'plank':(K('impactPlank_medium_000'),0,.5,-15),'punch':(K('impactPunch_heavy_000'),0,.6,-14),'punch2':(K('impactPunch_heavy_002'),0,.6,-14),
 'metal':(K('impactMetal_heavy_000'),0,.8,-15),'plate':(K('impactPlate_heavy_000'),0,.8,-16),'boom':(K('explosionCrunch_000'),0,1.6,-13),'deep':(K('lowFrequency_explosion_000'),0,2.2,-13),'deep2':(K('lowFrequency_explosion_001'),0,2.2,-13),
 'thrust':(K('thrusterFire_000'),0,2.5,-19),'burst':(K('thrusterFire_002'),0,1.4,-16),'phase':(K('phaseJump1'),0,.8,-18),'ring':(K('phaserUp6'),0,.7,-18),'surge':(K('powerUp2'),0,.6,-18),'down':(K('lowDown'),0,.6,-18),'zap':(K('zapThreeToneUp'),0,.8,-18),
 'click':(K('click_001'),0,.2,-20),'select':(K('select_001'),0,.3,-20),'yes':(K('confirmation_001'),0,.6,-18),'no':(K('error_004'),0,.5,-19),'chips':(K('chips-stack-1'),0,.6,-18),'shift':(K('switch_002'),0,.3,-20),
 'jhit':(K('jingles_HIT00'),0,3,-16),'jwin':(K('jingles_SAX03'),0,4,-16),'jmis':(K('jingles_NES03'),0,2.5,-17),
 'cheer':(C+'04 - Strong cheering - II - Short.mp3',1.6,9,-17),'crowd':(C+'09 - Ambience and cheering.mp3',3,30,-22),
 'v_ready':(V('ready'),0,1.5,-15),'v_go':(V('go'),0,1.2,-14),'v_record':(V('new_highscore'),0,2,-15),'v_mission':(V('mission_completed'),0,2,-15),'v_level':(V('level_up'),0,1.6,-15),'v_power':(V('power_up'),0,1.6,-15),'v_congrats':(V('congratulations'),0,2,-15),'v_combo':(F('combo'),0,1.5,-15),'v_winner':(F('winner'),0,1.5,-15),
}
M={'music':(O('pure_raceway_bpm160.mp3'),-17),'climax':(O('pure_raceway_climax_bpm175.mp3'),-17),'space':(O('space/star.ogg'),-21)}
def run(a): subprocess.run(['ffmpeg','-v','error','-y']+a,check=True)
tot=0
for n,(f,ss,t,lu) in S.items():
    o=f'{OUT}/{n}.mp3';fade=max(.02,min(.25,t*.2));cut=['-ss',str(ss),'-t',str(t),'-i',f]
    # short clips: bring the peak to -1 dB, then set each one's level by hand (the last number, as a rough loudness)
    r=subprocess.run(['ffmpeg','-hide_banner']+cut+['-af','silenceremove=start_periods=1:start_threshold=-50dB,volumedetect','-f','null','-'],capture_output=True,text=True).stderr;pk=float(r.split('max_volume:')[1].split('dB')[0])
    g=min(-1-pk,-1-pk+(lu+14)) # never louder than -1 dB
    run(cut+['-af',f'silenceremove=start_periods=1:start_threshold=-50dB,volume={g-1.5:.1f}dB,alimiter=limit=0.8:level=false,afade=t=out:st={max(0,t-fade-.02)}:d={fade}','-ac','1','-ar','44100','-c:a','libmp3lame','-q:a','5',o]);tot+=os.path.getsize(o)
for i,f in enumerate(sorted(glob.glob(O('loop_*.wav')))): # the engine, pitched from idle to redline; WAV so the loops stay seamless
    o=f'{OUT}/engine{i}.wav';run(['-i',f,'-af','volume=-3dB','-ac','1','-ar','22050','-c:a','pcm_s16le',o]);tot+=os.path.getsize(o)
for n,(f,lu) in M.items():
    o=f'{OUT}/{n}.mp3';run(['-i',f,'-af',f'loudnorm=I={lu}:TP=-1.5,aresample=44100','-ac','2','-ar','44100','-c:a','libmp3lame','-b:a','96k',o]);tot+=os.path.getsize(o)
print('audio total',tot//1024,'KB in',len(os.listdir(OUT)),'files')
