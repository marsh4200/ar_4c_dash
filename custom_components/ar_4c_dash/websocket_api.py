"""The dash's setup (rooms, devices, home-button icons), kept in Home Assistant's storage.

ar_4c_dash/config     any logged-in user: the setup (what the dash shows)
ar_4c_dash/subscribe  any logged-in user: the setup now and after every change, so
                      every open phone updates straight away
ar_4c_dash/save       admins: replace the setup (from the dash's Setup page)
ar_4c_dash/set_icon   any logged-in user: one home button's icon, for every phone
ar_4c_dash/set_look   any logged-in user: Rings or Icons only, and the Home Assistant menu button, for every phone
ar_4c_dash/set_names  any logged-in user: the dash's own names for lights (and the order of a room's lights), for every phone
ar_4c_dash/set_access admins: which rooms and pages someone sees (kept from the kids, say)
ar_4c_dash/set_scene_pic  any logged-in user: a scene's picture on the Scenes page, for every phone
ar_4c_dash/logo       upload, list and delete pictures: Watch logos (admins), icons, backgrounds and scene photos
ar_4c_dash/stream     any logged-in user: live video of an RTSP camera (HLS address, the slow way)
ar_4c_dash/live       any logged-in user: the path of an RTSP camera's go2rtc WebSocket (WebRTC / MSE),
                      or an error when there's no go2rtc (then the dash uses ar_4c_dash/stream)
ar_4c_dash/watch      any logged-in user: start a Watch source, remote keys, volume, "No picture?", TV off
ar_4c_dash/watch_keys any logged-in user: which number and channel buttons a source's remote has
ar_4c_dash/watch_subscribe  which source is on in each room, whether its TV is on, and the steps of the last start
ar_4c_dash/listen     any logged-in user: what Listen can use; Music Assistant library and
                      search; a Spotify token
ar_4c_dash/set_brand  admins: the installer's logo bottom right of the home screen (on / off, picture, size, white)
ar_4c_dash/homes      admins: add, rename, remove homes and choose who may use each one
ar_4c_dash/users      admins: Home Assistant's people who can log in (for choosing a home's users)
ar_4c_dash/routines   any logged-in user with that home: timers and their own scenes

Homes: one Home Assistant can run several homes (e.g. a main house and a cottage).
The first home is the setup as it always was (its keys at the top level of the
stored config); further homes are in ``homes``, each with its own rooms, cameras,
alarm, garage, utilities and so on. Icons, look, names and light types are shared.
A home with users only shows to those users (and admins); without, to everyone.

Rooms: someone can be given only some rooms of a home (``onlyRooms``, by room id, so a
room can be renamed and moved). A room they weren't given keeps its place in the list
they're sent, with nothing in it ({"hid": true}): Watch goes by a room's place.

RTSP addresses carry the camera's password, so only admins are sent them; phones
get the names and ask Home Assistant for the stream or a snapshot by number.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
from pathlib import Path
import re
import secrets
from typing import Any

import voluptuous as vol

from aiohttp import web

from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.storage import Store

from . import listen, live, routines, step_options, watch
from .const import DOMAIN, MAX_ROOMS, SCENE_PICS, STORE_KEY, STORE_VERSION, UPLOADS

_DATA = f"{DOMAIN}_store"
VERSION = "8.5.2"  # the same as the dash's: Setup says so when Home Assistant still runs an older one
ROOM_LISTS = ("lights", "climate", "music", "watch", "shades", "scenes", "presence")
HOUSE_LISTS = ("cameras", "security", "utilities", "garage")
ICON_KEYS = ("lights", "climate", "music", "watch", "shades", "garage", "cameras", "utilities", "security", "scenes", "timers", "u_pool", "u_irrigation", "u_geyser", "u_more")
UTIL_PAGES = ("sculpt", "gallery", "glass", "icons", "slider")  # the Utilities page; anything else is plain buttons (slider: the old 3D switch, shown as sculpt)
UTIL_SECTIONS = ("pool", "irrigation", "geyser", "more")  # Utilities sections; more is "Other"
SOLAR_KEYS = ("solar_power", "grid_power", "battery_power", "battery_soc", "home_power", "solar_daily", "grid_import_daily", "grid_export_daily", "home_daily", "grid_online")
SOLAR_MODES = ("simple", "lines", "classic", "card")  # the 3D house, gold lines, the flow up to 8.1, the Energy Flow Card
INVERTERS = ("default", "sunsynk", "deye", "inverex", "solis_hybrid", "goodwe_hybrid", "growatt", "victron", "solaredge", "fronius_gen24", "huawei_luna")
SIGNAL = f"{DOMAIN}_changed"
FIRST_HOME = "h1"
MAX_HOMES = 10
# shared by every home; everything else in a config belongs to one home
GLOBAL_KEYS = ("icons", "look", "statusScale", "names", "lightTypes", "lightTone", "listenStart", "brand", "scenePics", "haMenu", "hideFrom", "onlyRooms")
HIDEABLE = ("timers", "scenes", *HOUSE_LISTS)  # pages that can be kept from some people (admins always see them all)
_ROOM_ID = re.compile(r"[a-z0-9]{1,16}")
_SCENE_KEY = re.compile(r"[a-z0-9_.]{1,120}")
_HOME_ID = re.compile(r"h\d{1,3}")
SNAP_URL = "/api/ar_4c_dash/snap/{index}"


def _ids(v: Any) -> list[str]:
    if not isinstance(v, list):
        return []
    return [x for x in v if isinstance(x, str) and "." in x and len(x) < 255][:40]


def _text(v: Any, n: int = 200) -> str:
    return v.strip()[:n] if isinstance(v, str) else ""


def _room_id(v: Any, rooms: list[dict[str, Any]]) -> str:
    """A room's own id, kept when it's renamed or moved; a new one if it has none (never one used before)."""
    if isinstance(v, str) and _ROOM_ID.fullmatch(v) and not any(r["id"] == v for r in rooms):
        return v
    return secrets.token_hex(4)


def clean(cfg: Any) -> dict[str, Any]:
    """Keep only what the dash understands."""
    cfg = cfg if isinstance(cfg, dict) else {}
    rooms: list[dict[str, Any]] = []
    for r in (cfg.get("rooms") or [])[:MAX_ROOMS]:
        if not isinstance(r, dict):
            continue
        if r.get("whole"):
            # Whole House: everything from every room; it only has a name and a place in the order
            if not any(x.get("whole") for x in rooms):
                whole = {"id": _room_id(r.get("id"), rooms), "whole": True, "name": _text(r.get("name"), 40) or "Whole House"}
                if isinstance(r.get("listen"), bool):
                    whole["listen"] = r["listen"]
                if _ids(r.get("scenes")):
                    whole["scenes"] = _ids(r.get("scenes"))  # whole-house scenes: shown in every room
                rooms.append(whole)
            continue
        room: dict[str, Any] = {"id": _room_id(r.get("id"), rooms), "name": _text(r.get("name"), 40) or f"Room {len(rooms) + 1}"}
        if isinstance(r.get("listen"), bool):
            room["listen"] = r["listen"]  # Listen shows in this room
        sp = r.get("spotify")  # this room's Spotify speaker: chosen in Setup, "none", or found by name (left out)
        if sp == "none":
            room["spotify"] = "none"
        elif isinstance(sp, dict) and isinstance(sp.get("id"), str) and re.fullmatch(r"[A-Za-z0-9_-]{1,80}", sp["id"]):
            room["spotify"] = {"id": sp["id"], "name": _text(sp.get("name"), 60)}
        for k in ROOM_LISTS:
            room[k] = _ids(r.get(k))
        srcs = [_source(x) for x in (r.get("sources") or [])[:16] if isinstance(x, dict)]
        if any(srcs):
            room["sources"] = [x for x in srcs if x]
        if r.get("tvSense") == "none" or _ent(r.get("tvSense")):
            room["tvSense"] = r["tvSense"]  # what says whether the TV is on (tv.py); left out: worked out
        pw = _steps([{**r["tvPower"], "t": "on"}]) if isinstance(r.get("tvPower"), dict) else []
        if pw and pw[0].get("e"):  # the button that switches the room's TV on (and off), for every source
            room["tvPower"] = {k: pw[0][k] for k in ("t", "e", "v", "label", "offE", "offV", "keepOn") if k in pw[0]}
        for k, lo, hi in (("tvWarm", 0, 30), ("tvWatts", 1, 200)):
            if isinstance(r.get(k), (int, float)) and not isinstance(r[k], bool):
                room[k] = max(lo, min(hi, r[k]))
        if r.get("tvOffline") is False:
            room["tvOffline"] = False
        if r.get("tvDiscrete") is True:
            room["tvDiscrete"] = True
        if _power(r.get("watchPower")):
            room["watchPower"] = _power(r.get("watchPower"))
        if _text(r.get("image"), 500):
            room["image"] = _text(r.get("image"), 500)
        rooms.append(room)
    out: dict[str, Any] = {"rooms": rooms}
    for k in HOUSE_LISTS:
        out[k] = _ids(cfg.get(k))
    for k in ("houseImage", "weather"):
        if _text(cfg.get(k), 500):
            out[k] = _text(cfg.get(k), 500)
    types = cfg.get("lightTypes")
    if isinstance(types, dict):
        out["lightTypes"] = {e: t for e, t in types.items() if isinstance(e, str) and t in ("lamp", "edison", "downlight", "bulb")}
    if cfg.get("lightTone") in ("warm", "soft", "neutral", "cool", "daylight"):
        out["lightTone"] = cfg["lightTone"]
    if cfg.get("listenStart") in ("ma", "spotify"):
        out["listenStart"] = cfg["listenStart"]
    icons = cfg.get("icons")
    if isinstance(icons, dict):
        out["icons"] = {k: v for k, v in icons.items() if k in ICON_KEYS and _icon(v)}
    solar = cfg.get("solar")
    if isinstance(solar, dict) and solar.get("mode") in SOLAR_MODES:
        so: dict[str, Any] = {"mode": solar["mode"], "e": {k: v for k, v in (solar.get("e") or {}).items() if k in SOLAR_KEYS and _ent(v)}}
        if solar.get("preset") in INVERTERS:
            so["preset"] = solar["preset"]
        for k in ("invGrid", "invBat", "invOnline"):
            if solar.get(k):
                so[k] = True
        out["solar"] = so
    stat = cfg.get("status")
    if isinstance(stat, dict):
        # top right of the home screen: temperature, sunrise / sunset, motion
        out["status"] = {"sun": bool(stat.get("sun")), "motion": bool(stat.get("motion"))}
        if _ent(stat.get("temp")):
            out["status"]["temp"] = stat["temp"]
    try:
        if 1 <= float(cfg.get("statusScale", 0)) <= 1.5:
            out["statusScale"] = round(float(cfg["statusScale"]), 2)  # size of the top-right items
    except (TypeError, ValueError):
        pass
    if cfg.get("look") in ("rings", "bare"):
        out["look"] = cfg["look"]  # Rings or Icons only, for every phone
    if cfg.get("haMenu") is False:
        out["haMenu"] = False  # the Home Assistant menu button hidden (hold the strip top left instead)
    brand = cfg.get("brand")
    if isinstance(brand, dict):
        # the installer's own logo, bottom right of the home screen (every phone, every home)
        src = _text(brand.get("src"), 300)
        b: dict[str, Any] = {"on": bool(brand.get("on")) and bool(src), "size": brand.get("size") if brand.get("size") in ("s", "m", "l") else "s"}
        if brand.get("tone") == "white":
            b["tone"] = "white"  # a dark logo shown white, so it reads on the dark dash
        if src.startswith(UPLOADS["logo"][0] + "/"):
            b["src"] = src
        else:
            b["on"] = False
        out["brand"] = b
    # Utilities: the section each one is in, and the page design (plain buttons, or one of the 3D ones)
    ug = cfg.get("utilGroups")
    if isinstance(ug, dict):
        groups = {e: g for e, g in ug.items() if e in out.get("utilities", []) and g in UTIL_SECTIONS}
        if groups:
            out["utilGroups"] = groups
    if cfg.get("utilPage") in UTIL_PAGES:
        out["utilPage"] = cfg["utilPage"]
    if cfg.get("utilRooms") is True:
        out["utilRooms"] = True  # Utilities in every room, not only on Whole House
    hf = cfg.get("hideFrom")
    if isinstance(hf, dict):
        hf = {k: _users(hf.get(k)) for k in HIDEABLE if _users(hf.get(k))}
        if hf:
            out["hideFrom"] = hf
    gs = cfg.get("garageSensors")
    if isinstance(gs, dict):
        out["garageSensors"] = {d: e for d, e in gs.items() if d in out.get("garage", []) and _ent(e)}
    gy = cfg.get("geysers")
    if isinstance(gy, dict):
        # a geyser's thermostat ("set") and water temperature ("temp")
        got = {u: {k: v[k] for k in ("set", "temp") if _ent(v.get(k))} for u, v in gy.items() if u in out.get("utilities", []) and isinstance(v, dict)}
        out["geysers"] = {u: v for u, v in got.items() if v}
    people = cfg.get("people")
    if isinstance(people, dict):
        out["people"] = {"on": bool(people.get("on")), "list": _ids(people.get("list"))}
    names = cfg.get("names")
    if isinstance(names, dict):
        out["names"] = {e: _text(n, 40) for e, n in list(names.items())[:500] if _ent(e) and _text(n, 40)}
    pics = cfg.get("scenePics")
    if isinstance(pics, dict):
        pics = {k: v for k, v in list(pics.items())[:300] if isinstance(k, str) and _SCENE_KEY.fullmatch(k) and _scene_pic(v)}
        if pics:
            out["scenePics"] = pics
    rtsp = []
    for c in (cfg.get("rtsp") or [])[:12]:
        if isinstance(c, dict) and _text(c.get("url"), 1000).lower().startswith(("rtsp://", "rtsps://", "http://", "https://")):
            rtsp.append({"name": _text(c.get("name"), 40) or f"Camera {len(rtsp) + 1}", "url": _text(c.get("url"), 1000)})
    if rtsp:
        out["rtsp"] = rtsp
    return out


def _users(v: Any) -> list[str]:
    if not isinstance(v, list):
        return []
    return [u for u in v if isinstance(u, str) and 0 < len(u) < 80][:50]


def home_part(cfg: dict[str, Any]) -> dict[str, Any]:
    """The keys of a cleaned config that belong to one home."""
    return {k: v for k, v in cfg.items() if k not in GLOBAL_KEYS and k not in ("homes", "homeName", "homeUsers")}


def clean_all(cfg: Any) -> dict[str, Any]:
    """The whole stored config: the first home and the shared keys at the top, more homes in ``homes``."""
    cfg = cfg if isinstance(cfg, dict) else {}
    out = clean(cfg)
    if _text(cfg.get("homeName"), 40):
        out["homeName"] = _text(cfg.get("homeName"), 40)
    if _users(cfg.get("homeUsers")):
        out["homeUsers"] = _users(cfg.get("homeUsers"))
    homes: list[dict[str, Any]] = []
    seen = {FIRST_HOME}
    for h in (cfg.get("homes") or [])[: MAX_HOMES - 1]:
        if not isinstance(h, dict):
            continue
        hid = h.get("id") if isinstance(h.get("id"), str) and _HOME_ID.fullmatch(h["id"]) else None
        if hid is None or hid in seen:
            n = 2
            while f"h{n}" in seen:
                n += 1
            hid = f"h{n}"
        seen.add(hid)
        home = {"id": hid, "name": _text(h.get("name"), 40) or f"Home {len(homes) + 2}", **home_part(clean(h))}
        if _users(h.get("users")):
            home["users"] = _users(h.get("users"))
        homes.append(home)
    if homes:
        out["homes"] = homes
    only = _only_rooms(cfg.get("onlyRooms"), out)
    if only:
        out["onlyRooms"] = only
    return out


def _only_rooms(v: Any, cfg: dict[str, Any]) -> dict[str, dict[str, list[str]]]:
    """{user: {home: [room ids]}}: the only rooms someone sees in a home. Homes and rooms that are gone
    are left out; if none are left the list stays, empty, so they never get all the rooms by accident."""
    ids = {FIRST_HOME: [r["id"] for r in cfg["rooms"]], **{h["id"]: [r["id"] for r in h["rooms"]] for h in cfg.get("homes", [])}}
    out: dict[str, dict[str, list[str]]] = {}
    for user, homes in list(v.items())[:200] if isinstance(v, dict) else ():
        if not (isinstance(user, str) and 0 < len(user) < 80 and isinstance(homes, dict)):
            continue
        got = {hid: [i for i in ids[hid] if i in rooms] for hid, rooms in homes.items() if hid in ids and isinstance(rooms, list)}
        if got:
            out[user] = got
    return out


def all_homes(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Every home as {id, name, users, conf}; conf is what a single-home dash used to get."""
    shared = {k: cfg[k] for k in GLOBAL_KEYS if k in cfg}
    first = {"id": FIRST_HOME, "name": cfg.get("homeName") or "Home", "users": cfg.get("homeUsers", []), "conf": {**home_part(cfg), **shared}}
    out = [first]
    for h in cfg.get("homes", []):
        out.append({"id": h["id"], "name": h["name"], "users": h.get("users", []), "conf": {**home_part({k: v for k, v in h.items() if k not in ("id", "name", "users")}), **shared}})
    return out


