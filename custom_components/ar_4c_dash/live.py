"""Fast live video for RTSP cameras through go2rtc (the engine behind the WebRTC card).

Home Assistant's own stream (HLS) cuts the camera's video into segments of a few
seconds, so it starts slowly and runs 4-10 s behind. go2rtc passes the camera's
video straight on: WebRTC (well under a second behind) or MSE over a WebSocket
(about a second behind, and it works wherever Home Assistant does, Nabu Casa too).

The phone never sees the RTSP address (it carries the camera's password):
- each RTSP camera is added to go2rtc under a made-up name (ar4c_<hash>)
- the phone opens /api/ar_4c_dash/live/<index>?home=<id> (a signed path) and this
  view passes that WebSocket on to go2rtc's /api/ws?src=<name>
- go2rtc keeps one connection to the camera however many phones watch it

go2rtc is looked for in this order: the WebRTC Camera integration's server,
http://localhost:1984 (go2rtc add-on / own binary), http://localhost:11984
(the go2rtc that Home Assistant 2024.11+ runs itself).
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import time
from typing import Any
from urllib.parse import urlencode, urljoin

import aiohttp
from aiohttp import web

from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

_LOGGER = logging.getLogger(__name__)

_DATA = "ar_4c_dash_go2rtc"
CANDIDATES = ("http://localhost:1984/", "http://localhost:11984/")
RECHECK = 15  # seconds before looking for go2rtc again when none was found


def stream_name(url: str) -> str:
    """go2rtc's name for an RTSP address (no password in it)."""
    return "ar4c_" + hashlib.sha256(url.encode()).hexdigest()[:16]


async def _alive(hass: HomeAssistant, url: str) -> bool:
    try:
        async with async_get_clientsession(hass).get(urljoin(url, "api"), timeout=aiohttp.ClientTimeout(total=2)) as r:
            return r.status < 500
    except Exception:  # noqa: BLE001
        return False


async def go2rtc_url(hass: HomeAssistant) -> str | None:
    """The go2rtc server's address, or None (then the dash uses Home Assistant's HLS)."""
    st = hass.data.setdefault(_DATA, {"url": None, "checked": 0.0})
    if st["url"]:
        return st["url"]
    if time.monotonic() - st["checked"] < RECHECK:
        return None
    st["checked"] = time.monotonic()
    tries: list[str] = []
    w = hass.data.get("webrtc")  # the WebRTC Camera integration: its own binary (a Server) or an address
    if isinstance(w, str):
        tries.append(w if w.endswith("/") else w + "/")
    elif w is not None:
        tries.append("http://localhost:1984/")
    tries += [u for u in CANDIDATES if u not in tries]
    for u in tries:
        if await _alive(hass, u):
            _LOGGER.info("AR 4C Dash: live video for RTSP cameras through go2rtc at %s", u.split("@")[-1])
            st["url"] = u
            return u
    _LOGGER.info("AR 4C Dash: no go2rtc found, RTSP cameras use Home Assistant's HLS stream")
    return None


def forget(hass: HomeAssistant) -> None:
    """go2rtc stopped answering: look for it again next time."""
    st = hass.data.get(_DATA)
    if st:
        st["url"] = None
        st["checked"] = 0.0


async def ensure_stream(hass: HomeAssistant, url: str) -> tuple[str, str] | None:
    """Make sure go2rtc has the camera; returns (go2rtc address, stream name).

    Asked each time (a quick local call): a restarted go2rtc forgets streams added
    through its API. An existing stream is left alone, so every phone shares its
    one connection to the camera.
    """
    base = await go2rtc_url(hass)
    if not base:
        return None
    name = stream_name(url)
    api = urljoin(base, "api/streams")
    session = async_get_clientsession(hass)
    tmo = aiohttp.ClientTimeout(total=5)
    try:
        async with session.get(api + "?" + urlencode({"src": name}), timeout=tmo) as r:
            if r.status == 200:
                return base, name
        async with session.put(api + "?" + urlencode({"name": name, "src": url}), timeout=tmo) as r:
            if r.status >= 400:
                _LOGGER.warning("AR 4C Dash: go2rtc wouldn't take the camera (%s)", r.status)
                return None
    except Exception as err:  # noqa: BLE001
        _LOGGER.warning("AR 4C Dash: go2rtc didn't answer (%s)", err)
        forget(hass)
        return None
    return base, name


async def remove_stream(hass: HomeAssistant, url: str) -> None:
    """A camera was removed or its address changed: take it out of go2rtc."""
    st = hass.data.get(_DATA)
    if not st or not st["url"]:
        return
    name = stream_name(url)
    try:
        async with async_get_clientsession(hass).delete(urljoin(st["url"], "api/streams") + "?" + urlencode({"src": name}), timeout=aiohttp.ClientTimeout(total=5)):
            pass
    except Exception:  # noqa: BLE001
        pass


async def snapshot(hass: HomeAssistant, url: str) -> bytes | None:
    """A still picture from go2rtc (uses the live connection when one is open)."""
    got = await ensure_stream(hass, url)
    if not got:
        return None
    base, name = got
    try:
        async with async_get_clientsession(hass).get(
            urljoin(base, "api/frame.jpeg") + "?" + urlencode({"src": name, "width": 800}), timeout=aiohttp.ClientTimeout(total=12)
        ) as r:
            if r.status != 200:
                return None
            body = await r.read()
            return body if body[:2] == b"\xff\xd8" else None
    except Exception:  # noqa: BLE001
        return None


