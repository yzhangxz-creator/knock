#!/usr/bin/env python3
"""Build the unsigned 「敲敲 口述」 iPhone shortcut for the Action Button as a binary plist.

Flow:
  0  Text (holds APP_TOKEN; import question asks for it on import)
  1  Record Audio (starts immediately, tap to stop)
  2  If Recorded Audio does not have any value -> Stop This Shortcut
  3  Generate Hash (SHA256) of Recorded Audio -> Idempotency-Key
  4  Save File: local pending copy 敲敲/口述待上传/<hash>.m4a
  5  POST raw audio to /api/voice-capture
  6  Show Notification (or friendly error notification if empty)
  7  If notification begins with ✅ -> Delete local pending copy
  8  V3 Reminder -> iOS Reminders (when reminder_title has value)
  9  V3 Trip Quick-Assign menu (when trip_confirm.trip_expense_id has value)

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

from shortcut_common import (
    CONDITION_BEGINS_WITH,
    CONDITION_HAS_NO_VALUE,
    DEFAULT_BASE_URL,
    action,
    action_output,
    build_notify_or_error_actions,
    build_post_response_actions,
    conditional,
    dictionary,
    make_uuid,
    normalize_base_url,
    token_attachment,
    token_string,
)

OUT = Path(__file__).resolve().parent.parent / "敲敲-口述-unsigned.shortcut"
PENDING_DIR = "敲敲/口述待上传/"
NS = uuid.UUID("6b6e6f63-6b2d-4b6e-8f63-6b2d766f6963")


def build_workflow(base_url):
    base = normalize_base_url(base_url)
    voice_url = base + "/api/voice-capture"

    u = [make_uuid(NS, f"knock-voice-action-{i}") for i in range(13)]
    group_empty = make_uuid(NS, "knock-voice-if-empty")
    group_ok = make_uuid(NS, "knock-voice-if-ok")

    token_ref = action_output(u[0], "APP_TOKEN")
    audio_ref = action_output(u[1], "Recorded Audio")
    hash_ref = action_output(u[5], "Hash")
    saved_ref = action_output(u[6], "Saved File")
    resp_ref = action_output(u[7], "Contents of URL")
    notif_ref = action_output(u[8], "Dictionary Value")

    actions = [
        action("is.workflow.actions.gettext", {
            "UUID": u[0],
            "CustomOutputName": "APP_TOKEN",
            "WFTextActionText": "",
        }),
        action("is.workflow.actions.recordaudio", {
            "UUID": u[1],
            "WFRecordingStart": "Immediately",
            "WFRecordingEnd": "On Tap",
            "WFRecordingCompression": "Normal",
        }),
        conditional(group_empty, 0, u[2], {
            "WFInput": {"Type": "Variable", "Variable": token_attachment(audio_ref)},
            "WFCondition": CONDITION_HAS_NO_VALUE,
        }),
        action("is.workflow.actions.exit", {"UUID": u[3]}),
        conditional(group_empty, 2, u[4]),
        action("is.workflow.actions.hash", {
            "UUID": u[5],
            "WFHashType": "SHA256",
            "WFInput": token_attachment(audio_ref),
        }),
        action("is.workflow.actions.documentpicker.save", {
            "UUID": u[6],
            "WFInput": token_attachment(audio_ref),
            "WFAskWhereToSave": False,
            "WFSaveFileOverwrite": True,
            "WFFileDestinationPath": token_string(ref=hash_ref, prefix=PENDING_DIR, suffix=".m4a"),
        }),
        action("is.workflow.actions.downloadurl", {
            "UUID": u[7],
            "WFURL": voice_url,
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": dictionary([
                ("Content-Type", token_string(text="audio/mp4")),
                ("X-App-Token", token_string(ref=token_ref)),
                ("Idempotency-Key", token_string(ref=hash_ref)),
                ("X-Voice-Source", token_string(text="ios-voice-audio")),
            ]),
            "WFHTTPBodyType": "File",
            "WFRequestVariable": token_attachment(audio_ref),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u[8],
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "notification",
            "WFInput": token_attachment(resp_ref),
        }),
    ]
    actions.extend(build_notify_or_error_actions(resp_ref, notif_ref, NS, "voice"))
    actions.extend([
        conditional(group_ok, 0, u[10], {
            "WFInput": {"Type": "Variable", "Variable": token_attachment(notif_ref)},
            "WFCondition": CONDITION_BEGINS_WITH,
            "WFConditionalActionString": "✅",
        }),
        action("is.workflow.actions.file.delete", {
            "UUID": u[11],
            "WFInput": token_attachment(saved_ref),
            "WFDeleteFileConfirmDeletion": False,
        }),
        conditional(group_ok, 2, u[12]),
    ])
    actions.extend(build_post_response_actions(base, token_ref, resp_ref, notif_ref, NS, "voice"))

    return {
        "WFWorkflowActions": actions,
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
