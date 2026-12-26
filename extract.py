"""Regenerate the offline squads from a local fmastra checkout."""
import csv, json, shutil, sys
from pathlib import Path
src = Path(sys.argv[1] if len(sys.argv)>1 else 'C:/V/repos/fmastra')
clubs = '868:PSG 866:OM 865:OL 826:ASM 1708:BAR 1736:RMA 679:MCI 676:LIV 602:ARS 630:CHE 680:MUN 915:BAY 907:BVB 1135:INT 1099:ACM 1139:JUV'
codes = dict(s.split(':') for s in clubs.split())
def rows(name):
    with open(src/'data'/f'{name}.csv',encoding='utf-8-sig',newline='') as f:
        yield from csv.DictReader(f,delimiter=';')
teams={c:[] for c in codes}
for p in rows('players'):
    if p['ClubUID'] in teams:
        teams[p['ClubUID']].append(p)
data=[]
Path('badges').mkdir(exist_ok=True)
for t in rows('clubs'):
    uid=t['UID']
    if uid not in teams: continue
    pool=teams[uid]
    squad=[None]*11
    for i,roles in [(0,'GK'),(10,'ST'),(1,'DL WBL'),(4,'DR WBR'),(2,'DC'),(3,'DC'),(8,'AML ML'),(9,'AMR MR'),(6,'DM MC'),(5,'MC AMC DM'),(7,'MC AMC DM')]:
        p=max(pool,key=lambda p:int(p['CurrentAbility'] or 0)+60*bool(set(roles.split())&set(p['Position'].split(', '))))
        pool.remove(p)
        squad[i]=dict(name=p['Name'].split(',')[0],num=int(p['SquadNumber'] or 0),**{k:int(p[k] or 10) for k in 'Pace Passing Crossing Finishing Technique Tackling Reflexes'.split()})
    reserved = {p['num'] for p in squad}
    assigned = set()
    for i, player in enumerate(squad, 1):
        if not player['num'] or player['num'] in assigned:
            player['num'] = next(n for n in [i, *range(1,100)] if n not in reserved | assigned)
        assigned.add(player['num'])
    def kit(side):
        return [t[side+k+'ColorRGB'] for k in ['KitMajor','KitMinor','ShortsMajor','SocksMajor']]
    shutil.copyfile(src/'web/clubs'/f'TCM1_{uid}.png',f'badges/{uid}.png')
    data.append(dict(id=uid,code=codes[uid],name=t['ShortName'],home=kit('Home'),away=kit('Away'),players=squad))
data.sort(key=lambda t:list(codes).index(t['id']))
Path('teams.js').write_text('const teams = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n',encoding='utf8')
