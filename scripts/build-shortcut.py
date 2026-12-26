#!/usr/bin/env python3
"""Build the unsigned 「敲敲」 iPhone shortcut as a binary plist.

Actions:
  0 Text (holds APP_TOKEN; import question asks for it on import)
  1 Take Screenshot
  2 Extract Text from Image   <- Screenshot
  3 Get Contents of URL (POST /api/ingest, header X-App-Token <- APP_TOKEN, JSON body)
  4 Get Dictionary Value "notification" <- Contents of URL
  5 Show Notification  <- Dictionary Value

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

DEFAULT_BASE_URL = "https://your-knock.your-subdomain.workers.dev"
OUT = Path(__file__).resolve().parent.parent / "敲敲-unsigned.shortcut"

NS = uuid.UUID("6b6e6f63-6b2d-4b6e-8f63-6b2d73686f74")
U = [str(uuid.uuid5(NS, f"knock-action-{i}")).upper() for i in range(6)]

ORC = "\ufffc"  # object replacement character marking an embedded variable


def action_output(idx, name):
    return {"OutputUUID": U[idx], "Type": "ActionOutput", "OutputName": name}


def token_string(ref=None, text=None):
    """WFTextTokenString: literal text, or a single embedded variable."""
    if ref is None:
        value = {"string": text}
    else:
        value = {"string": ORC, "attachmentsByRange": {"{0, 1}": ref}}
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


CONTENT_CLASSES = [
    "WFAppStoreAppContentItem", "WFArticleContentItem", "WFContactContentItem",
    "WFDateContentItem", "WFEmailAddressContentItem", "WFGenericFileContentItem",
    "WFImageContentItem", "WFiTunesProductContentItem", "WFLocationContentItem",
    "WFDCMapsLinkContentItem", "WFAVAssetContentItem", "WFPDFContentItem",
    "WFPhoneNumberContentItem", "WFRichTextContentItem", "WFSafariWebPageContentItem",
    "WFStringContentItem", "WFURLContentItem",
]


def normalize_base_url(url):
    base = str(url or DEFAULT_BASE_URL).strip().rstrip("/")
    return base or DEFAULT_BASE_URL


def build_workflow(base_url):
    ingest_url = normalize_base_url(base_url) + "/api/ingest"
    return {
        "WFWorkflowActions": [
            action("is.workflow.actions.gettext", {
                "UUID": U[0],
                "CustomOutputName": "APP_TOKEN",
                "WFTextActionText": "",
            }),
            action("is.workflow.actions.takescreenshot", {
                "UUID": U[1],
            }),
            action("is.workflow.actions.extracttextfromimage", {
                "UUID": U[2],
                "WFImage": token_attachment(action_output(1, "Screenshot")),
            }),
            action("is.workflow.actions.downloadurl", {
                "UUID": U[3],
                "WFURL": ingest_url,
                "WFHTTPMethod": "POST",
                "ShowHeaders": True,
                "WFHTTPHeaders": dictionary([
                    ("Content-Type", token_string(text="application/json")),
                    ("X-App-Token", token_string(ref=action_output(0, "APP_TOKEN"))),
                ]),
                "WFHTTPBodyType": "JSON",
                "WFJSONValues": dictionary([
                    ("text", token_string(ref=action_output(2, "Extracted Text"))),
                    ("source", token_string(text="ios-shortcut")),
                ]),
            }),
            action("is.workflow.actions.getvalueforkey", {
                "UUID": U[4],
                "WFGetDictionaryValueType": "Value",
                "WFDictionaryKey": "notification",
                "WFInput": token_attachment(action_output(3, "Contents of URL")),
            }),
            action("is.workflow.actions.notification", {
                "UUID": U[5],
                "WFNotificationActionTitle": "敲敲",
                "WFNotificationActionBody": token_string(ref=action_output(4, "Dictionary Value")),
            }),
        ],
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
