#!/usr/bin/env python3
"""Modul-Register (Nr., Stichwort, erstellt am, veröffentlicht in Version).
   python3 modul.py                               -> Liste
   python3 modul.py neu key "Stichwort" "Beschr." -> neues Modul, Datum = heute, offen
   python3 modul.py release 2.48.0                -> übernommenen Modulen ohne Version diese Version eintragen"""
import json,sys,os,datetime
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'modules.json');M=json.load(open(P))
def save():json.dump(M,open(P,'w'),ensure_ascii=False,indent=1)
a=sys.argv[1:]
if a[:1]==['neu']:
    n=max(v[3] for v in M.values())+1;M[a[1]]=[a[2],a[3],False,n,datetime.date.today().isoformat(),None];save();print('Modul',n,a[2])
elif a[:1]==['release']:
    for v in M.values():
        if v[2] and not v[5]:v[5]=a[1]
    save();print('Version',a[1],'eingetragen')
else:
    for k,v in sorted(M.items(),key=lambda x:x[1][3]):
        d=datetime.date.fromisoformat(v[4]).strftime('%d.%m.%Y');print(f"M{v[3]:02d} {v[0]} – erstellt {d} – "+(f"Version {v[5]}" if v[5] else "offen"))
