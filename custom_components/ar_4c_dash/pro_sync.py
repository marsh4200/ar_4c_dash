"""Keeps the dash and AR NSPanel Pro showing the same Watch source.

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

_LOGGER = logging.getLogger(__name__)

PRO = "ar_nspanel_pro"
#: sent by Pro (with the panel's device_id) whenever a panel's Watch state changes
PRO_SIGNAL = f"{PRO}_rs_watch_changed"
#: Pro's {"panels": fn(device_id=None) -> [...], "set": async fn(device_id, room, src, used)}
PRO_API = f"{PRO}_rs_watch_api"

_SEEN = "ar_4c_dash_pro_seen"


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


def _dash_rooms(hass: HomeAssistant) -> list[tuple[str, str, list[str]]]:
    """[(watch key, room name, source ids)] for every dash room that can have sources."""
    out = []
    for hid, conf in _homes(hass):
        for i, r in enumerate(conf.get("rooms") or []):
            if not isinstance(r, dict) or r.get("whole"):
                continue
            key = str(i) if hid == "h1" else f"{hid}:{i}"
            ids = [s["id"] for s in r.get("sources") or [] if isinstance(s, dict) and isinstance(s.get("id"), str)]
            out.append((key, str(r.get("name") or ""), ids))
    return out


# ---- dash -> panels ------------------------------------------------------------------


@callback
def dash_changed(hass: HomeAssistant) -> None:
    """Called whenever the dash's Watch state changes: pass on rooms whose source changed."""
    if hass.data.get(PRO_API) is None:
        return
    from . import watch

    w = watch._w(hass)
    seen = _seen(hass)
    now = dict(w.active)
    changed = {k for k in set(now) | set(seen["dash"]) if now.get(k) != seen["dash"].get(k)}
    if not changed:
        return
    seen["dash"] = now
    names = {key: name for key, name, _ in _dash_rooms(hass)}
    todo = [(names[k], now.get(k), copy.deepcopy(w.used.get(k, []))) for k in changed if k in names]
    if todo:
        hass.async_create_task(_to_panels(hass, todo))


async def _to_panels(hass: HomeAssistant, todo: list[tuple[str, str | None, list[Any]]], skip: str | None = None) -> None:
    api = hass.data.get(PRO_API)
    if api is None:
        return
    seen = _seen(hass)
    for name, sid, used in todo:
        for panel in api["panels"]():
            if panel["device_id"] == skip:
                continue
            for room in panel["rooms"]:
                if _norm(room["name"]) != _norm(name):
                    continue
                key = str(room["i"])
                if sid is not None and sid not in room["sources"]:
                    continue  # that room has no such source on the panel
                if panel["active"].get(key) == sid:
                    continue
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


# ---- panels -> dash ------------------------------------------------------------------


@callback
def pro_changed(hass: HomeAssistant, device_id: str | None = None) -> None:
    """A panel's Watch state changed: pass on the rooms whose source changed."""
    api = hass.data.get(PRO_API)
    if api is None or device_id is None:
        return
    seen = _seen(hass)
    for panel in api["panels"](device_id):
        mine = seen["pro"].setdefault(device_id, {})
        now = dict(panel["active"])
        changed = {k for k in set(now) | set(mine) if now.get(k) != mine.get(k)}
        if not changed:
            continue
        seen["pro"][device_id] = now
        names = {str(r["i"]): r["name"] for r in panel["rooms"]}
        todo = [(names[k], now.get(k), copy.deepcopy(panel["used"].get(k, []))) for k in changed if k in names]
        if not todo:
            continue
        _to_dash(hass, todo)
        # other panels with the same rooms follow too
        hass.async_create_task(_to_panels(hass, todo, skip=device_id))


@callback
def _to_dash(hass: HomeAssistant, todo: list[tuple[str, str | None, list[Any]]]) -> None:
    from . import watch

    w = watch._w(hass)
    rooms = _dash_rooms(hass)
    touched = False
    for name, sid, used in todo:
        for key, rname, ids in rooms:
            if _norm(rname) != _norm(name):
                continue
            if sid is None:
                if key in w.active or key in w.cur:
                    t = w.tasks.pop(key, None)
                    if t and not t.done():
                        t.cancel()
                    for d in (w.active, w.cur, w.used, w.runs):
                        d.pop(key, None)
                    if w.run and w.run.get("key") == key:
                        w.run = None
                    touched = True
            elif sid in ids and w.active.get(key) != sid:
                w.active[key] = sid
                w.cur[key] = sid
                w.used[key] = copy.deepcopy(used)
                w.runs.pop(key, None)  # the checklist of an older start on this phone
                if w.run and w.run.get("key") == key:
                    w.run = None
                touched = True
    if touched:
        _seen(hass)["dash"] = dict(w.active)
        watch._tell(hass)