def may_use(home: dict[str, Any], user: Any) -> bool:
    """Admins see every home; others the homes with no users chosen, or that list them."""
    if user is None:
        return False
    return bool(user.is_admin or not home["users"] or user.id in home["users"])


def home_conf(cfg: dict[str, Any], hid: str, user: Any, full: bool = False) -> dict[str, Any] | None:
    """One home's config, if this user may use it: only the rooms and pages they see (full: all of it)."""
    for h in all_homes(cfg):
        if h["id"] == hid:
            if not may_use(h, user):
                return None
            return h["conf"] if full else _seen(cfg, hid, h["conf"], user)
    return None


def _ent(v: Any) -> str | None:
    return v if isinstance(v, str) and "." in v and len(v) < 255 else None


def _remote(rem: Any, names: Any) -> dict[str, Any] | None:
    """A source's remote, or its IR volume buttons."""
    if not isinstance(rem, dict) or not _ent(rem.get("e")):
        return None
    out: dict[str, Any] = {"e": rem["e"], "kind": rem.get("kind") if rem.get("kind") in watch.KEYS else "appletv"}
    if isinstance(rem.get("keys"), dict):
        out["keys"] = {k: _text(v, 4000) for k, v in rem["keys"].items() if k in names and _text(v, 4000)}  # a raw IR code is long
    if _text(rem.get("name"), 60):
        out["name"] = _text(rem.get("name"), 60)  # the device picked for it
    if _text(rem.get("dev"), 200):
        out["dev"] = _text(rem.get("dev"), 200)  # an IR remote: the learned device its keys are for
    return out


