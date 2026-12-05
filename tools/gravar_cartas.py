# Grava as cartas na voz Aurora (mesmo padrão do /workspace/aguia-voz/gravar_aurora.py: XTTS v2, ref2.wav,
# TEMP .35 TOP_P .7 REP 5, melhor take por STT + semelhança, mesma limpeza e loudnorm -18, MP3 64k),
# mas em PT, EN ou ES e FRASE A FRASE, para gerar também os tempos de cada frase (destaque do texto no app).
# Uso: /workspace/podcast/venv-voz/bin/python tools/gravar_cartas.py audio-roteiros/job-pt-avc.json [...]
# Retomável: cada frase aprovada fica em cache/ (hash do texto); MP3 e .json só saem no fim de cada carta.
import os,re,sys,time,json,difflib,unicodedata,subprocess,hashlib
os.environ["COQUI_TOS_AGREED"]="1"
import torch,numpy as np,soundfile as sf,librosa
torch.set_num_threads(int(os.environ.get('THREADS','8')))
from num2words import num2words
from TTS.api import TTS
from faster_whisper import WhisperModel
from resemblyzer import VoiceEncoder, preprocess_wav
A='/workspace/aguia-voz/'; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE=R+'/audio/cache/';os.makedirs(CACHE,exist_ok=True)
REFS=[A+"ref2.wav"]; TEMP=0.35; TOP_P=0.7; REP=5.0
TAKES=int(os.environ.get('TAKES','3')); EARLY=int(os.environ.get('EARLY','1')); STT_MIN=float(os.environ.get('STT','0.90'))
NOISEPEN=0.002; TAIL=0.22; MAXC=90; GAP_FRASE=0.34; GAP_ORACAO=0.16; F0_MED=183.0; F0_STD=30.0
N2W={'pt':'pt_BR','en':'en','es':'es'}
tts=TTS("tts_models/multilingual/multi-dataset/xtts_v2").to("cpu");m=tts.synthesizer.tts_model
asr=WhisperModel("small",device="cpu",compute_type="float32",cpu_threads=4)
enc=VoiceEncoder("cpu");REF=enc.embed_utterance(preprocess_wav(A+"aguia-original-completa.wav"))
lat,emb=m.get_conditioning_latents(audio_path=REFS,gpt_cond_len=30,max_ref_length=30)
def nums(t,l): return re.sub(r'\d+',lambda x:num2words(int(x.group()),lang=N2W[l]),re.sub(r'(\d)\.(\d{3})\b',r'\1\2',t))
def norm(t,l):
  t=unicodedata.normalize('NFKD',nums(t,l).lower().replace('-',' '));t=''.join(c for c in t if not unicodedata.combining(c))
  return re.sub(r'[^a-z ]',' ',t).split()
def partes(f):
  ps=[f]
  while any(len(p)>MAXC for p in ps):
    novo=[]
    for p in ps:
      if len(p)<=MAXC: novo.append(p);continue
      c=[mm.end() for mm in re.finditer(r'[:;,]\s',p) if 25<mm.end()<len(p)-20]
      if not c: novo.append(p);continue
      k=min(c,key=lambda x:abs(x-len(p)/2));novo+=[p[:k].strip(),p[k:].strip()]
    if novo==ps: break
    ps=novo
  return ps
def f0(w):
  y=librosa.resample(w,orig_sr=24000,target_sr=16000);f,_,_=librosa.pyin(y,fmin=70,fmax=400,sr=16000,frame_length=1024);f=f[~np.isnan(f)]
  return (np.median(f),np.std(f)) if len(f) else (0,99)
def chiado(w):
  fr=librosa.feature.rms(y=w,frame_length=480,hop_length=240)[0];db=20*np.log10(fr+1e-9)
  S=np.abs(librosa.stft(w,n_fft=1024,hop_length=240))**2;fq=librosa.fft_frequencies(sr=24000,n_fft=1024);n=min(S.shape[1],len(db))
  q=db[:n]<np.percentile(db[:n],15)
  return float(10*np.log10(S[fq>6000][:,:n][:,q].mean()+1e-12)) if q.any() else -99.0
def score(w):
  tmp=f'/tmp/cl_{os.getpid()}_s.wav';sf.write(tmp,w,24000);sim=float(REF@enc.embed_utterance(preprocess_wav(tmp)))
  md,sd=f0(w);return sim-0.002*abs(md-F0_MED)-0.002*abs(sd-F0_STD)-NOISEPEN*max(0.0,chiado(w)+60),sim
