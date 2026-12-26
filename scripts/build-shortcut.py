#!/usr/bin/env python3
"""Build the unsigned 「敲敲」 iPhone screenshot OCR shortcut as a binary plist.

Flow:
  0 Text (holds APP_TOKEN; import question asks for it on import)
  1 Take Screenshot
  2 Extract Text from Image   <- Screenshot
  3 Get Contents of URL (POST /api/ingest, source="ios-shortcut")
  4 Get Dictionary Value "notification"
  5 Show Notification (or friendly failure notification if empty)
  6 V3 Reminder -> iOS Reminders (when reminder_title has value)
  7 V3 Trip Quick-Assign menu (when trip_confirm.trip_expense_id has value)

Usage:
  python3 scripts/build-shortcut.py
  python3 scripts/build-shortcut.py --url https://your-knock.your-subdomain.workers.dev
  python3 scripts/build-shortcut.py 敲敲-unsigned.shortcut
  python3 scripts/build-shortcut.py --url https://example.workers.dev out.shortcut
"""
import argparse
import plistlib
import uuid
from pathlib import Path

from shortcut_common import (
    CONTENT_CLASSES,
    DEFAULT_BASE_URL,
    action,
    action_output,
    build_notify_or_error_actions,
    build_post_response_actions,
    dictionary,
    make_uuid,
    normalize_base_url,
    token_attachment,
    token_string,
)

OUT = Path(__file__).resolve().parent.parent / "敲敲-unsigned.shortcut"
NS = uuid.UUID("6b6e6f63-6b2d-4b6e-8f63-6b2d73686f74")


def build_workflow(base_url):
    base = normalize_base_url(base_url)
    ingest_url = base + "/api/ingest"

    u0 = make_uuid(NS, "knock-action-0")
    u1 = make_uuid(NS, "knock-action-1")
    u2 = make_uuid(NS, "knock-action-2")
    u3 = make_uuid(NS, "knock-action-3")
    u4 = make_uuid(NS, "knock-action-4")

    token_ref = action_output(u0, "APP_TOKEN")
    resp_ref = action_output(u3, "Contents of URL")
    notif_ref = action_output(u4, "Dictionary Value")

    actions = [
        action("is.workflow.actions.gettext", {
            "UUID": u0,
            "CustomOutputName": "APP_TOKEN",
            "WFTextActionText": "",
        }),
        action("is.workflow.actions.takescreenshot", {
            "UUID": u1,
        }),
        action("is.workflow.actions.extracttextfromimage", {
            "UUID": u2,
            "WFImage": token_attachment(action_output(u1, "Screenshot")),
        }),
        action("is.workflow.actions.downloadurl", {
            "UUID": u3,
            "WFURL": ingest_url,
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": dictionary([
                ("Content-Type", token_string(text="application/json")),
                ("X-App-Token", token_string(ref=token_ref)),
            ]),
            "WFHTTPBodyType": "JSON",
            "WFJSONValues": dictionary([
                ("text", token_string(ref=action_output(u2, "Extracted Text"))),
                ("source", token_string(text="ios-shortcut")),
            ]),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u4,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "notification",
            "WFInput": token_attachment(resp_ref),
        }),
    ]
    actions.extend(build_notify_or_error_actions(resp_ref, notif_ref, NS, "ocr"))
    actions.extend(build_post_response_actions(base, token_ref, resp_ref, notif_ref, NS, "ocr"))

    return {
        "WFWorkflowActions": actions,
        "WFWorkflowClientVersion": "5114.0.8.3",
        "WFWorkflowMinimumClientVersion": 900,
        "WFWorkflowMinimumClientVersionString": "900",
        "WFWorkflowIcon": {
            "WFWorkflowIconGlyphNumber": 61581,   # sparkles
            "WFWorkflowIconStartColor": 4251333119,  # orange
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
        "WFWorkflowInputContentItemClasses": CONTENT_CLASSES,
        "WFWorkflowOutputContentItemClasses": [],
        "WFWorkflowTypes": [],
        "WFWorkflowHasOutputFallback": False,
        "WFWorkflowHasShortcutInputVariables": False,
    }


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description="Build the unsigned Knock screenshot shortcut.")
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
