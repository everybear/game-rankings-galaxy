import re,os,csv,collections,unicodedata,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from platforms import ORDER
R='/tmp/lr/libretro-database-master/metadat'
N='no-intro'; D='redump'
P={
 (N,'Nintendo - Nintendo Entertainment System'):'NES',(N,'Nintendo - Family Computer Disk System'):'Famicom Disk System',
 (N,'Nintendo - Super Nintendo Entertainment System'):'Super Nintendo',(N,'Nintendo - Satellaview'):'Satellaview',(N,'Nintendo - Sufami Turbo'):'Sufami Turbo',
 (N,'Nintendo - Nintendo 64'):'Nintendo 64',(N,'Nintendo - Nintendo 64DD'):'Nintendo 64DD',(D,'Nintendo - GameCube'):'GameCube',(D,'Nintendo - Wii'):'Wii',(N,'Nintendo - Wii (Digital)'):'Wii',
 (N,'Nintendo - Game Boy'):'Game Boy',(N,'Nintendo - Game Boy Color'):'Game Boy Color',(N,'Nintendo - Game Boy Advance'):'Game Boy Advance',(N,'Nintendo - Virtual Boy'):'Virtual Boy',(N,'Nintendo - Pokemon Mini'):'Pokémon Mini',
 (N,'Nintendo - Nintendo DS'):'Nintendo DS',(N,'Nintendo - Nintendo DSi'):'Nintendo DSi',(N,'Nintendo - Nintendo 3DS'):'Nintendo 3DS',(N,'Nintendo - Nintendo 3DS (Digital)'):'Nintendo 3DS',(N,'Nintendo - New Nintendo 3DS'):'Nintendo 3DS',(N,'Nintendo - New Nintendo 3DS (Digital)'):'Nintendo 3DS',
 (D,'Sony - PlayStation'):'PlayStation (PS1)',(D,'Sony - PlayStation 2'):'PlayStation 2',(D,'Sony - PlayStation 3'):'PlayStation 3',(D,'Sony - PlayStation Portable'):'PSP',(N,'Sony - PlayStation Portable'):'PSP',(N,'Sony - PlayStation Portable (PSN)'):'PSP',(N,'Sony - PlayStation Vita'):'PlayStation Vita',
 (D,'Microsoft - Xbox'):'Xbox (original)',(D,'Microsoft - Xbox 360'):'Xbox 360',
 (N,'Sega - SG-1000'):'SG-1000',(N,'Sega - Master System - Mark III'):'Master System',(N,'Sega - Mega Drive - Genesis'):'Sega Genesis',(D,'Sega - Mega-CD - Sega CD'):'Sega CD',(N,'Sega - 32X'):'Sega 32X',(D,'Sega - Saturn'):'Sega Saturn',(D,'Sega - Dreamcast'):'Dreamcast',(N,'Sega - Game Gear'):'Game Gear',(N,'Sega - PICO'):'Sega Pico',
 (N,'Atari - 2600'):'Atari 2600',(N,'Atari - 5200'):'Atari 5200',(N,'Atari - 7800'):'Atari 7800',(N,'Atari - Jaguar'):'Atari Jaguar',(D,'Atari - Jaguar CD'):'Atari Jaguar CD',(N,'Atari - Lynx'):'Atari Lynx',
 (N,'NEC - PC Engine - TurboGrafx 16'):'TurboGrafx-16',(N,'NEC - PC Engine SuperGrafx'):'SuperGrafx',(D,'NEC - PC Engine CD - TurboGrafx-CD'):'TurboGrafx-CD',(D,'NEC - PC-FX'):'PC-FX',
 (N,'SNK - Neo Geo Pocket'):'Neo Geo Pocket',(N,'SNK - Neo Geo Pocket Color'):'Neo Geo Pocket Color',(D,'SNK - Neo Geo CD'):'Neo Geo CD',(D,'The 3DO Company - 3DO'):'3DO',(D,'Philips - CD-i'):'Philips CD-i',
 (N,'Bandai - WonderSwan'):'WonderSwan',(N,'Bandai - WonderSwan Color'):'WonderSwan Color',(N,'Coleco - ColecoVision'):'ColecoVision',(N,'Mattel - Intellivision'):'Intellivision',(N,'Magnavox - Odyssey2'):'Odyssey 2',(N,'GCE - Vectrex'):'Vectrex',(N,'Fairchild - Channel F'):'Channel F',(N,'Emerson - Arcadia 2001'):'Arcadia 2001',(N,'Entex - Adventure Vision'):'Adventure Vision',(N,'Epoch - Super Cassette Vision'):'Super Cassette Vision',(N,'Casio - PV-1000'):'Casio PV-1000',(N,'Casio - Loopy'):'Casio Loopy',(N,'RCA - Studio II'):'RCA Studio II',(N,'Tiger - Game.com'):'Game.com',(N,'Watara - Supervision'):'Watara Supervision',(N,'VTech - V.Smile'):'V.Smile',(N,'LeapFrog - Leapster Learning Game System'):'Leapster',(D,'Commodore - CD32'):'Amiga CD32',
}
assert all(p in ORDER for p in P.values())
META_ALIAS={'Magnavox - Odyssey2':['Magnavox - Odyssey2','Magnavox - Odyssey 2']}
GENRE={'action':'Action','platform':'Platformer','sports':'Sports','role-playing (rpg)':'RPG','role-playing':'RPG','rpg':'RPG','adventure':'Adventure','racing':'Racing','racing / driving':'Racing','driving':'Racing','strategy':'Strategy','puzzle':'Puzzle','shooter':'Shooter',"shoot'em up":"Shoot 'Em Up",'fighting':'Fighting','board':'Board Game','simulation':'Simulation',"beat'em up":"Beat 'Em Up","beat 'em up":"Beat 'Em Up",'compilation':'Compilation','educational':'Educational','gambling':'Casino','pinball':'Pinball','card':'Card Game','hunting and fishing':'Hunting & Fishing','quiz':'Trivia','sports with animals':'Sports','casual game':'Casual','music / dancing':'Music','music':'Music','lightgun shooter':'Light Gun Shooter','thinking':'Puzzle','action role-playing':'Action RPG','mahjong':'Board Game','shogi':'Board Game','chess':'Board Game','go':'Board Game','survival horror':'Survival Horror','wrestling':'Sports','basketball':'Sports','football':'Sports','tennis':'Sports','boxing':'Sports','dancing':'Music','rhythm':'Music','sing':'Music','gun':'Light Gun Shooter','interactive movie':'Interactive Movie','visual novel':'Visual Novel','sound novel':'Visual Novel','dating':'Dating Sim','flight simulator':'Simulation','party':'Party','mini games':'Party','breakout':'Arcade','arcade':'Arcade','hack and slash':'Hack and Slash','building':'Building','constructing':'Building','tetris':'Puzzle','mahjong & puzzle':'Puzzle'}
NONGAME={'data','pictures','picture','videos','browser','email','pda','utility','tarot','demo','adult'}
KIND={'RPG':'role-playing game','Platformer':'platform game','Sports':'sports game','Compilation':'game compilation','Shooter':'shooter',"Shoot 'Em Up":"shoot 'em up","Beat 'Em Up":"beat 'em up",'Casino':'casino game','Trivia':'trivia game','Music':'music game','Casual':'casual game','Light Gun Shooter':'light gun shooter','Action RPG':'action role-playing game','Hunting & Fishing':'hunting and fishing game','Educational':'educational game','Pinball':'pinball game','Card Game':'card game','Board Game':'board game','Visual Novel':'visual novel','Interactive Movie':'interactive movie','Dating Sim':'dating sim','Party':'party game','Arcade':'arcade game','Survival Horror':'survival horror game','Hack and Slash':'hack and slash game','Building':'building game'}
BAD_TAG=re.compile(r'\b(demo|sample|beta|proto|prototype|kiosk|pirate|aftermarket|homebrew|hack|program|debug|promo|trial|taikenban|not for resale|video|audio|update|addon|dlc|theme|avatar|manual|unknown|bios|enhancement chip|preview|bonus|xbla|xblig|ps2 classics|ps one classics|pc engine|neogeo|minis|psn|app|application|test|competition cart|tech demo|coverdisc|magazine)\b',re.I)
BAD_TITLE=re.compile(r"\b(demo|demos|taikenban|trial version|trial edition|jampack|sampler|magazine|preview disc|bonus disc|\[bios\]|bios|firmware|system update|kiosk|not for resale|hibaihin|test cartridge|controller test|companion app|dlc|soundtrack|sample|promo|promotional|video|trailer|interactive cd|press kit|action replay|gameshark|game genie|codebreaker|cheat|xploder|datel|max drive|pro action|save data|memory card|browser|web browser|linux|net yaroze|utility|beta|prototype|karaoke|video cd|photo cd|encyclopedia|catalog|catalogue)\b",re.I)
def parse(path):
    txt=open(path,encoding='utf-8',errors='replace').read()
    for m in re.finditer(r'^game \((.*?)^\)',txt,re.S|re.M):
        b=m.group(1); d={}
        for k in ('name','comment','region','releaseyear','genre','developer','publisher','serial'):
            x=re.search(r'^\s*'+k+r' "(.*)"\s*$',b,re.M)
            if x: d[k]=x.group(1)
        x=re.search(r'rom \( (?:name "(.*?)" )?(?:size \d+ )?(?:crc ([0-9A-Fa-f]{8}))?',b)
        if x: d['rom']=x.group(1); d['crc']=(x.group(2) or '').upper()
        yield d
