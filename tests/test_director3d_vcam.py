from __future__ import annotations

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer

from ComfyTV.api import director3d_vcam as vcam


def _url(role: str, session: str = "s1", token: str = "t1") -> str:
    return f"/comfytv/director3d/vcam/ws?role={role}&session={session}&token={token}"


async def _no_phone_port(ips):
    return None


def test_certificate_covers_lan_ips(tmp_path, monkeypatch):
    monkeypatch.setattr(vcam, "cert_dir", lambda: str(tmp_path))
    cert, key = vcam.certificate(["192.168.1.22"])
    sans = vcam.x509.load_pem_x509_certificate(open(cert, "rb").read()).extensions.get_extension_for_class(vcam.x509.SubjectAlternativeName).value
    assert [str(ip) for ip in sans.get_values_for_type(vcam.x509.IPAddress)] == ["192.168.1.22"]
    assert vcam.certificate(["10.0.0.2"]) == (cert, key)


async def test_info_reports_lan_reachability(bot_client, monkeypatch):
    monkeypatch.setattr(vcam, "lan_ips", lambda: ["192.168.1.22"])
    monkeypatch.setattr(vcam, "phone_port", _no_phone_port)
    body = await (await bot_client.get("/comfytv/director3d/vcam/info")).json()
    assert body == {"ips": ["192.168.1.22"], "port": 8188, "lan": False, "tls": False, "phone_port": None, "phone_busy": []}
    monkeypatch.setattr(vcam.args, "listen", "0.0.0.0,::")
    assert (await (await bot_client.get("/comfytv/director3d/vcam/info")).json())["lan"] is True
    monkeypatch.setattr(vcam.args, "listen", "192.168.1.22")
    assert (await (await bot_client.get("/comfytv/director3d/vcam/info")).json())["lan"] is True


async def test_pairs_desktop_and_phone_and_relays_messages(bot_client):
    desktop = await bot_client.ws_connect(_url("desktop"))
    phone = await bot_client.ws_connect(_url("phone"))
    assert (await desktop.receive_json())["type"] == "paired"
    assert (await phone.receive_json())["type"] == "paired"
    await phone.send_str('{"type":"pose","q":[0,0,0,1]}')
    assert await desktop.receive_json() == {"type": "pose", "q": [0, 0, 0, 1]}
    await desktop.send_str('{"type":"state","recording":true}')
    assert await phone.receive_json() == {"type": "state", "recording": True}
    await phone.close()
    assert (await desktop.receive_json())["type"] == "peer-left"
    await desktop.close()
    assert "s1" not in vcam.SESSIONS


async def test_rejects_unknown_sessions_wrong_tokens_and_replaces_reconnects(bot_client):
    phone = await bot_client.ws_connect(_url("phone", session="nope"))
    await phone.receive()
    assert phone.close_code == vcam.CLOSE_UNAUTHORIZED
    desktop = await bot_client.ws_connect(_url("desktop"))
    intruder = await bot_client.ws_connect(_url("phone", token="bad"))
    await intruder.receive()
    assert intruder.close_code == vcam.CLOSE_UNAUTHORIZED
    again = await bot_client.ws_connect(_url("desktop"))
    await desktop.receive()
    assert desktop.close_code == vcam.CLOSE_REPLACED
    await again.close()
    assert "s1" not in vcam.SESSIONS


async def test_without_cryptography_no_phone_port_is_offered(bot_client, monkeypatch):
    monkeypatch.setattr(vcam, "lan_ips", lambda: ["192.168.1.22"])
    monkeypatch.setattr(vcam, "x509", None)
    monkeypatch.setitem(vcam.PHONE, "port", None)
    body = await (await bot_client.get("/comfytv/director3d/vcam/info")).json()
    assert body["phone_port"] is None


async def test_phone_assets_stay_inside_the_page_folder():
    app = web.Application()
    app.add_routes(vcam.pages)
    async with TestClient(TestServer(app)) as client:
        assert (await client.get("/comfytv/director3d/vcam/")).status == 200
        assert (await client.get("/comfytv/director3d/vcam/assets/..%2F..%2Fmain.js")).status == 404
        assert (await client.get("/comfytv/director3d/vcam/assets/missing.mjs")).status == 404