def _source(s: dict[str, Any]) -> dict[str, Any] | None:
    """One Watch source (the same format as AR NSPanel Pro's)."""
    sid = _text(s.get("id"), 60)
    if not sid:
        return None
    out: dict[str, Any] = {"id": sid, "name": _text(s.get("name"), 40) or "Source"}
    logo = s.get("logo")
    if isinstance(logo, dict) and _text(logo.get("src"), 500):
        out["logo"] = {"src": _text(logo.get("src"), 500)}
    if s.get("hideName"):
        out["hideName"] = True
    if s.get("noTv") is True:
        out["noTv"] = True  # doesn't need the TV (music, radio)
    out["steps"] = _steps(s.get("steps"))
    if _steps(s.get("exit")):
        out["exit"] = _steps(s.get("exit"))  # run when leaving the source (another source, TV off)
    if _remote(s.get("remote"), watch.REMOTE_NAMES):
        out["remote"] = _remote(s.get("remote"), watch.REMOTE_NAMES)
    if s.get("keypad") is False:
        out["keypad"] = False  # no number keypad on this source's remote
    # volume: the device's own command, or IR buttons (unset: worked out, watch.py)
    if s.get("volBy") in ("ir", "device"):
        out["volBy"] = s["volBy"]
    if _remote(s.get("volir"), watch.VOL_KEYS):
        out["volir"] = _remote(s.get("volir"), watch.VOL_KEYS)
    for k in ("player", "volume"):
        if _ent(s.get(k)):
            out[k] = s[k]
    if _power(s.get("power")):
        out["power"] = _power(s.get("power"))  # what TV off / changing source switches off
    return out