def trecho(p,l,esperado=None):
  hc=hashlib.sha1(f"{l}|{p}|{TEMP}|{TOP_P}|{REP}|{TAIL}".encode()).hexdigest()[:16];cw=CACHE+hc+'.wav'
  if os.path.exists(cw) and os.path.exists(cw+'.log'): return sf.read(cw,dtype='float32')[0]
  px=nums(p,l).rstrip(' .;:,');alvo=esperado or p;cands=[]
  for k in range(TAKES):
    w=np.array(m.inference(px,l,lat,emb,temperature=TEMP,repetition_penalty=REP,top_p=TOP_P,enable_text_splitting=False)["wav"],dtype=np.float32)
    segs,_=asr.transcribe(librosa.resample(w,orig_sr=24000,target_sr=16000).astype(np.float32),language=l,word_timestamps=True,condition_on_previous_text=False);segs=list(segs)
    ws=[x for sg in segs for x in (sg.words or [])]
    ouvido=norm(' '.join(s.text for s in segs),l); stt=max(difflib.SequenceMatcher(None,norm(alvo,l),ouvido,autojunk=False).ratio(), difflib.SequenceMatcher(None,norm(p,l),ouvido,autojunk=False).ratio())
    if ws and stt>=STT_MIN: w=w[:min(len(w),int((ws[-1].end+TAIL)*24000))]
    sc,sim=score(w);cands.append((stt>=STT_MIN,sc,stt,sim,w))
    if sum(c[0] for c in cands)>=EARLY: break
  ok=[c for c in cands if c[0]] or sorted(cands,key=lambda c:-c[2])[:1];b=max(ok,key=lambda c:c[1])
  msg=f"stt={b[2]:.2f} sim={b[3]:.3f} ok={sum(c[0] for c in cands)}/{len(cands)} | {p}";print(msg,flush=True)
  sf.write(cw,b[4],24000);open(cw+'.log','w').write(msg);return b[4]
def gravar(job):
  j=json.load(open(job));l=j['lang'];saida=j['saida'];os.makedirs(os.path.dirname(saida),exist_ok=True)
  pecas=[];tempos=[];t=0.0;t0=time.time()
  for fr in j['frases']:
    ini=t;tts=fr.get('tts') or fr['t'];ps=partes(tts);esp=fr['t'] if fr.get('tts') and len(ps)==1 else None
    for i,p in enumerate(ps):
      w=trecho(p,l,esperado=esp);gap=GAP_FRASE if i==len(ps)-1 else GAP_ORACAO
      pecas+=[w,np.zeros(int(24000*gap),dtype=np.float32)];t+=len(w)/24000
      if i<len(ps)-1: t+=gap
    tempos.append({"id":fr['id'],"ini":round(ini,2),"fim":round(t,2)});t+=GAP_FRASE
  w=np.concatenate(pecas);P=f'/tmp/cl_{os.getpid()}_'
  sf.write(P+'full.wav',w,24000)
  subprocess.run(['ffmpeg','-v','error','-y','-i',P+'full.wav','-af','highpass=f=60,adeclick=w=20:o=75,afftdn=nr=10:nf=-55,deesser=i=0.4:m=0.5:f=0.5:s=o','-ac','1','-ar','24000',P+'l.wav'],check=True)
  y,sr=sf.read(P+'l.wav');fr_=int(sr*0.01);e=np.array([np.sqrt(np.mean(y[k:k+fr_]**2)) for k in range(0,len(y)-fr_,fr_)])
  v=np.where(20*np.log10(e+1e-9)>-42)[0];a=max(0,v[0]*fr_-int(0.06*sr));bb=min(len(y),(v[-1]+1)*fr_+int(0.09*sr))
  y=y[a:bb].copy();fi,fo=int(0.012*sr),int(0.03*sr);y[:fi]*=np.linspace(0,1,fi);y[-fo:]*=np.linspace(1,0,fo);sf.write(P+'t.wav',y,sr)
  subprocess.run(['ffmpeg','-v','error','-y','-i',P+'t.wav','-af','loudnorm=I=-18:TP=-1.5','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','64k',saida+'.tmp.mp3'],check=True);os.replace(saida+'.tmp.mp3',saida)
  off=a/sr;dur=len(y)/sr
  for x in tempos: x['ini']=round(max(0,x['ini']-off),2);x['fim']=round(min(dur,x['fim']-off),2)
  json.dump({"duracao":round(dur,2),"frases":tempos},open(saida[:-4]+'.json','w'),ensure_ascii=False)
  print(f"PRONTO {saida} {dur:.0f}s em {time.time()-t0:.0f}s",flush=True)
for job in sys.argv[1:]: gravar(job)
