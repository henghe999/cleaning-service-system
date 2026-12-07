"""Integration checks: packaged Spring Boot + private, disposable real MySQL."""
from decimal import Decimal
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json
import re
import subprocess
import tempfile
import time
from local_demo import database, java, JAR


def check(base, sql):
    origin = "http://localhost:5173"

    def request(path="", body=None, want=200):
        data = None if body is None else json.dumps(body).encode()
        req = Request(base + path, data=data, headers={"Content-Type": "application/json", "Origin": origin})
        try:
            res = urlopen(req, timeout=6)
        except HTTPError as error:
            res = error
        with res:
            payload = json.load(res, parse_float=Decimal)
            assert res.status == want, (path, body, res.status, payload)
            assert res.headers["Access-Control-Allow-Origin"] == origin
            return payload

    rows = request()
    assert [r["code"] for r in rows] == ["DAILY", "DEEP", "MOVE_IN"]
    for r in rows:
        assert request("/" + r["code"]) == r
    assert request("/unknown", want=404)["code"] == "SERVICE_NOT_FOUND"
    assert request("/daily", want=404)["code"] == "SERVICE_NOT_FOUND"
    assert [(p["code"], p["hours"], p["price"]) for p in request("/DAILY/pricing")["packages"]] == [
        ("H3", 3, 120), ("H4", 4, 156)]
    assert request("/DEEP/pricing")["areaUnitPrice"] == Decimal("6.50")
    assert request("/MOVE_IN/pricing")["areaUnitPrice"] == 9
    options = request("/DEEP/pricing")
    assert {e["code"]:e["unitPrice"] for e in options["extras"]} == {"FRIDGE":30,"OVEN":35,"MATTRESS":25}
    assert "kitchen" in options["priorityRoomCodes"]
    pref = {"area":90,"priorityRoom":"kitchen","priorityNote":"留意灶台"}
    q = request("/DEEP/quote", pref)
    assert (q["baseAmount"],q["extrasAmount"],q["total"],q["priorityNote"]) == (585,0,585,"留意灶台")
    assert q["priorityRoom"]=="kitchen" and q["priorityInstruction"]==options["priorityInstruction"]
    q = request("/DEEP/quote", dict(pref,extras=[{"code":"FRIDGE","quantity":1}]))
    assert q["total"]==615 and q["extraLines"][0]["subtotal"]==30
    q = request("/DAILY/quote", {"packageCode":"H3","priorityRoom":"bath","extras":[
        {"code":"MATTRESS","quantity":2},{"code":"OVEN","quantity":1}]})
    assert q["total"]==205 and q["extrasAmount"]==85 and q["priorityInstruction"]!=options["priorityInstruction"]
    for extra, err in [
        ({"priorityRoom":["bath","kitchen"]},"INVALID_BODY"),({"priorityRoom":"roof"},"INVALID_PRIORITY_ROOM"),
        ({"priorityNote":"没有房间"},"INVALID_PRIORITY_NOTE"),({"priorityRoom":"bath","priorityNote":"字"*121},"INVALID_PRIORITY_NOTE"),
        ({"extras":[{"code":"FAKE","quantity":1}]},"INVALID_EXTRA"),
        ({"extras":[{"code":"FRIDGE","quantity":1}]*2},"DUPLICATE_EXTRA"),
        ({"extras":[{"code":"FRIDGE","quantity":0}]},"INVALID_EXTRA"),
        ({"extras":[{"code":"FRIDGE","quantity":10}]},"INVALID_EXTRA"),
        ({"extras":[{"code":"FRIDGE","quantity":1.5}]},"INVALID_BODY"),
        ({"extras":[{"code":"FRIDGE","quantity":1,"unitPrice":1}]},"INVALID_BODY")]:
        assert request("/DEEP/quote",dict(area=90,**extra),400)["code"]==err
    sql("UPDATE service_extra SET included=TRUE WHERE service_code='MOVE_IN' AND code='OVEN'")
    oven = next(e for e in request("/MOVE_IN/pricing")["extras"] if e["code"]=="OVEN")
    assert oven["included"] and oven["unitPrice"]==0
    assert request("/MOVE_IN/quote",{"area":90,"extras":[{"code":"OVEN","quantity":1}]},400)["code"]=="EXTRA_INCLUDED"
    print("PASS: free priority, optional note, both billing modes, itemized extras, included and invalid extras")
    cases = [
        ("DAILY", {"packageCode":"H3"}, 120), ("DAILY", {"packageCode":"H4"}, 156),
        ("DEEP", {"area":90}, 585), ("MOVE_IN", {"area":90}, 810),
        ("DEEP", {"area":1.01}, Decimal("6.57")), ("DEEP", {"area":1000}, 6500)]
    for code, body, total in cases:
        q = request("/" + code + "/quote", body)
        assert q["total"] == total and q["currency"] == "CNY" and q["serviceCode"] == code
    for code, body, error in [
        ("DAILY", {}, "PACKAGE_REQUIRED"), ("DAILY", {"area":90}, "PACKAGE_REQUIRED"),
        ("DAILY", {"packageCode":"X"}, "PACKAGE_NOT_FOUND"),
        ("DAILY", {"packageCode":"H3","area":10}, "PACKAGE_REQUIRED"),
        ("DEEP", {}, "INVALID_AREA"), ("DEEP", {"packageCode":"H3","area":1}, "INVALID_AREA"),
        ("DEEP", {"area":0}, "INVALID_AREA"), ("DEEP", {"area":-5}, "INVALID_AREA"),
        ("DEEP", {"area":0.001}, "INVALID_AREA"), ("DEEP", {"area":1000.01}, "INVALID_AREA"),
        ("DEEP", {"area":"90"}, "INVALID_BODY"), ("DEEP", {"area":90,"total":1}, "INVALID_BODY")]:
        assert request("/" + code + "/quote", body, 400)["code"] == error
    assert request("/UNKNOWN/quote", {"area":1}, 404)["code"] == "SERVICE_NOT_FOUND"
    preflight = Request(base + "/DEEP/quote", method="OPTIONS", headers={
        "Origin":origin, "Access-Control-Request-Method":"POST", "Access-Control-Request-Headers":"content-type"})
    with urlopen(preflight, timeout=5) as res:
        assert res.headers["Access-Control-Allow-Origin"] == origin and "POST" in res.headers["Access-Control-Allow-Methods"]
    sql("UPDATE cleaning_service SET area_unit_price=7.00 WHERE code='DEEP'")
    assert request("/DEEP/quote", {"area":90})["total"] == 630
    print("PASS: catalog, pricing, 6 valid quotes, 13 rejected quotes, CORS preflight, live database price change")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        with database(root) as (env, sql):
            print("MySQL:", sql("SELECT VERSION()").stdout.decode().strip(), flush=True)
            log = root / "app.log"
            with log.open("wb") as output:
                proc = subprocess.Popen([java(), "-jar", str(JAR), "--server.port=0"],
                                        env=env, stdout=output, stderr=subprocess.STDOUT)
            try:
                for _ in range(150):
                    text = log.read_text(encoding="utf-8", errors="replace")
                    match = re.search(r"Tomcat started on port (\d+)", text)
                    if match:
                        check(f"http://127.0.0.1:{match[1]}/api/v1/services", sql)
                        break
                    if proc.poll() is not None:
                        raise RuntimeError(text)
                    time.sleep(.4)
                else:
                    raise TimeoutError("Backend startup timed out")
            finally:
                if proc.poll() is None:
                    proc.terminate()
                proc.wait(timeout=15)
        with database(root) as (_, sql):
            assert sql("SELECT area_unit_price FROM cleaning_service WHERE code='DEEP'").stdout.strip() == b"7.00"
        print("PASS: private MySQL restart preserves prices")