def _power(v: Any) -> dict[str, Any]:
    """A room's Watch power toggles: {device: {"tv": bool, "sw": bool}}."""
    out: dict[str, Any] = {}
    for e, p in (v.items() if isinstance(v, dict) else []):
        if _ent(e) and isinstance(p, dict):
            x = {k: p[k] for k in ("tv", "sw") if isinstance(p.get(k), bool)}
            if x:
                out[e] = x
        if len(out) >= 60:
            break
    return out


def _steps(lst: Any) -> list[dict[str, Any]]:
    """Watch steps (start-up steps or leaving steps)."""
    steps = []
    for st in (lst if isinstance(lst, list) else [])[:24]:
        if not isinstance(st, dict) or st.get("t") not in watch.STEP_TYPES:
            continue
        x: dict[str, Any] = {"t": st["t"]}
        for k in ("e", "offE", "via", "chk"):  # chk: "Check first" TV / plug / sensor
            if _ent(st.get(k)):
                x[k] = st[k]
        for k in ("v", "offV", "label"):
            if _text(st.get(k), 200):
                x[k] = _text(st.get(k), 200)
        if isinstance(st.get("s"), (int, float)):
            x["s"] = max(0, min(30, float(st["s"])))
        if st.get("off") is False:
            x["off"] = False
        if st.get("keepOn") is True:
            x["keepOn"] = True  # a TV that TV off leaves on
        if isinstance(st.get("tv"), bool):
            x["tv"] = st["tv"]  # a power button: the TV's, or another device's (left out: worked out)
        # "Send on" switches (From TV off / Change source) for starting and leaving steps
        w = st.get("when")
        if isinstance(w, dict):
            when = {k: w[k] for k in ("tv", "sw") if isinstance(w.get(k), bool)}
            if when:
                x["when"] = when
        if st["t"] == "vol":
            x["m"] = st.get("m") if st.get("m") in watch.VOL_MODES else "set"
            if isinstance(st.get("n"), (int, float)) and not isinstance(st.get("n"), bool):
                x["n"] = max(0, min(100, int(st["n"])))
        if st["t"] == "action" and isinstance(st.get("d"), dict):
            x["d"] = {str(k)[:40]: v for k, v in list(st["d"].items())[:10] if isinstance(v, (str, int, float, bool))}
        steps.append(x)
    return steps


def _scene_pic(v: Any) -> bool:
    """A scene's picture: one that comes with the dash, or a photo uploaded on the dash."""
    if not isinstance(v, str):
        return False
    if v.startswith("pic:"):
        return v[4:] in SCENE_PICS
    return bool(re.fullmatch(re.escape(UPLOADS["scene"][0]) + r"/[0-9a-f]{12}\.(png|jpg)", v))


def _icon(v: Any) -> bool:
    return isinstance(v, str) and len(v) < 300 and (v == "line" or v.startswith(("lib:", "media:", UPLOADS["icon"][0] + "/")))


def _hide_rtsp(conf: dict[str, Any], admin: bool) -> dict[str, Any]:
    """No RTSP addresses (passwords) unless admin."""
    if admin or not conf.get("rtsp"):
        return conf
    return {**conf, "rtsp": [{"name": c["name"]} for c in conf["rtsp"]]}


def hidden(cfg: dict[str, Any], user: Any) -> list[str]:
    """The pages kept from this person (from HIDEABLE). Never from an admin."""
    if user is None or user.is_admin:
        return []
    return [k for k in HIDEABLE if user.id in cfg.get("hideFrom", {}).get(k, [])]


def room_hidden(conf: dict[str, Any], i: int) -> bool:
    """Is room number ``i`` kept from the person this config is for?"""
    rooms = conf.get("rooms", [])
    return 0 <= i < len(rooms) and bool(rooms[i].get("hid"))


def _seen(cfg: dict[str, Any], hid: str, conf: dict[str, Any], user: Any) -> dict[str, Any]:
    """A home's config with only the rooms and pages this person sees; only admins get the lists of people."""
    conf = {k: v for k, v in conf.items() if k not in ("hideFrom", "onlyRooms")}
    if user is None or user.is_admin:
        return conf
    hide = set(hidden(cfg, user))
    only = cfg.get("onlyRooms", {}).get(user.id, {}).get(hid)
    if only is not None:
        rooms = conf.get("rooms", [])
        conf["rooms"] = [r if r["id"] in only else {"hid": True, **({"whole": True} if r.get("whole") else {})} for r in rooms]
        if any(r.get("whole") and r["id"] not in only for r in rooms):
            # these are on Whole House (Utilities can be in every room): without it, they go too
            hide.add("garage")
            if not conf.get("utilRooms"):
                hide.add("utilities")
    if "scenes" in hide:
        conf["rooms"] = [{k: v for k, v in r.items() if k != "scenes"} for r in conf.get("rooms", [])]
    for page, keys in (("cameras", ("rtsp",)), ("security", ()), ("garage", ("garageSensors",)), ("utilities", ("solar", "geysers", "utilGroups"))):
        if page in hide:
            conf[page] = []
            for k in keys:
                conf.pop(k, None)
    return conf


def _entities(conf: dict[str, Any]) -> set[str]:
    """Every device in a home's rooms and pages."""
    return {e for r in conf.get("rooms", []) for k in ROOM_LISTS for e in r.get(k, [])} | {e for k in HOUSE_LISTS for e in conf.get(k, [])}


