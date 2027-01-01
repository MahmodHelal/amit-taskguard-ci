"""A synthetic artifact test, not application execution evidence."""
from pathlib import Path
import tempfile, zipfile, io, base64, subprocess, sys, json

script=Path(__file__).with_name('redact-reports.py').resolve()
secret='synthetic-redaction-fixture-0123456789abcdef'
with tempfile.TemporaryDirectory() as name:
    root=Path(name); (root/'.private').mkdir(); (root/'playwright-report').mkdir(); (root/'test-results').mkdir()
    (root/'.private/redactions.jsonl').write_text(json.dumps(secret)+'\n',encoding='utf-8')
    payload=json.dumps({'status':'failed','message':'expected 401, received 200','cookie':secret}).encode()
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z: z.writestr('trace.trace',payload)
    (root/'test-results/trace.zip').write_bytes(buf.getvalue())
    html=b'<template>data:application/zip;base64,'+base64.b64encode(buf.getvalue())+b'</template>'
    (root/'playwright-report/index.html').write_bytes(html)
    image=b'\x89PNG\r\n\x1a\nUNCHANGED-FIXTURE'
    (root/'test-results/screenshot.png').write_bytes(image)
    subprocess.run([sys.executable,str(script)],cwd=root,check=True)
    with zipfile.ZipFile(root/'test-results/trace.zip') as z:
        result=json.loads(z.read('trace.trace')); assert result['status']=='failed'
        assert result['message']=='expected 401, received 200'
        assert result['cookie']=='[REDACTED-TEST-SECRET]'
    embedded=(root/'playwright-report/index.html').read_bytes().split(b'base64,')[1].split(b'</template>')[0]
    with zipfile.ZipFile(io.BytesIO(base64.b64decode(embedded))) as z:
        assert secret.encode() not in z.read('trace.trace')
    assert (root/'test-results/screenshot.png').read_bytes()==image
    assert (root/'.private/artifact-backup/test-results/trace.zip').exists()
print('Synthetic redaction checks passed: ZIP and embedded ZIP sanitized; outcomes and screenshot bytes preserved.')
