#!/usr/bin/env python3
"""Deploy twr-awards Worker+KV via Cloudflare API using Muse custom connector credential.
No secrets in file: ADMIN_PIN read from ~/.nami-secrets/twr-admin-pin.txt."""
import json, sys, urllib.error, urllib.request, uuid
from pathlib import Path
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response
ACCOUNT="62809635e690bd10ddeac783a0680c36"; BASE="https://api.cloudflare.com/client/v4"
HERE=Path(__file__).parent
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a): raise RuntimeError("redirect refused")
def call(method,path,body=None,ctype="application/json"):
    data=body if isinstance(body,bytes) else (json.dumps(body).encode() if body is not None else None)
    req=urllib.request.Request(BASE+path,data=data,headers={"Content-Type":ctype} if data else {},method=method)
    add_surrogate_to_request(req,"custom.cloudflare-workers",allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=180) as r: return r.status,read_json_response(r)
    except urllib.error.HTTPError as e:
        try: return e.code,json.loads(e.read().decode())
        except Exception: return e.code,{"success":False,"errors":[{"message":"unparseable"}]}
def summ(s,p): return {"http":s,"success":p.get("success"),"errors":[{"code":e.get("code"),"message":e.get("message")} for e in p.get("errors") or []]}
def main():
    s,p=call("GET",f"/accounts/{ACCOUNT}/storage/kv/namespaces?per_page=100")
    if not p.get("success"): print(json.dumps(summ(s,p))); return 1
    ns=next((n for n in p.get("result") or [] if n.get("title")=="TWR_AWARDS"),None)
    if not ns:
        s,p=call("POST",f"/accounts/{ACCOUNT}/storage/kv/namespaces",{"title":"TWR_AWARDS"})
        if not p.get("success"): print(json.dumps(summ(s,p))); return 1
        ns=p["result"]
    pin=(Path.home()/".nami-secrets/twr-admin-pin.txt").read_text().strip()
    meta={"main_module":"worker.js","compatibility_date":"2026-12-20","bindings":[
        {"type":"kv_namespace","name":"TWR","namespace_id":ns["id"]},
        {"type":"secret_text","name":"ADMIN_PIN","text":pin}]}
    boundary="----twr"+uuid.uuid4().hex; parts=[]
    def part(name,fn,ct,data):
        h=f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\""
        if fn: h+=f"; filename=\"{fn}\""
        parts.append((h+f"\r\nContent-Type: {ct}\r\n\r\n").encode()+data+b"\r\n")
    part("metadata",None,"application/json",json.dumps(meta).encode())
    part("worker.js","worker.js","application/javascript+module",(HERE/"src/worker.js").read_bytes())
    body=b"".join(parts)+f"--{boundary}--\r\n".encode()
    s,p=call("PUT",f"/accounts/{ACCOUNT}/workers/scripts/twr-awards",body,f"multipart/form-data; boundary={boundary}")
    print(json.dumps({**summ(s,p),"kv_id":ns["id"]}))
    if not p.get("success"): return 1
    s,p=call("POST",f"/accounts/{ACCOUNT}/workers/scripts/twr-awards/subdomain",{"enabled":True})
    print(json.dumps({**summ(s,p),"url":"https://twr-awards.services-628.workers.dev"}))
    return 0 if p.get("success") else 1
if __name__=="__main__": sys.exit(main())