def clean(name):
    t=re.sub(r'\s*[\(\[].*$','',name).strip()
    t=re.sub(r'^(.*?), (The|A|An|Le|La|Les|Die|Der|Das)(?= - |$)',r'\2 \1',t)
    t=t.replace(' - ',': ',1)
    return re.sub(r'\s+',' ',t).strip()
def key(t):
    s=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','',s)
meta=collections.defaultdict(lambda:{'crc':{},'name':{}})
for folder in ('releaseyear','genre','developer','publisher'):
    for f in os.listdir(f'{R}/{folder}'):
        for g in parse(f'{R}/{folder}/{f}'):
            v=g.get(folder)
            if not v: continue
            if g.get('crc'): meta[f[:-4]]['crc'].setdefault(g['crc'],{})[folder]=v
            n=g.get('comment') or g.get('name')
            if n: meta[f[:-4]]['name'].setdefault(n.lower(),{})[folder]=v
for f in ('Sony - PlayStation','Sony - PlayStation 2','Sony - PlayStation Portable'):
    for g in parse(f'{R}/{f}.dat'):
        for field in ('releaseyear','genre','developer','publisher'):
            v=g.get(field)
            if not v: continue
            if g.get('serial'): meta[f]['crc'].setdefault('S:'+g['serial'],{})[field]=v
            if g.get('name'): meta[f]['name'].setdefault(g['name'].lower(),{})[field]=v