def kept_entities(cfg: dict[str, Any], user: Any) -> set[str]:
    """Devices that are only in rooms or pages this person doesn't see."""
    if user is None or user.is_admin or not (hidden(cfg, user) or cfg.get("onlyRooms", {}).get(user.id)):
        return set()
    every: set[str] = set()
    seen: set[str] = set()
    for h in all_homes(cfg):
        every |= _entities(h["conf"])
        if may_use(h, user):
            seen |= _entities(_seen(cfg, h["id"], h["conf"], user))
    return every - seen


def for_user(cfg: dict[str, Any], user: Any) -> dict[str, Any]:
    """What a phone is sent: the shared keys, and the homes this user may use."""
    admin = bool(user and user.is_admin)
    kept = kept_entities(cfg, user)
    if kept:  # not the names of devices they don't see either
        cfg = {**cfg, **{k: {e: v for e, v in cfg[k].items() if e not in kept} for k in ("names", "lightTypes") if k in cfg}}
    out: dict[str, Any] = {k: cfg[k] for k in GLOBAL_KEYS if k in cfg and (admin or k not in ("hideFrom", "onlyRooms"))}
    hide = hidden(cfg, user)
    if hide:
        out["hide"] = hide
    homes = []
    for h in all_homes(cfg):
        if not may_use(h, user):
            continue
        one = {"id": h["id"], "name": h["name"], "conf": _seen(cfg, h["id"], _hide_rtsp(h["conf"], admin), user)}
        if admin:
            one["users"] = h["users"]
        homes.append(one)
    out["homes"] = homes
    return out


def _rtsp_urls(cfg: dict[str, Any]) -> set[str]:
    return {c["url"] for h in all_homes(cfg) for c in h["conf"].get("rtsp", [])}


async def _store_and_tell(hass: HomeAssistant, cfg: dict[str, Any]) -> dict[str, Any]:
    st = await async_store(hass)
    old = _rtsp_urls(st["config"])
    st["config"] = cfg
    await st["store"].async_save(cfg)
    gone = old - _rtsp_urls(cfg)
    for url in gone:  # a removed or changed camera: stop its stream
        s = st["streams"].pop(url, None)
        if s:
            hass.async_create_task(s.stop())
        hass.async_create_task(live.remove_stream(hass, url))
    async_dispatcher_send(hass, SIGNAL)
    return cfg


async def async_store(hass: HomeAssistant) -> dict[str, Any]:
    st = hass.data.get(_DATA)
    if st is None:
        store = Store(hass, STORE_VERSION, STORE_KEY)
        st = hass.data[_DATA] = {"store": store, "config": clean_all(await store.async_load() or {}), "streams": {}}
    return st


async def _rtsp_cam(hass: HomeAssistant, index: int, home: str, user: Any) -> dict[str, Any]:
    """RTSP camera number ``index`` of a home ({name, url}), if this user may use that home."""
    st = await async_store(hass)
    conf = home_conf(st["config"], home, user)
    if conf is None:
        raise HomeAssistantError("No such camera")
    cams = conf.get("rtsp", [])
    if not 0 <= index < len(cams):
        raise HomeAssistantError("No such camera")
    return cams[index]


async def rtsp_url(hass: HomeAssistant, index: int, home: str, user: Any) -> str:
    """The RTSP address of camera number ``index`` (stays in Home Assistant)."""
    return (await _rtsp_cam(hass, index, home, user))["url"]


async def _rtsp_stream(hass: HomeAssistant, index: int, home: str = FIRST_HOME, user: Any = None) -> Any:
    """Home Assistant's stream for RTSP camera number ``index`` of a home (made once, kept)."""
    st = await async_store(hass)
    cam = await _rtsp_cam(hass, index, home, user)
    url = cam["url"]
    stream = st["streams"].get(url)
    if stream is None:
        from homeassistant.components.stream import HLS_PROVIDER, create_stream  # noqa: PLC0415

        try:
            from homeassistant.components.camera.prefs import DynamicStreamSettings  # noqa: PLC0415
        except ImportError:  # older Home Assistant
            from homeassistant.components.camera import DynamicStreamSettings  # type: ignore[attr-defined] # noqa: PLC0415
        if "stream" not in hass.config.components:
            raise HomeAssistantError("Home Assistant's Stream integration isn't running (it comes with default_config).")
        stream = create_stream(hass, url, {"rtsp_transport": "tcp"}, DynamicStreamSettings(), stream_label=f"4C Dash {cam['name']}")
        stream.add_provider(HLS_PROVIDER)
        st["streams"][url] = stream
    return stream


class SnapView(HomeAssistantView):
    """A still picture of RTSP camera number ``index`` (logged-in users)."""

    url = "/api/ar_4c_dash/snap/{index}"
    name = "api:ar_4c_dash:snap"
    requires_auth = True

    async def get(self, request: web.Request, index: str) -> web.Response:
        hass: HomeAssistant = request.app["hass"]
        home = request.query.get("home", FIRST_HOME)
        user = request.get("hass_user")
        img = None
        try:
            url = await rtsp_url(hass, int(index), home, user)
        except Exception:  # noqa: BLE001 - no such camera, or not this user's home
            return web.Response(status=404)
        # go2rtc first: quick, and no second connection to the camera (many allow only 2-4)
        img = await live.snapshot(hass, url)
        if not img:
            try:
                stream = await _rtsp_stream(hass, int(index), home, user)
                img = await stream.async_get_image(width=800)
            except Exception:  # noqa: BLE001 - the camera is off or unreachable
                img = None
        if not img:
            return web.Response(status=503)
        return web.Response(body=img, content_type="image/jpeg", headers={"Cache-Control": "no-store"})


