#!/usr/bin/env python3
"""Build the unsigned 「敲敲 口述」 iPhone shortcut for the Action Button as a binary plist.

One straight flow, no menus:
  0  Text (holds APP_TOKEN; import question asks for it on import)
  1  Record Audio (starts immediately, tap to stop)
  2  If Recorded Audio does not have any value
  3    Stop This Shortcut
  4  End If
  5  Generate Hash (SHA256) of Recorded Audio -> Idempotency-Key
  6  Save File: local pending copy 敲敲/口述待上传/<hash>.m4a (no prompt, overwrite)
  7  Get Contents of URL: POST raw audio to /api/voice-capture
       headers: Content-Type audio/mp4, X-App-Token, Idempotency-Key, X-Voice-Source ios-voice-audio
  8  Get Dictionary Value "notification"
  9  Show Notification
 10  If notification begins with ✅
 11    Delete Files: the pending copy (no confirmation)
 12  End If

Shortcuts has no UUID action, so the Idempotency-Key is the SHA256 of the recording:
retrying the same pending audio reuses the same key, and the server deduplicates it.
scripts/build-shortcut.py (screenshot shortcut) is separate and unchanged.

Usage:
  python3 scripts/build-voice-shortcut.py
  python3 scripts/build-voice-shortcut.py --url https://your-knock.your-subdomain.workers.dev
  python3 scripts/build-voice-shortcut.py 敲敲-口述-unsigned.shortcut
  python3 scripts/build-voice-shortcut.py --url https://example.workers.dev out.shortcut
"""
import argparse
import plistlib
import uuid
from pathlib import Path

DEFAULT_BASE_URL = "https://your-knock.your-subdomain.workers.dev"
OUT = Path(__file__).resolve().parent.parent / "敲敲-口述-unsigned.shortcut"
PENDING_DIR = "敲敲/口述待上传/"

NS = uuid.UUID("6b6e6f63-6b2d-4b6e-8f63-6b2d766f6963")
U = [str(uuid.uuid5(NS, f"knock-voice-action-{i}")).upper() for i in range(13)]
GROUP_EMPTY = str(uuid.uuid5(NS, "knock-voice-if-empty")).upper()
GROUP_OK = str(uuid.uuid5(NS, "knock-voice-if-ok")).upper()

ORC = "\ufffc"  # object replacement character marking an embedded variable

CONDITION_BEGINS_WITH = 8
CONDITION_HAS_NO_VALUE = 101


def action_output(idx, name):
    return {"OutputUUID": U[idx], "Type": "ActionOutput", "OutputName": name}


def token_string(ref=None, text=None, prefix="", suffix=""):
    """WFTextTokenString: literal text, or prefix + one embedded variable + suffix."""
    if ref is None:
        value = {"string": text}
    else:
        value = {
            "string": prefix + ORC + suffix,
            "attachmentsByRange": {"{%d, 1}" % len(prefix): ref},
        }
    return {"Value": value, "WFSerializationType": "WFTextTokenString"}


def token_attachment(ref):
    return {"Value": ref, "WFSerializationType": "WFTextTokenAttachment"}


def dictionary(items):
    """items: list of (key, value_token). All values are text (WFItemType 0)."""
    return {
        "Value": {
            "WFDictionaryFieldValueItems": [
                {"WFItemType": 0, "WFKey": token_string(text=k), "WFValue": v}
                for k, v in items
            ]
        },
        "WFSerializationType": "WFDictionaryFieldValue",
    }


def action(identifier, params):
    return {"WFWorkflowActionIdentifier": identifier, "WFWorkflowActionParameters": params}


def conditional(group, mode, extra=None):
    params = {"GroupingIdentifier": group, "WFControlFlowMode": mode}
    if extra:
        params.update(extra)
    return action("is.workflow.actions.conditional", params)


AUDIO = action_output(1, "Recorded Audio")
HASH = action_output(5, "Hash")
SAVED = action_output(6, "Saved File")
NOTIFICATION = action_output(8, "Dictionary Value")


def normalize_base_url(url):
    base = str(url or DEFAULT_BASE_URL).strip().rstrip("/")
    return base or DEFAULT_BASE_URL


