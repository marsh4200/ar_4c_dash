"""Keeps the dash and AR NSPanel Pro showing the same Watch source.

With AR NSPanel Pro 7.1 or newer, a room that is on the dash as well as on a panel has one
engine: the dash's. The panel hands every tap to it (API below) and shows what it says, so
the TV's power button is never sent by two that don't know of each other. The rest of this
file is for older panels, which run their own.

Optional on both sides. When AR NSPanel Pro isn't installed none of this does
anything and the dash works on its own. When it is, a source started on a phone
shows as "on" on every panel that has that room, and a source started (or TV off)
on a panel shows on the phones, whichever way round, whenever you look.

Only what is *shown* is passed on: whoever started the source already ran its
steps (switched the TV on, changed the input...), so the other side just records
which source is on in the room and what it switched on, so its own Room Off /
TV off still switches those devices off.

Rooms are matched by name (case and spacing ignored), because a panel's rooms and
the dash's rooms are numbered differently (the dash has Whole House first). A
source is only shown where the room has a source with the same id, which is the
case when the dash's setup was copied from the panel.

Pro is reached through ``hass.data`` and a dispatcher signal (both named below),
never imported, so either can be updated or removed on its own.
"""

from __future__ import annotations

import copy
import logging
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send

_LOGGER = logging.getLogger(__name__)

PRO = "ar_nspanel_pro"
#: sent by Pro (with the panel's device_id) whenever a panel's Watch state changes
PRO_SIGNAL = f"{PRO}_rs_watch_changed"
#: Pro's {"panels": fn(device_id=None) -> [...], "set": async fn(device_id, room, src, used)}
PRO_API = f"{PRO}_rs_watch_api"

_SEEN = "ar_4c_dash_pro_seen"
#: for AR NSPanel Pro 7.1 and newer. A TV can only have one that decides when its power button
#: is sent. So for a room that is on the dash as well, the panel hands every tap to the dash:
#: {"find": fn(room name, its sources) -> the dash's room key or None, "tv": fn(key) -> its "tv..."
#: settings, "act": async fn(key, the panel's room, action, value), "state": fn() -> watch.state,
#: "name": fn(key, source id) -> that source's name}. The signal of the same name says it came or went
API = "ar_4c_dash_watch_api"


def gone(hass: HomeAssistant, key: str) -> bool:
    """watch.py: a room that isn't in Setup is really gone (every home is always loaded)."""
    return True


def _norm(name: Any) -> str:
    return " ".join(str(name or "").lower().split())


def _seen(hass: HomeAssistant) -> dict[str, Any]:
    s = hass.data.get(_SEEN)
    if s is None:
        # dash: room key -> source id the dash showed last; pro: device_id -> {room: source id}
        s = hass.data[_SEEN] = {"dash": {}, "pro": {}}
    return s


def _homes(hass: HomeAssistant) -> list[tuple[str, dict[str, Any]]]:
    """[(home id, that home's config)] from the dash's saved setup (already loaded in memory)."""
    from . import websocket_api

    st = hass.data.get(websocket_api._DATA)
    if not st:
        return []
    return [(h["id"], h["conf"]) for h in websocket_api.all_homes(st["config"])]


def _dash_rooms(hass: HomeAssistant) -> list[tuple[str, str, list[dict[str, str]]]]:
    """[(watch key, room name, source ids)] for every dash room that can have sources."""
    out = []
    for hid, conf in _homes(hass):
        for i, r in enumerate(conf.get("rooms") or []):
            if not isinstance(r, dict) or r.get("whole"):
                continue
            key = str(i) if hid == "h1" else f"{hid}:{i}"
            ids = [{"id": s["id"], "name": str(s.get("name") or "")} for s in r.get("sources") or [] if isinstance(s, dict) and isinstance(s.get("id"), str)]
            out.append((key, str(r.get("name") or ""), ids))
    return out


def _find(sources: list[dict[str, str]], sid: str, name: str) -> str | None:
    """The id this room's list uses for the same source: the same id, else the same name."""
    for s in sources:
        if s["id"] == sid:
            return s["id"]
    for s in sources:
        if name and _norm(s["name"]) == _norm(name):
            return s["id"]
    return None


def _name_of(sources: list[dict[str, str]], sid: str) -> str:
    return next((s["name"] for s in sources if s["id"] == sid), "")


# A room whose TV was switched off by hand, with the rest still on, is passed on as off (None)
# with what is still on; LEFT marks it, so switching off the rest is passed on too.
LEFT = "~"