@callback
def async_setup(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_config)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_save)
    websocket_api.async_register_command(hass, ws_set_icon)
    websocket_api.async_register_command(hass, ws_set_names)
    websocket_api.async_register_command(hass, ws_set_access)
    websocket_api.async_register_command(hass, ws_set_scene_pic)
    websocket_api.async_register_command(hass, ws_set_look)
    websocket_api.async_register_command(hass, ws_set_brand)
    websocket_api.async_register_command(hass, ws_logo)
    websocket_api.async_register_command(hass, ws_stream)
    websocket_api.async_register_command(hass, ws_live)
    websocket_api.async_register_command(hass, ws_watch)
    websocket_api.async_register_command(hass, ws_watch_keys)
    websocket_api.async_register_command(hass, ws_watch_subscribe)
    websocket_api.async_register_command(hass, ws_listen)
    websocket_api.async_register_command(hass, ws_step_options)
    websocket_api.async_register_command(hass, ws_homes)
    websocket_api.async_register_command(hass, ws_users)
    routines.async_setup(hass)
    hass.http.register_view(SnapView)
    hass.http.register_view(live.LiveView)
    hass.http.register_view(live.MjpegView)


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/config"})
@websocket_api.async_response
async def ws_config(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    st = await async_store(hass)
    admin = bool(connection.user and connection.user.is_admin)
    connection.send_result(msg["id"], {"config": for_user(st["config"], connection.user), "admin": admin, "version": VERSION})


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/subscribe"})
@websocket_api.async_response
async def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    admin = bool(connection.user and connection.user.is_admin)

    @callback
    def send() -> None:
        st = hass.data[_DATA]
        connection.send_message(websocket_api.event_message(msg["id"], {"config": for_user(st["config"], connection.user), "admin": admin, "version": VERSION}))

    await async_store(hass)
    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL, send)
    connection.send_result(msg["id"])
    send()


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/save", vol.Required("config"): dict, vol.Optional("home", default=FIRST_HOME): str})
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Save one home's setup (the Setup page edits the home that's open)."""
    st = await async_store(hass)
    old = st["config"]
    new = dict(msg["config"])
    # rooms without an id (copied from a panel again): a room of the same name is still that room
    was = {r["name"]: r["id"] for h in all_homes(old) if h["id"] == msg["home"] for r in reversed(h["conf"].get("rooms", []))}
    if isinstance(new.get("rooms"), list):
        used = {r.get("id") for r in new["rooms"] if isinstance(r, dict)}
        rooms = []
        for r in new["rooms"]:
            if isinstance(r, dict) and not r.get("id"):
                rid = was.get(_text(r.get("name"), 40))
                if rid and rid not in used:
                    used.add(rid)
                    r = {**r, "id": rid}
            rooms.append(r)
        new["rooms"] = rooms
    got = clean(new)
    part = home_part(got)
    cfg = {k: v for k, v in old.items() if k in ("homes", "homeName", "homeUsers") or k in GLOBAL_KEYS}
    # light types / tone / Listen start come from Setup; icons, names and look stay the newest from the store
    for k in ("lightTypes", "lightTone", "listenStart"):
        cfg.pop(k, None)
        if k in got:
            cfg[k] = got[k]
    if msg["home"] == FIRST_HOME:
        cfg.update(part)
    else:
        homes = [dict(h) for h in old.get("homes", [])]
        for i, h in enumerate(homes):
            if h["id"] == msg["home"]:
                homes[i] = {"id": h["id"], "name": h["name"], **({"users": h["users"]} if h.get("users") else {}), **part}
                break
        else:
            connection.send_error(msg["id"], "not_found", "That home is gone")
            return
        cfg["homes"] = homes
        cfg.update(home_part(old))
    cfg = await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"config": for_user(cfg, connection.user)})


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/homes",
    vol.Required("op"): vol.In(("add", "rename", "delete", "users")),
    vol.Optional("home"): str,
    vol.Optional("name"): str,
    vol.Optional("users"): [str],
})
@websocket_api.async_response
async def ws_homes(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Add, rename or remove a home, or choose who may use it. The first home can't be removed."""
    st = await async_store(hass)
    cfg = dict(st["config"])
    homes = [dict(h) for h in cfg.get("homes", [])]
    op, hid = msg["op"], msg.get("home", FIRST_HOME)
    name = _text(msg.get("name"), 40)
    new_id = None
    if op == "add":
        if len(homes) + 1 >= MAX_HOMES:
            connection.send_error(msg["id"], "too_many", f"At most {MAX_HOMES} homes")
            return
        used = {FIRST_HOME, *(h["id"] for h in homes)}
        n = 2
        while f"h{n}" in used:
            n += 1
        new_id = f"h{n}"
        homes.append({"id": new_id, "name": name or f"Home {len(homes) + 2}", "rooms": []})
        if not cfg.get("homeName"):
            cfg["homeName"] = "Main house"
    elif hid == FIRST_HOME:
        if op == "delete":
            connection.send_error(msg["id"], "first_home", "The first home can be renamed but not removed")
            return
        if op == "rename":
            cfg["homeName"] = name or "Home"
        else:
            cfg["homeUsers"] = _users(msg.get("users"))
    else:
        hit = next((h for h in homes if h["id"] == hid), None)
        if hit is None:
            connection.send_error(msg["id"], "not_found", "That home is gone")
            return
        if op == "delete":
            homes.remove(hit)
            await routines.async_remove_home(hass, hid)
        elif op == "rename":
            hit["name"] = name or hit["name"]
        else:
            hit["users"] = _users(msg.get("users"))
    cfg["homes"] = homes
    cfg = await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"config": for_user(cfg, connection.user), "home": new_id})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/users"})
@websocket_api.async_response
async def ws_users(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The people who can log in (not Home Assistant's own system users)."""
    users = await hass.auth.async_get_users()
    connection.send_result(msg["id"], [
        {"id": u.id, "name": u.name or "User", "admin": u.is_admin}
        for u in users
        if not u.system_generated and u.is_active
    ])


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/set_icon", vol.Required("key"): vol.In(ICON_KEYS), vol.Optional("value"): vol.Any(str, None)})
@websocket_api.async_response
async def ws_set_icon(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    st = await async_store(hass)
    cfg = dict(st["config"])
    icons = dict(cfg.get("icons", {}))
    v = msg.get("value")
    if v and _icon(v):
        icons[msg["key"]] = v
    else:
        icons.pop(msg["key"], None)
    cfg["icons"] = icons
    await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"icons": icons})


@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/set_look",
    vol.Optional("look"): vol.In(("rings", "bare")),
    vol.Optional("scale"): vol.All(vol.Coerce(float), vol.Range(min=1, max=1.5)),
    vol.Optional("menu"): bool,
})
@websocket_api.async_response
async def ws_set_look(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Rings or Icons only on the home buttons, and the size of the top-right items, for every phone."""
    st = await async_store(hass)
    cfg = dict(st["config"])
    if "look" in msg:
        cfg["look"] = msg["look"]
    if "scale" in msg:
        cfg["statusScale"] = msg["scale"]
    if "menu" in msg:
        cfg["haMenu"] = msg["menu"]
    await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"])


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/set_brand",
    vol.Optional("on"): bool,
    vol.Optional("src"): vol.Any(str, None),
    vol.Optional("size"): vol.In(("s", "m", "l")),
    vol.Optional("tone"): vol.In(("as", "white")),
})
@websocket_api.async_response
async def ws_set_brand(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Show or hide the installer's logo on every phone, change it, or its size."""
    st = await async_store(hass)
    cfg = dict(st["config"])
    b = dict(cfg.get("brand") or {})
    for k in ("on", "size", "tone"):
        if k in msg:
            b[k] = msg[k]
    if "src" in msg:
        if msg["src"]:
            b["src"] = msg["src"]
        else:
            b.pop("src", None)
            b["on"] = False
    cfg["brand"] = b
    cfg = await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"brand": cfg.get("brand", {})})


