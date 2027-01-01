"""Redact exact ephemeral session/password values without changing test outcomes."""
from pathlib import Path
import base64, io, json, re, zipfile

private=Path('.private'); private.mkdir(exist_ok=True)
source=private/'redactions.jsonl'
secrets=set(json.loads(line) for line in source.read_text(encoding='utf-8').splitlines() if line) if source.exists() else set()
secrets={value for value in secrets if isinstance(value,str) and len(value)>=16}
counts={'exactValueReplacements':0,'filesChanged':0,'archiveEntriesChecked':0}
encoded=re.compile(rb'(data:application/zip;base64,)([A-Za-z0-9+/=\r\n]+)')

def sanitize(raw):
    if raw.startswith(b'PK\x03\x04'):
        output=io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(raw)) as src, zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED) as dest:
            for item in src.infolist():
                counts['archiveEntriesChecked']+=1
                dest.writestr(item, sanitize(src.read(item.filename)))
        return output.getvalue()
    def replace_archive(match):
        content=base64.b64decode(re.sub(rb'\s',b'',match.group(2)),validate=True)
        return match.group(1)+base64.b64encode(sanitize(content))
    raw=encoded.sub(replace_archive,raw)
    for value in secrets:
        token=value.encode('utf-8'); hits=raw.count(token)
        if hits:
            counts['exactValueReplacements']+=hits
            raw=raw.replace(token,b'[REDACTED-TEST-SECRET]')
    return raw

def verify(raw):
    if raw.startswith(b'PK\x03\x04'):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            assert z.testzip() is None
            for name in z.namelist(): verify(z.read(name))
        return
    for match in encoded.finditer(raw): verify(base64.b64decode(re.sub(rb'\s',b'',match.group(2)),validate=True))
    for value in secrets:
        if value.encode() in raw: raise RuntimeError('A known test secret remains in an artifact')

for folder in [Path('playwright-report'),Path('test-results')]:
    if not folder.exists(): continue
    for path in sorted(folder.rglob('*')):
        if not path.is_file(): continue
        raw=path.read_bytes(); safe=sanitize(raw)
        verify(safe)
        if safe!=raw:
            backup=private/'artifact-backup'/path
            backup.parent.mkdir(parents=True,exist_ok=True); backup.write_bytes(raw)
            path.write_bytes(safe); counts['filesChanged']+=1
    (folder/'redaction-summary.json').write_text(json.dumps(counts,indent=2),encoding='utf-8')
print('Artifact redaction verified:',json.dumps(counts))
