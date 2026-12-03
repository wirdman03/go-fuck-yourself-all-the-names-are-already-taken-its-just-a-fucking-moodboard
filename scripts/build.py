#!/usr/bin/env python3
"""Build a single offline HTML application; no npm, server or external CDN."""
from pathlib import Path
import json,re,hashlib,subprocess,base64,html as html_module,io,zipfile
root=Path(__file__).resolve().parents[1]
src=root/'src'
brand=json.loads((src/'brand.json').read_text())
publication=json.loads((src/'publication.json').read_text())
assert re.fullmatch(r'https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',publication['repositoryUrl']) if publication['repositoryUrl'] else True
assert re.fullmatch(r'v[0-9A-Za-z._-]+',publication['releaseTag'])
version=json.loads((root/'package.json').read_text())['version']
icon_uri='data:image/png;base64,'+base64.b64encode((root/brand['logoAsset']).read_bytes()).decode('ascii')
collaboration=json.loads((root/'vendor/collaboration-build.json').read_text());assert hashlib.sha256((root/'server/collaboration.mjs').read_bytes()).hexdigest()==collaboration['adapterSHA256'],'Rebuild the collaboration bundle after editing its adapter'
assert hashlib.sha256((root/'vendor/collaboration.js').read_bytes()).hexdigest()==collaboration['bundleSHA256'],'Collaboration bundle differs from its manifest'
editor=(src/'editor.template.js').read_text().replace('/* LOCAL_CONTROLLER */',(src/'local-controller.js').read_text()).replace('/* SHARING_CONTROLLER */',(src/'sharing-controller.js').read_text()).replace('/* SHARING_UI */',(src/'sharing-ui.js').read_text()).replace('/* COLLABORATION_CONTROLLER */',(src/'collaboration-client.js').read_text()).replace('/* PROJECT_SHARING */',(src/'project-sharing.js').read_text()).replace('/* SERVER_CONNECTIONS */',(src/'server-connections.js').read_text()).replace('/* PROJECT_MANAGER */',(src/'project-manager.js').read_text()).replace('/* PWA_CONTROLLER */',(src/'pwa-controller.js').read_text().replace('/* PUBLICATION_CONFIG */',json.dumps(publication,ensure_ascii=False))).replace('/* DROP_CONTROLLER */',(src/'drop-controller.js').read_text()).replace('/* SELECTION_CLIPBOARD */',(src/'selection-clipboard.js').read_text()).replace('/* HISTORY_CONTROLLER */',(src/'history-controller.js').read_text())
editor=editor.replace('/* CLIENT_VERSION */',json.dumps(version))
(root/'dist').mkdir(exist_ok=True)
(root/'dist'/'editor-check.js').write_text(editor)
subprocess.run(['node','--check',str(root/'dist'/'editor-check.js')],check=True)
markup=(src/'app.html').read_text().replace('__APP_VERSION__',html_module.escape(version)).replace('<!-- APP_MARK -->','<img class="mc-brand-mark" alt="Moodboard · MB" width="48" height="48">')
ids=re.findall(r'\bid="([^"]+)"',markup);assert len(ids)==len(set(ids)), 'Duplicate IDs'
assert not set(re.findall(r"\$\('([^']+)'\)",editor))-set(ids),'Missing DOM reference'
css=(src/'editor.css').read_text()+'\n'+(src/'local.css').read_text()
parts=[(root/'vendor/collaboration.js').read_text(),(root/'vendor/lucide.js').read_text(),(src/'local-core.js').read_text(),(src/'editor-history.js').read_text(),(src/'selection-core.js').read_text(),(src/'browser-storage.js').read_text(),(src/'local-disk.js').read_text(),editor]
notices={'Inkadra':{'source':'https://github.com/inkadra/inkadra','license':(root/'vendor/inkadra-LICENSE.txt').read_text(),'reference':json.loads((root/'vendor/inkadra-attribution.json').read_text())},'Lucide':{'source':'https://lucide.dev','license':(root/'vendor/lucide-LICENSE.txt').read_text()}}
notices['Moodboard']={'license':'AGPL-3.0-only','text':(root/'LICENSE').read_text(),'source':'Fichier → Code source et licences'}
source=io.BytesIO()
paths=[]
for folder in ['src','scripts','script','server','desktop','tests','vendor','docs','deploy','.github','.codex']:
    paths += [p for p in (root/folder).rglob('*') if p.is_file() and not any(part.startswith('._') or part in ['__pycache__','node_modules','native-workspace'] for part in p.relative_to(root).parts)]
