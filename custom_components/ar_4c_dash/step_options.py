"""What a Watch step can pick for a device: its inputs, apps or remote keys.

The step editor shows these as a drop-down instead of a text box:

* inputs  - a media player's own source list, plus an input selector the same
            device has in Home Assistant (select.* with "source" / "input" in
            its name - many amps and receivers keep their inputs there), or a
            remote's activities (Harmony, Android TV)
* apps    - the apps a media player / remote reports (source / activity list)
* keys    - the standard keys of ADB, Android TV, Apple TV and Roku remotes,
            and the codes learned on an IR remote (Broadlink, Tuya Local...)

Most TVs and amps only report their inputs while they're on, so every list
seen is remembered (in .storage) and offered even when the device is off.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)
_DATA = f"{DOMAIN}_step_lists"
MAX_OPTS = 300

#: ADB (androidtv integration, a media_player): the value is the adb command itself
ADB_CMDS: list[tuple[str, str]] = [
    ("input keyevent 3", "Home"), ("input keyevent 4", "Back"), ("input keyevent 19", "Up"),
    ("input keyevent 20", "Down"), ("input keyevent 21", "Left"), ("input keyevent 22", "Right"),
    ("input keyevent 23", "OK"), ("input keyevent 82", "Menu"), ("input keyevent 85", "Play / pause"),
    ("input keyevent 126", "Play"), ("input keyevent 127", "Pause"), ("input keyevent 86", "Stop"),
    ("input keyevent 87", "Next"), ("input keyevent 88", "Previous"), ("input keyevent 89", "Rewind"),
    ("input keyevent 90", "Fast forward"), ("input keyevent 24", "Volume up"), ("input keyevent 25", "Volume down"),
    ("input keyevent 164", "Mute"), ("input keyevent 26", "Power"), ("input keyevent 224", "Wake up"),
    ("input keyevent 223", "Sleep"), ("input keyevent 166", "Channel up"), ("input keyevent 167", "Channel down"),
    ("input keyevent 178", "Input / source"), ("input keyevent 176", "Settings"), ("input keyevent 84", "Search"),
]
#: remote.send_command key names per remote integration
REMOTE_KEYS: dict[str, list[tuple[str, str]]] = {
    "androidtv_remote": [
        ("HOME", "Home"), ("BACK", "Back"), ("DPAD_UP", "Up"), ("DPAD_DOWN", "Down"), ("DPAD_LEFT", "Left"),
        ("DPAD_RIGHT", "Right"), ("DPAD_CENTER", "OK"), ("MENU", "Menu"), ("MEDIA_PLAY_PAUSE", "Play / pause"),
        ("MEDIA_PLAY", "Play"), ("MEDIA_PAUSE", "Pause"), ("MEDIA_STOP", "Stop"), ("MEDIA_NEXT", "Next"),
        ("MEDIA_PREVIOUS", "Previous"), ("MEDIA_REWIND", "Rewind"), ("MEDIA_FAST_FORWARD", "Fast forward"),
        ("VOLUME_UP", "Volume up"), ("VOLUME_DOWN", "Volume down"), ("VOLUME_MUTE", "Mute"), ("POWER", "Power"),
        ("CHANNEL_UP", "Channel up"), ("CHANNEL_DOWN", "Channel down"), ("TV_INPUT", "Input / source"),
        ("SETTINGS", "Settings"), ("SEARCH", "Search"),
    ],
    "apple_tv": [
        ("home", "Home"), ("menu", "Back / menu"), ("up", "Up"), ("down", "Down"), ("left", "Left"),
        ("right", "Right"), ("select", "OK"), ("top_menu", "Top menu"), ("play_pause", "Play / pause"),
        ("play", "Play"), ("pause", "Pause"), ("stop", "Stop"), ("next", "Next"), ("previous", "Previous"),
        ("skip_backward", "Skip back"), ("skip_forward", "Skip forward"), ("volume_up", "Volume up"),
        ("volume_down", "Volume down"), ("wakeup", "Wake up"), ("suspend", "Sleep"),
    ],
    "roku": [
        ("home", "Home"), ("back", "Back"), ("up", "Up"), ("down", "Down"), ("left", "Left"), ("right", "Right"),
        ("select", "OK"), ("info", "Options"), ("play", "Play / pause"), ("reverse", "Rewind"),
        ("forward", "Fast forward"), ("replay", "Replay"), ("volume_up", "Volume up"),
        ("volume_down", "Volume down"), ("volume_mute", "Mute"), ("power", "Power"),
        ("channel_up", "Channel up"), ("channel_down", "Channel down"), ("input_hdmi1", "HDMI 1"),
        ("input_hdmi2", "HDMI 2"), ("input_hdmi3", "HDMI 3"), ("input_hdmi4", "HDMI 4"), ("input_av1", "AV"),
        ("input_tuner", "TV tuner"), ("search", "Search"),
    ],
}


def platform(hass: HomeAssistant, e: str) -> str:
    ent = er.async_get(hass).async_get(e)
    return ent.platform if ent else ""


async def _seen(hass: HomeAssistant) -> tuple[Store, dict[str, Any]]:
    data = hass.data.get(_DATA)
    if data is None:
        store: Store = Store(hass, 1, f"{DOMAIN}.step_lists")
        data = hass.data[_DATA] = (store, await store.async_load() or {})
    return data


def _opts(values: Any, via: str | None = None) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    if not isinstance(values, (list, tuple)):
        return out
    for x in values[:MAX_OPTS]:
        if isinstance(x, str) and x:
            o = {"v": x, "l": x}
            if via:
                o["via"] = via
            if o not in out:
                out.append(o)
    return out


def _input_selects(hass: HomeAssistant, e: str) -> list[str]:
    """select.* entities on the same device that pick its input / source."""
    reg = er.async_get(hass)
    me = reg.async_get(e)
    if me is None or not me.device_id:
        return []
    out = []
    for ent in er.async_entries_for_device(reg, me.device_id):
        if ent.domain != "select" or ent.disabled_by:
            continue
        words = " ".join(str(x or "") for x in (ent.entity_id, ent.original_name, ent.name, ent.translation_key)).lower()
        if "source" in words or "input" in words:
            out.append(ent.entity_id)
    return out


def learns(hass: HomeAssistant, e: str) -> bool:
    """A remote that learns IR / RF codes (Broadlink, Tuya Local, LocalTuya...)."""
    if not e.startswith("remote."):
        return False
    if platform(hass, e) == "broadlink":
        return True
    st = hass.states.get(e)
    try:
        return bool(int(st.attributes.get("supported_features") or 0) & 1) if st else False  # RemoteEntityFeature.LEARN_COMMAND
    except (TypeError, ValueError):
        return False


def _code_files(folder: str, plat: str, ids: set[str]) -> list[Any]:
    """The learned codes an integration keeps in .storage, e.g.
    broadlink_remote_<id>_codes, tuya_local_remote_<id>_codes (one file per blaster),
    localtuya_remotes_codes, localtuya_rc_codes (one for all of them)."""
    per = f"{plat}_remote_"
    try:
        names = sorted(n for n in os.listdir(folder) if n.startswith(plat + "_") and n.endswith("codes"))
    except OSError:
        return []
    out = []
    for n in names:
        if n.startswith(per):
            own = n[len(per):].removesuffix("_codes")
            if not any(i == own or i.startswith(own + "-") for i in ids):
                continue  # another blaster's codes: this one can't send them
        elif plat == "localtuya" and n != "localtuya_remotes_codes":
            continue  # localtuya_rc is another integration
        try:
            with open(os.path.join(folder, n), encoding="utf-8") as f:
                raw = json.load(f)
        except (OSError, ValueError):
            continue
        if isinstance(raw, dict) and isinstance(raw.get("data"), dict):
            out.append(raw["data"])
    return out


async def learned_codes(hass: HomeAssistant, e: str) -> list[dict[str, str]]:
    """Every code learned for a remote, as {"v": "TV/up", "l", "d": device, "c": command}."""
    ent = er.async_get(hass).async_get(e)
    if ent is None or not ent.platform:
        return []
    ids = {str(ent.unique_id)}
    dev = dr.async_get(hass).async_get(ent.device_id) if ent.device_id else None
    for i in dev.identifiers if dev else ():
        ids.update(str(x) for x in i[1:])
    ctl = {x.removeprefix("local_") for x in ids}
    out: list[dict[str, str]] = []

    def add(devs: dict[str, Any]) -> None:
        for d, cmds in devs.items():
            for c, code in cmds.items() if isinstance(cmds, dict) else ():
                o = {"v": f"{d}/{c}", "l": f"{d} · {c}", "d": d, "c": c}
                if isinstance(code, (str, list)) and c != "rf" and o not in out:
                    out.append(o)

    for data in await hass.async_add_executor_job(_code_files, hass.config.path(".storage"), ent.platform, ids):
        if ent.platform == "localtuya":
            # one more level: blaster -> device -> command. Its own first; it can send the others' too
            for c in sorted(data, key=lambda c: c not in ctl):
                if isinstance(data[c], dict):
                    add(data[c])
        else:
            add(data)
    return out[:MAX_OPTS]


# ---- AR Smart IR Builder: devices built from learned buttons (a DSTV, a TV...).
# It keeps them in its config entries and sends a button by device and command name.
BUILDER = "ar_smart_ir_builder"
BUILT = "arir:"  # a built device's id here: "arir:<entry id>|<device key>"


def built(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Every device made in the IR Builder that has learned buttons (not aircons and fans)."""
    out = []
    for entry in hass.config_entries.async_entries(BUILDER):
        devs = entry.data.get("devices", entry.options.get("devices"))
        for key, d in devs.items() if isinstance(devs, dict) else ():
            if not isinstance(d, dict) or not isinstance(d.get("commands"), dict) or d.get("device_type") in ("climate", "fan", "universal_fan"):
                continue
            cmds = sorted(c for c, code in d["commands"].items() if isinstance(code, str) and code)
            if cmds:
                out.append({"id": f"{BUILT}{entry.entry_id}|{key}", "name": d.get("name") or key, "cmds": cmds,
                            "remote": entry.data.get("remote_entity") or entry.options.get("remote_entity")})
    return out


