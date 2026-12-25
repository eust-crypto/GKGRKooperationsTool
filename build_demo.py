import re,os
R=os.path.dirname(os.path.abspath(__file__)); O=R+'/_build/demo'; os.makedirs(O,exist_ok=True)
import glob
app=open(R+'/app/index.html',encoding='utf-8').read()
css=open(R+'/app/styles.css',encoding='utf-8').read()
import base64
css=re.sub(r'url\(fonts/([^)]+)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode(open(R+'/app/fonts/'+m.group(1),'rb').read()).decode()+')',css)  # M251 Schriften eingebettet
js=''.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(R+'/app/js/*.js')))
app=app.replace('<link rel="stylesheet" href="styles.css">','<style>'+css+'</style>')
app=re.sub(r'(<script src="js/[^"]+"></script>\n)+',lambda m:'<script>'+js+'</script>\n',app,count=1)
ver=re.search(r"const APP_VERSION='([^']+)'",js).group(1)
be=open(R+'/demo_backend.js',encoding='utf-8').read()
app=app.replace('<script src="supabase.js"></script>','<script>'+be+'</script>')
app=app.replace('<link rel="manifest" href="manifest.webmanifest">','')
app=re.sub(r"if\('serviceWorker' in navigator\)navigator\.serviceWorker\.register\('sw\.js'\)\.catch\(\(\)=>\{\}\);",'',app)
app=app.replace('<title>','<title>Demo · ',1) if '<title>' in app else app
sw='''<style>#demobar{position:fixed;bottom:8px;left:8px;z-index:9999;background:#231f20;color:#fff;border:2px solid #fee41b;border-radius:10px;padding:4px 8px;font:13px system-ui,sans-serif;display:flex;gap:6px;align-items:center;opacity:.95}#demobar select{font:inherit;border-radius:6px;padding:2px 4px;width:auto;min-width:0;color:#231f20;background:#fff;height:auto}@media(max-width:700px){#demobar{bottom:72px}}</style>
<div id="demobar">Demo mit Beispieldaten · Rolle: <select id="demorole" aria-label="Rolle wechseln"></select><label style="display:flex;gap:3px;align-items:center;white-space:nowrap"><input type="checkbox" id="demooff" style="width:auto;height:auto;margin:0">Ohne Netz</label></div>
<script>pushSubscribe=async()=>'Notification' in window&&Notification.permission==='granted';paProbe=async()=>'Demo: In der echten App kommt jetzt der Test-Hinweis.';/*M277: Demo ohne echten Push*/
(function(){var s=document.getElementById('demorole');window.__DEMO.users.forEach(function(u){var o=document.createElement('option');o.value=u[1];o.textContent=u[0]+' ('+u[2].split(' ')[0]+')';if(u[1]===window.__DEMO.start)o.selected=true;s.appendChild(o)});
s.onchange=function(){window.__U=s.value;S.sel=null;S.view='today';S.hk=undefined;S.modal=null;S.introShown=0;S.pushAsked=0;S.phAsked=0;enter()};
var o=document.getElementById('demooff');if(o)o.onchange=function(){window.__DEMO_OFF=o.checked;window.dispatchEvent(new Event(o.checked?'offline':'online'))}})();</script>'''
import sys
NEU='<style>/*Demo: Neues hellblau*/.mneu{background:#cfe8ff!important;box-shadow:inset 0 0 0 1.5px #7cc0ff!important;border-radius:10px;color:#123!important}@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .mneu{background:#1d3f66!important;box-shadow:inset 0 0 0 1.5px #4f8fd0!important;color:#fff!important}}:root[data-theme=dark] .mneu{background:#1d3f66!important;box-shadow:inset 0 0 0 1.5px #4f8fd0!important;color:#fff!important}.tl.mneu{padding:0 4px;border-radius:6px}</style>' if '--neu' in sys.argv else ''
app=app.replace('</body>',sw+NEU+'</body>')
os.makedirs(O,exist_ok=True)
open(O+'/index.html','w',encoding='utf-8').write(app)
print(ver,len(app))