def parts(v): return [x.strip().lower() for x in re.split(r'\s+/\s+(?!Dancing)',v)]
games={}; dropped=set(); stats=collections.Counter()
for (src,sysn),plat in P.items():
    names=META_ALIAS.get(sysn) or [re.sub(r' \((Digital|PSN)\)$','',sysn).replace('New Nintendo 3DS','Nintendo 3DS')]
    for g in parse(f'{R}/{src}/{sysn}.dat'):
        n=g.get('name')
        if not n: continue
        full=g.get('rom') or ''
        tags=re.findall(r'\(([^)]*)\)',n)+(re.findall(r'\(([^)]*)\)',full) if not re.search(r'\.pkg$|^[0-9A-F]{20,}',full) else [])+re.findall(r'\[([^\]]*)\]',n)
        reg=g.get('region') or (tags[0] if tags else '')
        if not re.search(r'\b(USA|Japan|World)\b',reg): stats['region']+=1; continue
        if any(BAD_TAG.search(t) for t in tags[1:]) or BAD_TITLE.search(n): stats['bad']+=1; continue
        t=clean(n); k=key(t)
        if not k or len(t)>120: continue
        m={}
        for mn in names:
            mm=meta.get(mn)
            if not mm: continue
            for hit in (mm['crc'].get(g.get('crc') or '-'), mm['crc'].get('S:'+g.get('serial','-')), mm['name'].get(n.lower())):
                if hit:
                    for k2,v2 in hit.items(): m.setdefault(k2,v2)
        if m.get('genre') and any(x in NONGAME for x in parts(m['genre'])): dropped.add(k); continue
        e=games.setdefault(k,{'title':t,'plats':{},'gen':[],'us_title':None})
        if re.search(r'\b(USA|World)\b',reg) and not e['us_title']: e['us_title']=t
        yr=int(m['releaseyear']) if re.fullmatch(r'(19[7-9]\d|20[0-2]\d)',m.get('releaseyear','')) else None
        p=e['plats'].setdefault(plat,{'year':None,'dev':None,'pub':None})
        if yr and (p['year'] is None or yr<p['year']): p['year']=yr
        if m.get('developer') and not p['dev']: p['dev']=m['developer']
        if m.get('publisher') and not p['pub']: p['pub']=m['publisher']
        for part in parts(m.get('genre','')):
            lab=GENRE.get(part)
            if lab and lab not in e['gen']: e['gen'].append(lab)