paths += [root/name for name in ['README.md','LICENSE','THIRD_PARTY_NOTICES.md','SECURITY.md','RELEASE_NOTES.md','compose.yaml','.env.example','.dockerignore','.gitignore','package.json','package-lock.json'] if (root/name).is_file()]
with zipfile.ZipFile(source,'w',zipfile.ZIP_DEFLATED,compresslevel=8) as archive:
    for p in sorted(set(paths)):
        info=zipfile.ZipInfo('moodboard/'+p.relative_to(root).as_posix(),(2026,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=(0o755 if p.suffix=='.sh' else 0o644)<<16
        archive.writestr(info,p.read_bytes())
(root/'dist/Moodboard-source.zip').write_bytes(source.getvalue())
header='''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self'; manifest-src 'self'; media-src blob: data:; connect-src https: http://127.0.0.1:* http://localhost:*; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#161616"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="apple-touch-icon" href="/icons/icon-192.png"><title>Moodboard</title><style>'''
header=header.replace('<title>', '<meta name="application-name" content="'+html_module.escape(brand['displayName'],quote=True)+'"><meta name="project-name" content="'+html_module.escape(brand['projectName'],quote=True)+'"><link rel="icon" type="image/png" href="'+icon_uri+'"><title>',1)
html=header+css+'</style></head><body>'+markup+'\n'
html+='<script>document.querySelectorAll(".mc-brand-mark").forEach(mark=>{mark.src=document.querySelector("link[rel=icon]").href;});</script>\n'
for part in parts:html+='<script>'+re.sub(r'</script',r'<\\/script',part,flags=re.I)+'</script>\n'
html+='<script type="application/json" id="third-party-notices">'+json.dumps(notices,ensure_ascii=False).replace('</','<\\/')+'</script><script type="application/octet-stream" id="source-archive">'+base64.b64encode(source.getvalue()).decode('ascii')+'</script></body></html>\n'
path=root/'dist/Moodboard.html';path.write_text(html)
(root/'dist/build.json').write_text(json.dumps({'format':'moodboard-local-app','version':version,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'offline':True,'optionalSharing':True,'entryPoint':'Moodboard.html','brand':brand,'license':'AGPL-3.0-only','sourceSha256':hashlib.sha256(source.getvalue()).hexdigest()},ensure_ascii=False,indent=2))
print(path,path.stat().st_size)

# Deployable PWA assets, kept apart from the downloadable offline HTML.
import shutil
web=root/'dist'/'web';(web/'icons').mkdir(parents=True,exist_ok=True)
(web/'index.html').write_text(html)
for size in [192,512]:
    shutil.copyfile(src/'pwa-icons'/f'icon-{size}.png',web/'icons'/f'icon-{size}.png')
(web/'manifest.webmanifest').write_text(json.dumps({'id':'/','name':'Moodboard','short_name':'Moodboard','lang':'fr','description':'Vos idées, images, vidéos et documents, en local ou sur vos serveurs.','start_url':'/','scope':'/','display':'standalone','background_color':'#161616','theme_color':'#161616','icons':[{'src':f'/icons/icon-{size}.png','sizes':f'{size}x{size}','type':'image/png','purpose':'any'} for size in [192,512]]},ensure_ascii=False,indent=2))
sw=(src/'sw.js').read_text().replace('__VERSION__',version+'-'+hashlib.sha256(html.encode()).hexdigest()[:12]);(web/'sw.js').write_text(sw)
with zipfile.ZipFile(root/'dist/Moodboard-web.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(web.rglob('*')):
        if file.is_file():archive.write(file,'moodboard-web/'+file.relative_to(web).as_posix())
print('PWA:',web)