def build_workflow(base_url):
    voice_url = normalize_base_url(base_url) + "/api/voice-capture"
    return {
        "WFWorkflowActions": [
            action("is.workflow.actions.gettext", {
                "UUID": U[0],
                "CustomOutputName": "APP_TOKEN",
                "WFTextActionText": "",
            }),
            action("is.workflow.actions.recordaudio", {
                "UUID": U[1],
                "WFRecordingStart": "Immediately",
                "WFRecordingEnd": "On Tap",
                "WFRecordingCompression": "Normal",
            }),
            conditional(GROUP_EMPTY, 0, {
                "UUID": U[2],
                "WFInput": {"Type": "Variable", "Variable": token_attachment(AUDIO)},
                "WFCondition": CONDITION_HAS_NO_VALUE,
            }),
            action("is.workflow.actions.exit", {"UUID": U[3]}),
            conditional(GROUP_EMPTY, 2, {"UUID": U[4]}),
            action("is.workflow.actions.hash", {
                "UUID": U[5],
                "WFHashType": "SHA256",
                "WFInput": token_attachment(AUDIO),
            }),
            action("is.workflow.actions.documentpicker.save", {
                "UUID": U[6],
                "WFInput": token_attachment(AUDIO),
                "WFAskWhereToSave": False,
                "WFSaveFileOverwrite": True,
                "WFFileDestinationPath": token_string(ref=HASH, prefix=PENDING_DIR, suffix=".m4a"),
            }),
            action("is.workflow.actions.downloadurl", {
                "UUID": U[7],
                "WFURL": voice_url,
                "WFHTTPMethod": "POST",
                "ShowHeaders": True,
                "WFHTTPHeaders": dictionary([
                    ("Content-Type", token_string(text="audio/mp4")),
                    ("X-App-Token", token_string(ref=action_output(0, "APP_TOKEN"))),
                    ("Idempotency-Key", token_string(ref=HASH)),
                    ("X-Voice-Source", token_string(text="ios-voice-audio")),
                ]),
                "WFHTTPBodyType": "File",
                "WFRequestVariable": token_attachment(AUDIO),
            }),
            action("is.workflow.actions.getvalueforkey", {
                "UUID": U[8],
                "WFGetDictionaryValueType": "Value",
                "WFDictionaryKey": "notification",
                "WFInput": token_attachment(action_output(7, "Contents of URL")),
            }),
            action("is.workflow.actions.notification", {
                "UUID": U[9],
                "WFNotificationActionTitle": "敲敲",
                "WFNotificationActionBody": token_string(ref=NOTIFICATION),
            }),
            conditional(GROUP_OK, 0, {
                "UUID": U[10],
                "WFInput": {"Type": "Variable", "Variable": token_attachment(NOTIFICATION)},
                "WFCondition": CONDITION_BEGINS_WITH,
                "WFConditionalActionString": "✅",
            }),
            action("is.workflow.actions.file.delete", {
                "UUID": U[11],
                "WFInput": token_attachment(SAVED),
                "WFDeleteFileConfirmDeletion": False,
            }),
            conditional(GROUP_OK, 2, {"UUID": U[12]}),
        ],
        "WFWorkflowClientVersion": "5114.0.8.3",
        "WFWorkflowMinimumClientVersion": 900,
        "WFWorkflowMinimumClientVersionString": "900",
        "WFWorkflowIcon": {
            "WFWorkflowIconGlyphNumber": 61440,  # microphone
            "WFWorkflowIconStartColor": 4282601983,  # yellow
        },
        "WFWorkflowImportQuestions": [
            {
                "ActionIndex": 0,
                "Category": "Parameter",
                "DefaultValue": "",
                "ParameterKey": "WFTextActionText",
                "Text": "请输入你的敲敲访问口令",
            }
        ],
        "WFWorkflowInputContentItemClasses": [],
        "WFWorkflowOutputContentItemClasses": [],
        "WFWorkflowTypes": [],
        "WFWorkflowHasOutputFallback": False,
        "WFWorkflowHasShortcutInputVariables": False,
    }


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description="Build the unsigned Knock voice shortcut.")
    parser.add_argument(
        "--url",
        default=DEFAULT_BASE_URL,
        help="Worker origin (default: %(default)s)",
    )
    parser.add_argument(
        "output",
        nargs="?",
        default=str(OUT),
        help="Output .shortcut path",
    )
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    out = Path(args.output)
    workflow = build_workflow(args.url)
    with open(out, "wb") as f:
        plistlib.dump(workflow, f, fmt=plistlib.FMT_BINARY)
    print(f"wrote {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