def _sid(x: str | None) -> str | None:
    return None if x is None or x.startswith(LEFT) else x


def _shown(hass: HomeAssistant) -> dict[str, str]:
    from . import watch

    return {**{k: LEFT + v for k, v in watch._w(hass).left.items()}, **watch.shown(hass)}


# ---- a panel (7.1 and newer) in a room the dash has too: the dash does it --------------------


def _place(hass: HomeAssistant, key: str) -> tuple[str, int, dict[str, Any]] | None:
    """(home id, room number, the room) for a watch key."""
    hid, i = key.rsplit(":", 1) if ":" in key else ("h1", key)
    for h, conf in _homes(hass):
        rooms = conf.get("rooms") or []
        if h == hid and int(i) < len(rooms):
            return hid, int(i), rooms[int(i)]
    return None


def find(hass: HomeAssistant, name: str, sources: list[dict[str, Any]]) -> str | None:
    """The dash's room of that name (with Watch sources). In several homes: the one with the
    most sources in common."""
    best: tuple[int, str] | None = None
    for key, rname, srcs in _dash_rooms(hass):
        if srcs and _norm(rname) and _norm(rname) == _norm(name):
            n = sum(1 for s in sources if _find(srcs, str(s.get("id")), str(s.get("name") or "")))
            if best is None or n > best[0]:
                best = (n, key)
    return best[1] if best else None


def room_tv(hass: HomeAssistant, key: str) -> dict[str, Any]:
    """How that room's TV is set up in the dash's Setup."""
    at = _place(hass, key)
    return {k: copy.deepcopy(v) for k, v in at[2].items() if k.startswith("tv")} if at else {}


def merged(hass: HomeAssistant, key: str, room: dict[str, Any]) -> dict[str, Any]:
    """The panel's room as the dash runs it: the panel's sources, with the TV as it is set up
    here, and the dash's other sources (one of those may be on)."""
    from . import tv

    mine = (_place(hass, key) or ("", 0, {}))[2]
    ids = {s.get("id") for s in room.get("sources") or []}
    return {
        **{k: v for k, v in room.items() if not k.startswith("tv")},
        **room_tv(hass, key),
        "watchPower": {**(mine.get("watchPower") or {}), **(room.get("watchPower") or {})},
        "sources": [*(room.get("sources") or []), *(s for s in mine.get("sources") or [] if isinstance(s, dict) and s.get("id") not in ids)],
        "tvSense": tv.sense(hass, mine)[0] or "none",  # the one the dash follows
    }


async def act(hass: HomeAssistant, key: str, room: dict[str, Any], action: str, v: dict[str, Any]) -> None:
    """A tap on a panel."""
    from . import watch

    at = _place(hass, key)
    if at is None:
        return
    hid, i, mine = at
    guest = not any(isinstance(s, dict) and s.get("id") == v.get("src") for s in mine.get("sources") or [])
    await watch.async_action(hass, {"rooms": [{}] * i + [merged(hass, key, room)]}, action, {**v, "home": hid, "room": i, "guest": guest})


def setup(hass: HomeAssistant) -> Any:
    """Let the panels know the dash is here. Returns how to stop."""
    from . import watch

    def name(key: str, sid: str) -> str:
        at = _place(hass, key)
        return next((str(s.get("name") or "") for s in (at[2].get("sources") if at else None) or [] if isinstance(s, dict) and s.get("id") == sid), watch._w(hass).names.get(key, ""))

    hass.data[API] = {
        "find": lambda n, srcs: find(hass, n, srcs), "tv": lambda key: room_tv(hass, key), "merged": lambda key, room: merged(hass, key, room),
        "act": lambda *a: act(hass, *a), "state": lambda: watch.state(hass), "name": name,
    }
    async_dispatcher_send(hass, API)

    @callback
    def stop() -> None:
        hass.data.pop(API, None)
        async_dispatcher_send(hass, API)

    return stop


def _one(hass: HomeAssistant) -> bool:
    """The panels hand their taps to the dash themselves: nothing to pass on."""
    return bool((hass.data.get(PRO_API) or {}).get("one"))


# ---- dash -> panels (older panels) -----------------------------------------------------