def _reorder(cfg: dict[str, Any], hid: str, order: list[dict[str, Any]]) -> bool:
    """Put rooms' lights in a new order (the same lights, nothing added or removed). False if a room has changed."""
    home = cfg if hid == FIRST_HOME else next((h for h in cfg.get("homes", []) if h["id"] == hid), None)
    if home is None:
        return False
    rooms = [dict(r) for r in home.get("rooms", [])]
    for o in order:
        i, lights = o["room"], o["lights"]
        if not 0 <= i < len(rooms) or sorted(lights) != sorted(rooms[i].get("lights", [])):
            return False
        rooms[i]["lights"] = list(lights)
    if hid == FIRST_HOME:
        cfg["rooms"] = rooms
    else:
        cfg["homes"] = [{**h, "rooms": rooms} if h["id"] == hid else h for h in cfg["homes"]]
    return True


@websocket_api.require_admin
@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/set_access",
    vol.Required("user"): str,
    vol.Required("what"): vol.In((*HIDEABLE, "rooms")),
    vol.Optional("show", default=True): bool,
    vol.Optional("home", default=FIRST_HOME): str,
    vol.Optional("rooms"): vol.Any([str], None),
})
@websocket_api.async_response
async def ws_set_access(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Keep a page from someone, or let them see it again. what "rooms": the ids of the only rooms they
    see in a home, or none given: all of them."""
    st = await async_store(hass)
    cfg = dict(st["config"])
    if msg["what"] == "rooms":
        home = next((h for h in all_homes(cfg) if h["id"] == msg["home"]), None)
        if home is None:
            connection.send_error(msg["id"], "not_found", "That home is gone")
            return
        ids, want = [r["id"] for r in home["conf"].get("rooms", [])], msg.get("rooms")
        if want is not None and not any(i in ids for i in want):
            connection.send_error(msg["id"], "invalid", "Choose at least one room")
            return
        only = {u: dict(h) for u, h in cfg.get("onlyRooms", {}).items()}
        mine = only.setdefault(msg["user"], {})
        if want is None:
            mine.pop(msg["home"], None)
        else:
            mine[msg["home"]] = want
        cfg["onlyRooms"] = only
        cfg = await _store_and_tell(hass, clean_all(cfg))
        connection.send_result(msg["id"], {"config": for_user(cfg, connection.user)})
        return
    hf = {k: list(v) for k, v in cfg.get("hideFrom", {}).items()}
    who = [u for u in hf.get(msg["what"], []) if u != msg["user"]]
    if not msg["show"]:
        who.append(msg["user"])
    hf[msg["what"]] = who
    cfg["hideFrom"] = hf
    cfg = await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"config": for_user(cfg, connection.user)})


@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/set_names",
    vol.Required("names"): dict,
    vol.Optional("order"): [{vol.Required("room"): int, vol.Required("lights"): [str]}],
    vol.Optional("home", default=FIRST_HOME): str,
})
@websocket_api.async_response
async def ws_set_names(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Rename lights on the dash (an empty name goes back to Home Assistant's), and move them up or down in their room."""
    st = await async_store(hass)
    cfg = dict(st["config"])
    kept = kept_entities(cfg, connection.user)
    if msg.get("order"):
        conf = home_conf(cfg, msg["home"], connection.user)
        if conf is None or any(room_hidden(conf, o["room"]) for o in msg["order"]):
            connection.send_error(msg["id"], "unauthorized", "You can't use that home or room")
            return
        if not _reorder(cfg, msg["home"], msg["order"]):
            connection.send_error(msg["id"], "changed", "The lights in this room were just changed: try again")
            return
    names = dict(cfg.get("names", {}))
    for e, n in list(msg["names"].items())[:200]:
        n = _text(n, 40)
        if not _ent(e) or e in kept:
            continue
        if n:
            names[e] = n
        else:
            names.pop(e, None)
    cfg["names"] = names
    cfg = await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"names": {e: n for e, n in cfg.get("names", {}).items() if e not in kept}})


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/set_scene_pic", vol.Required("key"): str, vol.Optional("value"): vol.Any(str, None)})
@websocket_api.async_response
async def ws_set_scene_pic(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A scene's picture on the Scenes page, for every phone (no value: back to the usual one)."""
    key = msg["key"]
    if "scenes" in hidden((await async_store(hass))["config"], connection.user):
        connection.send_error(msg["id"], "unauthorized", "Scenes aren't set up for you")
        return
    if not _SCENE_KEY.fullmatch(key):
        connection.send_error(msg["id"], "invalid", "That isn't a scene")
        return
    v = msg.get("value")
    if v and not _scene_pic(v):
        connection.send_error(msg["id"], "invalid", "That picture can't be used")
        return
    st = await async_store(hass)
    cfg = dict(st["config"])
    pics = dict(cfg.get("scenePics", {}))
    if v:
        pics[key] = v
    else:
        pics.pop(key, None)
    cfg["scenePics"] = pics
    cfg = await _store_and_tell(hass, clean_all(cfg))
    connection.send_result(msg["id"], {"scenePics": cfg.get("scenePics", {})})


@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/logo",
    vol.Required("op"): vol.In(("list", "upload", "delete")),
    vol.Optional("kind", default="logo"): vol.In(tuple(UPLOADS)),
    vol.Optional("data"): str,
    vol.Optional("url"): str,
})
@websocket_api.async_response
async def ws_logo(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Pictures uploaded on the dash: Watch logos (admins), home-button icons and
    backgrounds (anyone, like changing an icon). The phone takes the background
    off logos and icons and shrinks photos before sending them."""
    kind = msg["kind"]
    if kind == "logo" and not connection.user.is_admin:
        connection.send_error(msg["id"], "unauthorized", "Only admins can change Watch logos")
        return
    url, sub = UPLOADS[kind]
    folder = Path(hass.config.path(sub))
    pat = re.compile(r"[0-9a-f]{12}\.(png|jpg)")

    def run() -> Any:
        folder.mkdir(parents=True, exist_ok=True)
        if msg["op"] == "upload":
            data = base64.b64decode(msg.get("data", "").split(",")[-1], validate=True)
            if data.startswith(b"\x89PNG\r\n\x1a\n"):
                ext = "png"
            elif data.startswith(b"\xff\xd8\xff"):
                ext = "jpg"
            else:
                raise ValueError("That isn't a picture")
            if len(data) > 6_000_000:
                raise ValueError("That picture is too big")
            name = hashlib.sha1(data).hexdigest()[:12] + "." + ext
            (folder / name).write_bytes(data)
            return {"url": f"{url}/{name}"}
        if msg["op"] == "delete":
            name = Path(msg.get("url", "")).name
            if pat.fullmatch(name):
                (folder / name).unlink(missing_ok=True)
        files = sorted((f for f in folder.iterdir() if pat.fullmatch(f.name)), key=lambda f: f.stat().st_mtime, reverse=True)
        return {"logos": [f"{url}/{f.name}" for f in files]}

    try:
        connection.send_result(msg["id"], await hass.async_add_executor_job(run))
    except (ValueError, binascii.Error, OSError) as err:
        connection.send_error(msg["id"], "upload", str(err) or "Couldn't save the picture")


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/stream", vol.Required("index"): int, vol.Optional("home", default=FIRST_HOME): str})
@websocket_api.async_response
async def ws_stream(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    from homeassistant.components.stream import HLS_PROVIDER  # noqa: PLC0415

    try:
        stream = await _rtsp_stream(hass, msg["index"], msg["home"], connection.user)
        await stream.start()
        connection.send_result(msg["id"], {"url": stream.endpoint_url(HLS_PROVIDER)})
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "stream", str(err) or "The camera can't be streamed")


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/live", vol.Required("index"): int, vol.Optional("home", default=FIRST_HOME): str})
@websocket_api.async_response
async def ws_live(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Where the phone opens an RTSP camera's go2rtc WebSocket (it signs the path itself)."""
    try:
        url = await rtsp_url(hass, msg["index"], msg["home"], connection.user)
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "stream", str(err) or "No such camera")
        return
    if not await live.ensure_stream(hass, url):
        connection.send_error(msg["id"], "no_go2rtc", "go2rtc isn't running")
        return
    connection.send_result(msg["id"], {"path": f"/api/ar_4c_dash/live/{msg['index']}?home={msg['home']}", "mjpeg": f"/api/ar_4c_dash/mjpeg/{msg['index']}?home={msg['home']}", "name": live.stream_name(url)})


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/watch", vol.Required("action"): vol.In(("start", "key", "vol", "mute", "fix", "off")), vol.Required("room"): int, vol.Optional("src"): str, vol.Optional("k"): str, vol.Optional("d"): int, vol.Optional("home", default=FIRST_HOME): str})
@websocket_api.async_response
async def ws_watch(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    st = await async_store(hass)
    conf = home_conf(st["config"], msg["home"], connection.user)
    if conf is None:
        connection.send_error(msg["id"], "unauthorized", "You can't use that home")
        return
    if room_hidden(conf, msg["room"]):
        connection.send_error(msg["id"], "unauthorized", "You can't use that room")
        return
    try:
        await watch.async_action(hass, conf, msg["action"], msg)
        connection.send_result(msg["id"])
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "watch", str(err) or "That didn't work")


