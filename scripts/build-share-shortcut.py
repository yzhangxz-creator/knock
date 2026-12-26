#!/usr/bin/env python3
"""Build the unsigned 「敲敲 分享」 iPhone Share Sheet shortcut as a binary plist.

Accepts URL, Text, and Safari Web Page from the iOS Share Sheet (Xiaohongshu, Douyin,
WeChat articles, Bilibili, Zhihu, Safari, etc.), posts to /api/ingest with
source="ios-share", adds iOS Reminders when has_reminder is true, and opens the
explicit trip quick-assign menu when trip_confirm.required is true.

Usage:
  python3 scripts/build-share-shortcut.py
  python3 scripts/build-share-shortcut.py --url https://your-knock.your-subdomain.workers.dev
  python3 scripts/build-share-shortcut.py --url https://example.workers.dev out.shortcut
"""
import argparse
import plistlib
import uuid
from pathlib import Path

from shortcut_common import (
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

OUT = Path(__file__).resolve().parent.parent / "敲敲-分享-unsigned.shortcut"
NS = uuid.UUID("6b6e6f63-6b2d-4b6e-8f63-6b2d73686172")

SHARE_CONTENT_CLASSES = [
    "WFURLContentItem",
    "WFStringContentItem",
    "WFRichTextContentItem",
    "WFSafariWebPageContentItem",
    "WFArticleContentItem",
]


def build_workflow(base_url):
    base = normalize_base_url(base_url)
    ingest_url = base + "/api/ingest"

    u_token = make_uuid(NS, "share-token")
    u_combine = make_uuid(NS, "share-combine")
    u_ingest = make_uuid(NS, "share-ingest")
    u_notif = make_uuid(NS, "share-notif")

    token_ref = action_output(u_token, "APP_TOKEN")
    input_ref = {"Type": "ExtensionInput"}
    combined_ref = action_output(u_combine, "Combined Text")
    resp_ref = action_output(u_ingest, "Contents of URL")
    notif_ref = action_output(u_notif, "Dictionary Value")

    actions = [
        action("is.workflow.actions.gettext", {
            "UUID": u_token,
            "CustomOutputName": "APP_TOKEN",
            "WFTextActionText": "",
        }),
        action("is.workflow.actions.text.combine", {
            "UUID": u_combine,
            "text": token_attachment(input_ref),
            "WFTextSeparator": "New Lines",
        }),
        action("is.workflow.actions.downloadurl", {
            "UUID": u_ingest,
            "WFURL": ingest_url,
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": dictionary([
                ("Content-Type", token_string(text="application/json")),
                ("X-App-Token", token_string(ref=token_ref)),
            ]),
            "WFHTTPBodyType": "JSON",
            "WFJSONValues": dictionary([
                ("text", token_string(ref=combined_ref)),
                ("source", token_string(text="ios-share")),
            ]),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_notif,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "notification",
            "WFInput": token_attachment(resp_ref),
        }),
    ]
    actions.extend(build_notify_or_error_actions(resp_ref, notif_ref, NS, "share"))
    actions.extend(build_post_response_actions(base, token_ref, resp_ref, notif_ref, NS, "share"))

    return {
        "WFWorkflowActions": actions,
        "WFWorkflowClientVersion": "5114.0.8.3",
        "WFWorkflowMinimumClientVersion": 900,
        "WFWorkflowMinimumClientVersionString": "900",
        "WFWorkflowIcon": {
            "WFWorkflowIconGlyphNumber": 61473,  # bookmark / share
            "WFWorkflowIconStartColor": 463140863,  # blue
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
        "WFWorkflowInputContentItemClasses": SHARE_CONTENT_CLASSES,
        "WFWorkflowOutputContentItemClasses": [],
        "WFWorkflowTypes": ["ActionExtension"],
        "WFWorkflowHasOutputFallback": False,
        "WFWorkflowHasShortcutInputVariables": True,
    }


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description="Build the unsigned Knock Share Sheet shortcut.")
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
