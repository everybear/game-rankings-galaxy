FAMILIES=[
 ('PC',[('PC',['pc (steam)','pc (epic games)','pc (battle.net)','pc vr','windows','steam']),('Mac',['apple silicon mac','macos']),('Linux',[]),('Web browser',['browser','web'])]),
 ('PlayStation',[('PlayStation 4 & 5',['playstation']),('PlayStation 5',['ps5']),('PlayStation VR2',['ps vr2']),('PlayStation 4',['ps4']),('PlayStation 3',['ps3']),('PlayStation 2',['ps2']),('PlayStation (PS1)',['ps1','psx','ps one','playstation 1']),('PlayStation Vita',['ps vita','vita']),('PSP',['playstation portable'])]),
 ('Xbox',[('Xbox One & Series X|S',['xbox']),('Xbox Series X|S',['xbox series x','xbox series s','xbox series']),('Xbox One',[]),('Xbox 360',[]),('Xbox (original)',['original xbox'])]),
 ('Nintendo',[('Nintendo Switch 2',['switch 2']),('Nintendo Switch',['switch']),('Wii U',[]),('Wii',['nintendo wii']),('GameCube',['nintendo gamecube']),('Nintendo 64',['n64']),('Nintendo 64DD',[]),('Super Nintendo',['snes','super nes','super famicom']),('Satellaview',[]),('Sufami Turbo',[]),('NES',['famicom','nintendo entertainment system']),('Famicom Disk System',[]),('Nintendo 3DS',['3ds']),('Nintendo DSi',['dsi']),('Nintendo DS',['ds']),('Game Boy Advance',['gba']),('Game Boy Color',['gbc']),('Game Boy',[]),('Virtual Boy',[]),('Pokémon Mini',['pokemon mini'])]),
 ('Sega',[('Dreamcast',['sega dreamcast']),('Sega Saturn',['saturn']),('Sega 32X',['32x']),('Sega CD',['mega-cd','mega cd']),('Sega Genesis',['genesis','mega drive','sega mega drive']),('Master System',['sega master system']),('SG-1000',[]),('Game Gear',['sega game gear']),('Sega Pico',[])]),
 ('Atari',[('Atari Jaguar CD',[]),('Atari Jaguar',['jaguar']),('Atari Lynx',['lynx']),('Atari 7800',[]),('Atari 5200',[]),('Atari 2600',[])]),
 ('Mobile',[('iOS',['iphone','ipad']),('Android',[]),('Mobile',[])]),
 ('More consoles',[('TurboGrafx-16',['pc engine']),('SuperGrafx',[]),('TurboGrafx-CD',['pc engine cd']),('PC-FX',[]),('Neo Geo CD',[]),('Neo Geo Pocket Color',[]),('Neo Geo Pocket',[]),('3DO',[]),('Philips CD-i',['cd-i']),('WonderSwan Color',[]),('WonderSwan',[]),('ColecoVision',[]),('Intellivision',[]),('Odyssey 2',[]),('Vectrex',[]),('Channel F',[]),('Arcadia 2001',[]),('Adventure Vision',[]),('Super Cassette Vision',[]),('Casio PV-1000',[]),('Casio Loopy',[]),('RCA Studio II',[]),('Game.com',[]),('Watara Supervision',[]),('V.Smile',[]),('Leapster',[]),('Amiga CD32',[])]),
]
ORDER=[n for _,ps in FAMILIES for n,_ in ps]
def sql():
    rows=[]
    q=lambda s:"'"+s.replace("'","''")+"'"
    for fi,(fam,ps) in enumerate(FAMILIES,1):
        for pi,(n,al) in enumerate(ps,1):
            rows.append(f"({q(n)},{q(fam)},{fi},{pi},ARRAY[{','.join(q(a) for a in al)}]::text[])")
    return "INSERT INTO public.platforms(name,family,family_position,position,aliases) VALUES\n"+",\n".join(rows)+";"
