import re,html,json,os,shutil
R=os.path.dirname(os.path.abspath(__file__)); O=R+'/_build/artifact'; os.makedirs(O,exist_ok=True)
import glob
app=''.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(R+'/app/js/*.js')))
ver=re.search(r"const APP_VERSION='([^']+)'",app).group(1)
schema=re.search(r"const SCHEMA_NEEDED='([^']+)'",app).group(1)
cl=re.search(r"const CHANGELOG=\[(.*?)\];\n",app,re.S).group(1)
entries=re.findall(r"\['([\d.]+)','((?:[^'\\]|\\.)*)'\]",cl)
sqls=[f for f in sorted(os.listdir(R+'/supabase')) if re.match(r'(09|[12]\d)_',f)]
sqlhtml=''
for f in sqls:
    t=open(R+'/supabase/'+f,encoding='utf-8').read()
    first=t.split('\n')[0].lstrip('- ').strip()
    sqlhtml+=f'<details class="sql"><summary><b>{f}</b> <span class="mut">{html.escape(first)}</span></summary><button class="cp" data-t="{f}">Kopieren</button><pre id="{f}">{html.escape(t)}</pre></details>'
ch=''.join(f'<li><b>{v}</b> {html.escape(t.replace(chr(92)+chr(39),chr(39)))}</li>' for v,t in entries)
page=f'''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>GKGR KooperationsTool: aktuelle Version {ver}</title>
<style>body{{font:16px/1.6 system-ui,sans-serif;margin:0;background:#f4f4f6;color:#231f20}}main{{max-width:820px;margin:0 auto;padding:20px 16px 60px}}
.hd{{background:#231f20;color:#fff;border-left:10px solid #fee41b;border-radius:12px;padding:16px 20px}}.hd h1{{margin:0;font-size:22px}}.hd p{{margin:4px 0 0;color:#ddd}}
.card{{background:#fff;border-radius:12px;padding:14px 18px;margin:14px 0;border:1px solid #e3e3e7}}h2{{font-size:18px;margin:0 0 8px}}.mut{{color:#666;font-size:13px}}
ol,ul{{padding-left:20px;margin:6px 0}}li{{margin:4px 0}}.sql{{border-top:1px solid #eee;padding:8px 0}}summary{{cursor:pointer}}pre{{background:#f6f6f8;border-radius:8px;padding:10px;max-height:320px;overflow:auto;font-size:12px;white-space:pre}}
button{{font:inherit;font-size:14px;padding:5px 14px;border-radius:8px;border:1px solid #254aa5;background:#254aa5;color:#fff;cursor:pointer;margin:8px 0 0}}code{{background:#f0f0f3;padding:1px 5px;border-radius:4px}}</style></head><body><main>
<div class="hd"><h1>GKGR KooperationsTool</h1><p>Aktuelle Version <b>{ver}</b> · Datenbank-Stand <b>{schema}</b></p></div>
<div class="card"><h2>Einspielen</h2><ol><li>Backup erstellen (im Supabase SQL Editor <code>select public.backup_all();</code>).</li><li>Fehlende SQL-Dateien unten der Reihe nach im SQL Editor ausführen.</li><li>Sofort danach das ZIP der App bei Netlify hochladen (Deploys, Datei hineinziehen).</li></ol>
<p class="mut">Das ZIP <code>KooperationsTool_{ver}.zip</code> liegt im Chat. Die App-Dateien dieser Version stehen als Quelltext im Ordner <code>app/</code> dieses Artefakts.</p></div>
<div class="card"><h2>Was ist neu</h2><ul>{ch}</ul></div>
<div class="card"><h2>SQL-Dateien</h2><p class="mut">Voraussetzung ist 01 bis 08. Mit „Kopieren“ landet die Datei in der Zwischenablage.</p>{sqlhtml}</div>
</main><script>
document.querySelectorAll('.cp').forEach(function(b){{b.onclick=function(){{var p=document.getElementById(b.dataset.t);try{{navigator.clipboard.writeText(p.textContent).then(function(){{b.textContent='Kopiert'}},function(){{sel(p,b)}})}}catch(e){{sel(p,b)}}}}}});
function sel(p,b){{var r=document.createRange();r.selectNodeContents(p);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Ausgewählt, mit Strg+C kopieren'}}
</script></body></html>'''
os.makedirs(O+'/app',exist_ok=True)
open(O+'/index.html','w',encoding='utf-8').write(page)
shutil.rmtree(O+'/app',ignore_errors=True)
shutil.copytree(R+'/app',O+'/app')
print(ver,schema,len(entries),sqls)
