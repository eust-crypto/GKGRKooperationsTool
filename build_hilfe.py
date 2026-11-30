#!/usr/bin/env python3
"""Hilfe-Seiten bauen (M132).
   python3 build_hilfe.py            -> Demo bauen, Screenshots neu (app/hilfe/img), Einzeldateien in _build/hilfe/
   python3 build_hilfe.py --ohne-bilder  -> nur Einzeldateien aus den vorhandenen Bildern
Einzeldatei = eine HTML-Datei mit eingebettetem CSS und Bildern, zum Weitergeben per Mail/WhatsApp.
Rollen-Seiten: app/hilfe/<rolle>.html (mitglied, später vorstand, leitung, admin)."""
import base64,glob,os,re,subprocess,sys
R=os.path.dirname(os.path.abspath(__file__));H=R+'/app/hilfe';OUT=R+'/_build/hilfe'
NAME={'mitglied':'Mitglied','vorstand':'Vorstand','leitung':'Projektleitung','admin':'Admin'}
if '--ohne-bilder' not in sys.argv:
    subprocess.run([sys.executable,R+'/build_demo.py'],check=True)
    npm=subprocess.run(['npm','root','-g'],capture_output=True,text=True).stdout.strip()
    subprocess.run(['node',R+'/tests/hilfe_shots.js'],check=True,env={**os.environ,'NODE_PATH':npm})
os.makedirs(OUT,exist_ok=True)
uri=lambda p,m:f"data:{m};base64,"+base64.b64encode(open(p,'rb').read()).decode()
css=open(H+'/hilfe.css').read()
for f in sorted(glob.glob(H+'/*.html')):
    k=os.path.basename(f)[:-5];s=open(f).read()
    s=s.replace('<link rel="stylesheet" href="hilfe.css">','<style>'+css+'</style>')
    s=re.sub(r'src="img/([\w-]+\.jpg)"',lambda m:'src="'+uri(H+'/img/'+m.group(1),'image/jpeg')+'"',s)
    ico=uri(R+'/app/icon-192.png','image/png');s=s.replace('src="../icon-192.png"','src="'+ico+'"').replace('href="../icon-192.png"','href="'+ico+'"')
    s=s.replace('<a class="zu" href="../">Zur App</a>','')
    for r,n in NAME.items():s=s.replace(f'href="{r}.html"',f'href="GKGR_Hilfe_{n}.html"')
    o=f"{OUT}/GKGR_Hilfe_{NAME.get(k,k)}.html";open(o,'w').write(s);print(o,len(s)//1024,'KB')