@callback
def dash_changed(hass: HomeAssistant) -> None:
    """Called whenever the dash's Watch state changes: pass on rooms whose source changed."""
    if hass.data.get(PRO_API) is None or _one(hass):
        return
    from . import watch

    w = watch._w(hass)
    seen = _seen(hass)
    now = _shown(hass)
    changed = {k for k in set(now) | set(seen["dash"]) if now.get(k) != seen["dash"].get(k)}
    if not changed:
        return
    seen["dash"] = now
    rooms = {key: (name, srcs) for key, name, srcs in _dash_rooms(hass)}
    todo = [(rooms[k][0], _sid(now.get(k)), copy.deepcopy(w.used.get(k, [])), _name_of(rooms[k][1], now.get(k) or "")) for k in changed if k in rooms]
    if todo:
        hass.async_create_task(_to_panels(hass, todo))


async def _to_panels(hass: HomeAssistant, todo: list[tuple[str, str | None, list[Any]]], skip: str | None = None) -> None:
    api = hass.data.get(PRO_API)
    if api is None:
        return
    seen = _seen(hass)
    for name, sid0, used, sname in todo:
        matched = False
        for panel in api["panels"]():
            if panel["device_id"] == skip:
                continue
            for room in panel["rooms"]:
                if _norm(room["name"]) != _norm(name):
                    continue
                matched = True
                key = str(room["i"])
                sid = None if sid0 is None else _find(room["sources"], sid0, sname)
                if sid0 is not None and sid is None:
                    _LOGGER.warning("4C Dash: room %r on panel %s has no Watch source %r (id %s), so it isn't shown there", name, panel["device_id"], sname, sid0)
                    continue
                if panel["active"].get(key) == sid and (sid or used or key not in (panel.get("left") or {})):
                    continue
                _LOGGER.info("4C Dash: Watch in %r -> %s on panel %s", name, sid, panel["device_id"])
                # remember it first, so the panel's own change signal isn't passed back
                mine = seen["pro"].setdefault(panel["device_id"], {})
                if sid is None:
                    mine.pop(key, None)
                else:
                    mine[key] = sid
                try:
                    await api["set"](panel["device_id"], room["i"], sid, used)
                except Exception:  # noqa: BLE001 - the panel not answering must not break the phone
                    _LOGGER.warning("4C Dash: couldn't show the Watch source on panel %s", panel["device_id"], exc_info=True)
        if not matched and api["panels"]():
            _LOGGER.warning("4C Dash: no room named %r on any NSPanel Pro panel, so its Watch source isn't shown there (room names must match)", name)


# ---- panels -> dash (older panels) ------------------------------------------------------------------


@callback
def pro_changed(hass: HomeAssistant, device_id: str | None = None) -> None:
    """A panel's Watch state changed: pass on the rooms whose source changed."""
    api = hass.data.get(PRO_API)
    if api is None or device_id is None or _one(hass):
        return
    seen = _seen(hass)
    for panel in api["panels"](device_id):
        mine = seen["pro"].setdefault(device_id, {})
        now = {**{k: LEFT + v for k, v in (panel.get("left") or {}).items()}, **panel["active"]}
        changed = {k for k in set(now) | set(mine) if now.get(k) != mine.get(k)}
        if not changed:
            continue
        seen["pro"][device_id] = now
        rooms = {str(r["i"]): r for r in panel["rooms"]}
        todo = [(rooms[k]["name"], _sid(now.get(k)), copy.deepcopy(panel["used"].get(k, [])), _name_of(rooms[k]["sources"], now.get(k) or "")) for k in changed if k in rooms]
        if not todo:
            continue
        _to_dash(hass, todo)
        # other panels with the same rooms follow too
        hass.async_create_task(_to_panels(hass, todo, skip=device_id))


@callback
def _to_dash(hass: HomeAssistant, todo: list[tuple[str, str | None, list[Any]]]) -> None:
    from . import watch

    rooms = _dash_rooms(hass)
    touched = False
    for name, sid0, used, sname in todo:
        hit = False
        for key, rname, srcs in rooms:
            if _norm(rname) != _norm(name):
                continue
            hit = True
            sid = None if sid0 is None else _find(srcs, sid0, sname)
            if sid0 is not None and sid is None:
                _LOGGER.warning("4C Dash: room %r has no Watch source %r (id %s) on the dash, so the panel's isn't shown", name, sname, sid0)
                continue
            if watch.follow(hass, key, sid, used):
                _LOGGER.info("4C Dash: Watch in %r -> %s from a panel", name, sid)
                touched = True
        if not hit:
            _LOGGER.warning("4C Dash: no room named %r on the dash, so the panel's Watch source isn't shown (room names must match)", name)
    if touched:
        _seen(hass)["dash"] = _shown(hass)
        watch._tell(hass)
