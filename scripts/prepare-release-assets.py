#!/usr/bin/env python3
"""Stage only public application downloads. Never include projects or server data."""
from pathlib import Path
import json,hashlib,shutil,re,subprocess
root=Path(__file__).resolve().parents[1];version=json.loads((root/'package.json').read_text())['version']
assert re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?',version)
out=root/'release-assets';out.mkdir(exist_ok=False)
files=[(root/'desktop-release'/f'Moodboard-{version}-mac-universal.dmg',f'Moodboard-{version}-mac-universal.dmg'),(root/'dist/Moodboard-source.zip',f'Moodboard-{version}-sources-completes.zip'),(root/'dist/Moodboard-web.zip',f'Moodboard-{version}-web.zip'),(root/'dist/Moodboard.html',f'Moodboard-{version}.html')]
checks=[]
for source,name in files:
 assert source.is_file() and source.stat().st_size>0,name
 shutil.copy2(source,out/name);checks.append(hashlib.sha256((out/name).read_bytes()).hexdigest()+'  '+name)
if shutil.which('hdiutil'):subprocess.run(['hdiutil','verify',str(files[0][0])],check=True)
(out/'SHA256SUMS').write_text('\n'.join(checks)+'\n')
print('Prepared',len(files),'public downloads and SHA256SUMS')