def built_of(hass: HomeAssistant, e: str) -> str:
    """The built device behind one of the IR Builder's own entities."""
    if platform(hass, e) != BUILDER:
        return ""
    st = hass.states.get(e)
    key, entry = (st.attributes.get("device_key"), st.attributes.get("entry_id")) if st else (None, None)
    return f"{BUILT}{entry}|{key}" if key and entry else ""


def _built_opts(devs: list[dict[str, Any]]) -> list[dict[str, str]]:
    def nice(c: str) -> str:
        return c.replace("_", " ").capitalize() if c.islower() else c

    return [{"v": f"{b['id']}|{c}", "l": f"{b['name']} · {nice(c)}", "d": b["id"], "c": c, "dl": b["name"], "cl": nice(c)} for b in devs for c in b["cmds"]]


async def ir_codes(hass: HomeAssistant, e: str) -> tuple[list[dict[str, str]], str]:
    """Everything an IR remote's buttons can send: the IR Builder's devices, then the
    codes learned on the remote itself. And the device that's meant when none is chosen."""
    mine, all_built = built_of(hass, e), built(hass)
    all_built.sort(key=lambda b: (b["id"] != mine, b["remote"] != e, b["name"].lower()))
    own = await learned_codes(hass, e) if e.startswith("remote.") else []
    ids = [b["id"] for b in all_built] or list(dict.fromkeys(c["d"] for c in own))
    auto = mine if mine in ids else ids[0] if len(ids) == 1 else ""
    return _built_opts(all_built) + own, auto