async def _forward(src: Any, dst: Any) -> None:
    try:
        async for msg in src:
            if msg.type is aiohttp.WSMsgType.TEXT:
                await dst.send_str(msg.data)
            elif msg.type is aiohttp.WSMsgType.BINARY:
                await dst.send_bytes(msg.data)
            elif msg.type is aiohttp.WSMsgType.PING:
                await dst.ping()
            elif msg.type is aiohttp.WSMsgType.PONG:
                await dst.pong()
            elif msg.type in (aiohttp.WSMsgType.CLOSE, aiohttp.WSMsgType.CLOSING, aiohttp.WSMsgType.CLOSED, aiohttp.WSMsgType.ERROR):
                break
    except Exception as err:  # noqa: BLE001
        _LOGGER.debug("AR 4C Dash live: %r", err)


class LiveView(HomeAssistantView):
    """WebSocket from the phone to go2rtc for RTSP camera number ``index`` (signed path)."""

    url = "/api/ar_4c_dash/live/{index}"
    name = "api:ar_4c_dash:live"
    # a signed path (auth/sign_path) logs the user in; checked below. Off here so an
    # expired signature doesn't count towards Home Assistant's IP ban.
    requires_auth = False

    async def get(self, request: web.Request, index: str) -> web.StreamResponse:
        from .websocket_api import rtsp_url  # noqa: PLC0415

        hass: HomeAssistant = request.app["hass"]
        user = request.get("hass_user")
        if user is None or not user.is_active:
            raise web.HTTPForbidden()
        try:
            cam = await rtsp_url(hass, int(index), request.query.get("home", "h1"), user)
        except Exception:  # noqa: BLE001
            raise web.HTTPNotFound() from None

        ws = web.WebSocketResponse(autoclose=False, autoping=False, heartbeat=30, compress=False)
        await ws.prepare(request)
        got = await ensure_stream(hass, cam)
        if not got:
            await ws.send_json({"type": "error", "value": "no go2rtc"})
            await ws.close()
            return ws
        base, name = got
        target = urljoin("ws" + base[4:], "api/ws") + "?" + urlencode({"src": name})
        try:
            async with async_get_clientsession(hass).ws_connect(target, autoclose=False, autoping=False, max_msg_size=0) as up:
                tasks = [asyncio.create_task(_forward(ws, up)), asyncio.create_task(_forward(up, ws))]
                try:
                    await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
                finally:
                    for t in tasks:
                        t.cancel()
                    await asyncio.gather(*tasks, return_exceptions=True)
        except Exception as err:  # noqa: BLE001
            forget(hass)
            if not ws.closed:
                await ws.send_json({"type": "error", "value": "go2rtc: " + (str(err) or "no answer")})
        if not ws.closed:
            await ws.close()
        return ws


class MjpegView(HomeAssistantView):
    """Moving picture (motion JPEG) of RTSP camera number ``index``: plays in a plain <img> on any phone.

    The last resort when WebRTC and MSE won't run in a phone's web view. Signed path, as LiveView.
    """

    url = "/api/ar_4c_dash/mjpeg/{index}"
    name = "api:ar_4c_dash:mjpeg"
    requires_auth = False

    async def get(self, request: web.Request, index: str) -> web.StreamResponse:
        from .websocket_api import rtsp_url  # noqa: PLC0415

        hass: HomeAssistant = request.app["hass"]
        user = request.get("hass_user")
        if user is None or not user.is_active:
            raise web.HTTPForbidden()
        try:
            cam = await rtsp_url(hass, int(index), request.query.get("home", "h1"), user)
        except Exception:  # noqa: BLE001
            raise web.HTTPNotFound() from None
        got = await ensure_stream(hass, cam)
        if not got:
            raise web.HTTPServiceUnavailable()
        base, name = got
        # go2rtc makes motion JPEG from H.264 through ffmpeg: a companion stream that does that (only runs while watched)
        jname = name + "_j"
        try:
            session = async_get_clientsession(hass)
            api = urljoin(base, "api/streams")
            async with session.get(api + "?" + urlencode({"src": jname}), timeout=aiohttp.ClientTimeout(total=5)) as r:
                exists = r.status == 200
            if not exists:
                async with session.put(api + "?" + urlencode({"name": jname, "src": f"ffmpeg:{name}#video=mjpeg#width=960"}), timeout=aiohttp.ClientTimeout(total=5)):
                    pass
        except Exception:  # noqa: BLE001
            raise web.HTTPServiceUnavailable() from None
        target = urljoin(base, "api/stream.mjpeg") + "?" + urlencode({"src": jname})
        try:
            async with async_get_clientsession(hass).get(target, timeout=aiohttp.ClientTimeout(total=None, sock_connect=5)) as up:
                if up.status != 200:
                    raise web.HTTPServiceUnavailable()
                resp = web.StreamResponse(headers={"Content-Type": up.headers.get("Content-Type", "multipart/x-mixed-replace;boundary=frame"), "Cache-Control": "no-store"})
                await resp.prepare(request)
                async for chunk in up.content.iter_any():
                    await resp.write(chunk)
                return resp
        except (ConnectionResetError, asyncio.CancelledError):
            raise
        except web.HTTPException:
            raise
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("AR 4C Dash mjpeg: %r", err)
            raise web.HTTPServiceUnavailable() from None