@websocket_api.websocket_command({
    vol.Required("type"): "ar_4c_dash/watch_keys",
    vol.Required("room"): int,
    vol.Required("src"): str,
    vol.Optional("home", default=FIRST_HOME): str,
})
@websocket_api.async_response
async def ws_watch_keys(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The number and channel buttons a source's remote can send (never the codes themselves)."""
    st = await async_store(hass)
    conf = home_conf(st["config"], msg["home"], connection.user)
    if conf is None or room_hidden(conf, msg["room"]):
        connection.send_error(msg["id"], "unauthorized", "You can't use that room")
        return
    try:
        connection.send_result(msg["id"], await watch.pad_keys(hass, watch._source(conf, msg["room"], msg["src"])))
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "watch", str(err) or "Couldn't read that remote")


def _watch_seen(hass: HomeAssistant, user: Any) -> dict[str, Any]:
    """What's on in each room, without the rooms kept from this person."""
    out = watch.state(hass)
    st = hass.data.get(_DATA)
    if st is None or user is None or user.is_admin or not st["config"].get("onlyRooms", {}).get(user.id):
        return out
    gone = set()
    for h in all_homes(st["config"]):
        conf = _seen(st["config"], h["id"], h["conf"], user)
        gone |= {str(i) if h["id"] == FIRST_HOME else f"{h['id']}:{i}" for i in range(len(conf.get("rooms", []))) if room_hidden(conf, i)}
    for k in ("active", "cur", "left", "tv", "runs"):
        out[k] = {key: v for key, v in out[k].items() if key not in gone}
    if out.get("run") and out["run"].get("key") in gone:
        out["run"] = None
    return out


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/watch_subscribe"})
@callback
def ws_watch_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    @callback
    def send() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], _watch_seen(hass, connection.user)))

    # again when the setup changes: someone may have been given another room
    subs = [async_dispatcher_connect(hass, s, send) for s in (watch.SIGNAL_WATCH, SIGNAL)]

    @callback
    def stop() -> None:
        for unsub in subs:
            unsub()

    connection.subscriptions[msg["id"]] = stop
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/listen", vol.Required("op"): vol.In(("info", "library", "search", "spotify_token")), vol.Optional("media_type"): str, vol.Optional("favorite"): bool, vol.Optional("q"): str, vol.Optional("limit"): int})
@websocket_api.async_response
async def ws_listen(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    op = msg["op"]
    try:
        if op == "info":
            res: Any = listen.info(hass)
        elif op == "spotify_token":
            res = await listen.spotify_token(hass)
        else:
            res = await listen.ma_call(hass, op, msg)
        connection.send_result(msg["id"], res)
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "listen", str(err) or "That didn't work")


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): "ar_4c_dash/step_options", vol.Required("entity_id"): str, vol.Required("kind"): vol.In(("input", "app", "cmd", "ir"))})
@websocket_api.async_response
async def ws_step_options(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Setup: what a Watch step can pick for this device (inputs, apps, keys)."""
    try:
        connection.send_result(msg["id"], await step_options.options(hass, msg["entity_id"], msg["kind"]))
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "step_options", str(err) or "Couldn't read that device")