async def options(hass: HomeAssistant, e: str, kind: str) -> dict[str, Any]:
    """{"opts": [{"v", "l", "via"?}], "note": str, "live": bool} for one step."""
    st = hass.states.get(e)
    attrs = st.attributes if st is not None else {}
    d = e.split(".", 1)[0]
    plat = platform(hass, e)
    name = (attrs.get("friendly_name") if st else None) or e

    if kind == "ir":
        codes, auto = await ir_codes(hass, e)
        return {"opts": codes, "auto": auto, "note": "", "live": True}

    mine = built_of(hass, e)
    if mine and kind == "cmd":
        return {"opts": _built_opts([b for b in built(hass) if b["id"] == mine]), "note": "Buttons learned in AR Smart IR Builder", "live": True}

    codes = await learned_codes(hass, e) if d == "remote" and plat not in REMOTE_KEYS else []
    if d == "remote":
        codes = _built_opts([b for b in built(hass) if b["remote"] == e]) + codes
    if codes or learns(hass, e):
        # every step type: an input or app on an IR TV is one of its learned codes
        return {"opts": codes, "note": "Codes learned on " + name if codes else "No learned codes found for " + name + ": learn them first, or type one.", "live": True}

    if kind == "cmd":
        if d == "media_player" and plat == "androidtv":
            return {"opts": [{"v": v, "l": l} for v, l in ADB_CMDS], "note": "Android keys, sent over ADB", "live": True}
        if d == "remote" and plat in REMOTE_KEYS:
            return {"opts": [{"v": v, "l": l} for v, l in REMOTE_KEYS[plat]], "note": "", "live": True}
        return {"opts": [], "note": name + " doesn't list its commands: type one.", "live": True}

    # inputs / apps
    live: list[dict[str, str]] = []
    note = ""
    if d == "remote":
        live = _opts(attrs.get("activity_list"))
    elif d == "media_player":
        live = _opts(attrs.get("source_list"))
        if kind != "app":
            for sel in _input_selects(hass, e):
                s2 = hass.states.get(sel)
                extra = _opts(s2.attributes.get("options") if s2 else None, via=sel)
                if extra:
                    live = live + [o for o in extra if o["v"] not in {x["v"] for x in live}]
                    note = "Includes " + ((s2.attributes.get("friendly_name") if s2 else None) or sel)

    store, seen = await _seen(hass)
    key = f"{kind}|{e}"
    if live:
        if seen.get(key) != live:
            seen[key] = live
            store.async_delay_save(lambda: seen, 5)
        return {"opts": live, "note": note, "live": True}
    if seen.get(key):
        return {"opts": seen[key], "note": "Last list " + name + " reported (it isn't reporting one now)", "live": False}
    off = st is None or st.state in ("off", "standby", "unavailable", "unknown")
    what = "apps" if kind == "app" else "inputs"
    return {"opts": [], "note": ("Switch " + name + " on once so its " + what + " show here, or type one.") if off else (name + " doesn't list its " + what + ": type one."), "live": False}