for k in dropped: games.pop(k,None)
def join(xs): return xs[0] if len(xs)==1 else ', '.join(xs[:-1])+' and '+xs[-1]
def person(v): return re.sub(r'\s+',' ',re.sub(r'\?+','',v.split(' / ')[0])).strip(' ,.-')[:60]
def arr(xs): return '{'+','.join('"'+x.replace('"','')+'"' for x in xs)+'}'
rows=[]
for k,e in games.items():
    plats=sorted(e['plats'],key=ORDER.index)
    years=[p['year'] for p in e['plats'].values() if p['year']]
    year=min(years) if years else None
    first=min(e['plats'].items(),key=lambda kv:(kv[1]['year'] or 9999,ORDER.index(kv[0])))[1]
    dev=next((p['dev'] for p in [first]+list(e['plats'].values()) if p['dev']),None)
    pub=next((p['pub'] for p in [first]+list(e['plats'].values()) if p['pub']),None)
    gen=e['gen'][:3]
    shown=sorted(plats,key=lambda p:(e['plats'][p]['year'] or 9999,-ORDER.index(p)))[:4]
    where=join(shown) if len(plats)<=4 else ', '.join(shown)+' and more'
    kind=KIND.get(gen[0],gen[0].lower()+' game') if gen else 'game'
    lead=(str(year)+' ' if year else '')+kind
    s=('An ' if re.match(r'(8|11|18|[aeiou])',lead) else 'A ')+lead+' for '+where
    d=person(dev) if dev else ''; pb=person(pub) if pub else ''
    if d and pb and d.lower()!=pb.lower(): s+=f", developed by {d} and published by {pb}"
    elif d or pb: s+=f", {'developed' if d else 'published'} by {d or pb}"
    s+='.'
    if not gen and not year and not d and not pb: s=''
    rows.append({'key':k,'title':e['us_title'] or e['title'],'genre':gen[0] if gen else 'Other','genres':arr(gen),'year':year or '','platforms':arr(plats),'summary':s})
rows.sort(key=lambda r:r['title'].lower())
os.makedirs('/tmp/lr/out',exist_ok=True)
with open('/tmp/lr/out/classics.csv','w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,fieldnames=['key','title','genre','genres','year','platforms','summary']); w.writeheader(); w.writerows(rows)
print(len(rows),dict(stats),'year',sum(1 for r in rows if r['year']),'genre',sum(1 for r in rows if r['genre']!='Other'),'summary',sum(1 for r in rows if r['summary']))
