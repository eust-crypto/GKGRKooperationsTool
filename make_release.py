#!/usr/bin/env python3
"""Modulares ZIP: python3 make_release.py [--ohne chat,polls] -> setzt Schalter in 03_zustand.js, baut ZIP"""
import json,re,sys,zipfile,os
R=os.path.dirname(os.path.abspath(__file__));M=json.load(open(R+'/modules.json'))
off=set(sys.argv[sys.argv.index('--ohne')+1].split(',')) if '--ohne' in sys.argv else set()
flags=','.join(f"{k}:{0 if k in off else 1}" for k in M)
p=R+'/app/js/03_zustand.js';s=open(p).read()
s=re.sub(r"/\*RELEASE\*/\{.*?\}/\*END\*/","/*RELEASE*/{"+flags+"}/*END*/",s);open(p,'w').write(s)
ver=re.search(r"APP_VERSION='([^']+)'",open(R+'/app/js/02_daten.js').read()).group(1)
out=f"{R}/KooperationsTool_{ver}.zip"
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for d,_,fs in os.walk(R+'/app'):
        for f in fs:
            fp=os.path.join(d,f);z.write(fp,os.path.relpath(fp,R+'/app'))
print(out,'ohne:',sorted(off) or '-')
