"""Shared binary-plist builders for Knock (敲敲) V3 iPhone Shortcuts."""
import uuid

ORC = "\ufffc"  # object replacement character marking an embedded variable

CONDITION_BEGINS_WITH = 8
CONDITION_HAS_ANY_VALUE = 100
CONDITION_HAS_NO_VALUE = 101

DEFAULT_BASE_URL = "https://your-knock.your-subdomain.workers.dev"

CONTENT_CLASSES = [
    "WFAppStoreAppContentItem", "WFArticleContentItem", "WFContactContentItem",
    "WFDateContentItem", "WFEmailAddressContentItem", "WFGenericFileContentItem",
    "WFImageContentItem", "WFiTunesProductContentItem", "WFLocationContentItem",
    "WFDCMapsLinkContentItem", "WFAVAssetContentItem", "WFPDFContentItem",
    "WFPhoneNumberContentItem", "WFRichTextContentItem", "WFSafariWebPageContentItem",
    "WFStringContentItem", "WFURLContentItem",
]


def make_uuid(ns, key):
    return str(uuid.uuid5(ns, key)).upper()


def action_output(uid, name):
    return {"OutputUUID": uid, "Type": "ActionOutput", "OutputName": name}


def token_string(ref=None, text=None, prefix="", suffix=""):
    """WFTextTokenString: literal text, or prefix + one embedded variable + suffix."""
    if ref is None:
        value = {"string": str(text if text is not None else "")}
    else:
        value = {
            "string": prefix + ORC + suffix,
            "attachmentsByRange": {"{%d, 1}" % len(prefix): ref},
        }
    return {"Value": value, "WFSerializationType": "WFTextTokenString"}


def token_parts(parts):
    """WFTextTokenString from sequence of strings or action-output ref dicts."""
    buf = []
    attachments = {}
    pos = 0
    for part in parts:
        if isinstance(part, dict):
            attachments["{%d, 1}" % pos] = part
            buf.append(ORC)
            pos += 1
        else:
            s = str(part)
            buf.append(s)
            pos += len(s)
    value = {"string": "".join(buf)}
    if attachments:
        value["attachmentsByRange"] = attachments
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


def conditional(group, mode, uid, extra=None):
    params = {"GroupingIdentifier": group, "WFControlFlowMode": mode, "UUID": uid}
    if extra:
        params.update(extra)
    return action("is.workflow.actions.conditional", params)


def menu_header(group, uid, prompt, items):
    return action("is.workflow.actions.choosefrommenu", {
        "GroupingIdentifier": group,
        "WFControlFlowMode": 0,
        "UUID": uid,
        "WFMenuPrompt": prompt,
        "WFMenuItems": list(items),
    })


def menu_case(group, uid, title):
    return action("is.workflow.actions.choosefrommenu", {
        "GroupingIdentifier": group,
        "WFControlFlowMode": 1,
        "UUID": uid,
        "WFMenuItemTitle": title,
    })


def menu_end(group, uid):
    return action("is.workflow.actions.choosefrommenu", {
        "GroupingIdentifier": group,
        "WFControlFlowMode": 2,
        "UUID": uid,
    })


def normalize_base_url(url):
    base = str(url or DEFAULT_BASE_URL).strip().rstrip("/")
    return base or DEFAULT_BASE_URL


def build_post_response_actions(base_url, token_ref, response_ref, notification_ref, ns, tag):
    """Build V3 Reminder + Explicit Trip Quick-Assign actions after /api/ingest or /api/voice-capture."""
    base = normalize_base_url(base_url)

    def u(name):
        return make_uuid(ns, f"{tag}-{name}")

    u_rem_title = u("rem-title")
    u_rem_due = u("rem-due")
    g_rem = u("g-rem")
    g_rem_due = u("g-rem-due")
    u_rem_if0, u_rem_if2 = u("rem-if0"), u("rem-if2")
    u_due_if0, u_due_else, u_due_if2 = u("due-if0"), u("due-else"), u("due-if2")
    u_detect_date = u("detect-date")
    u_add_rem_due, u_add_rem_nodue = u("add-rem-due"), u("add-rem-nodue")

    u_trip_dict = u("trip-dict")
    u_trip_id = u("trip-id")
    u_trip_members = u("trip-members")
    u_trip_name = u("trip-name")
    g_trip = u("g-trip")
    u_trip_if0, u_trip_if2 = u("trip-if0"), u("trip-if2")

    g_menu = u("g-menu")
    menu_items = [
        "我付 · 全员 AA",
        "仅自己（记个人私账）",
        "自选付款人 & 勾选参与人…",
    ]
    u_menu0 = u("menu0")
    u_case1, u_qa_all, u_qa_all_n, u_qa_all_show = u("c1"), u("qa-all"), u("qa-all-n"), u("qa-all-show")
    u_case2, u_qa_per, u_qa_per_n, u_qa_per_show = u("c2"), u("qa-per"), u("qa-per-n"), u("qa-per-show")
    u_case3 = u("c3")
    u_pick_payer, u_pick_parts, u_join_parts = u("pick-payer"), u("pick-parts"), u("join-parts")
    u_qa_cus, u_qa_cus_n, u_qa_cus_show = u("qa-cus"), u("qa-cus-n"), u("qa-cus-show")
    u_menu2 = u("menu2")

    ref_rem_title = action_output(u_rem_title, "Dictionary Value")
    ref_rem_due = action_output(u_rem_due, "Dictionary Value")
    ref_trip_dict = action_output(u_trip_dict, "Dictionary Value")
    ref_trip_id = action_output(u_trip_id, "Dictionary Value")
    ref_trip_members = action_output(u_trip_members, "Dictionary Value")
    ref_trip_name = action_output(u_trip_name, "Dictionary Value")
    ref_detected_date = action_output(u_detect_date, "Dates")

    def quick_assign_url():
        return token_parts([base + "/api/trip-expenses/", ref_trip_id, "/quick-assign"])

    def auth_headers():
        return dictionary([
            ("Content-Type", token_string(text="application/json")),
            ("X-App-Token", token_string(ref=token_ref)),
        ])

    return [
        # --- 生活待办 -> iOS 原生提醒事项 ---
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_rem_title,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "reminder_title",
            "WFInput": token_attachment(response_ref),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_rem_due,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "reminder_due_at",
            "WFInput": token_attachment(response_ref),
        }),
        conditional(g_rem, 0, u_rem_if0, {
            "WFInput": {"Type": "Variable", "Variable": token_attachment(ref_rem_title)},
            "WFCondition": CONDITION_HAS_ANY_VALUE,
        }),
        conditional(g_rem_due, 0, u_due_if0, {
            "WFInput": {"Type": "Variable", "Variable": token_attachment(ref_rem_due)},
            "WFCondition": CONDITION_HAS_ANY_VALUE,
        }),
        action("is.workflow.actions.detect.date", {
            "UUID": u_detect_date,
            "WFInput": token_attachment(ref_rem_due),
        }),
        action("is.workflow.actions.addnewreminder", {
            "UUID": u_add_rem_due,
            "WFCalendarItemTitle": token_string(ref=ref_rem_title),
            "WFAlertEnabled": "Alert",
            "WFAlertCondition": "At Time",
            "WFAlertCustomTime": token_string(ref=ref_detected_date),
        }),
        conditional(g_rem_due, 1, u_due_else),
        action("is.workflow.actions.addnewreminder", {
            "UUID": u_add_rem_nodue,
            "WFCalendarItemTitle": token_string(ref=ref_rem_title),
        }),
        conditional(g_rem_due, 2, u_due_if2),
        conditional(g_rem, 2, u_rem_if2),

        # --- 多人旅行显式确认弹窗（Q10 A + Q11 A） ---
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_trip_dict,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "trip_confirm",
            "WFInput": token_attachment(response_ref),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_trip_id,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "trip_expense_id",
            "WFInput": token_attachment(ref_trip_dict),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_trip_members,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "member_names",
            "WFInput": token_attachment(ref_trip_dict),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_trip_name,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "project_name",
            "WFInput": token_attachment(ref_trip_dict),
        }),
        conditional(g_trip, 0, u_trip_if0, {
            "WFInput": {"Type": "Variable", "Variable": token_attachment(ref_trip_id)},
            "WFCondition": CONDITION_HAS_ANY_VALUE,
        }),
        menu_header(g_menu, u_menu0, token_parts(["当前旅行 · ", ref_trip_name, "：这笔钱怎么记？"]), menu_items),

        menu_case(g_menu, u_case1, menu_items[0]),
        action("is.workflow.actions.downloadurl", {
            "UUID": u_qa_all,
            "WFURL": quick_assign_url(),
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": auth_headers(),
            "WFHTTPBodyType": "JSON",
            "WFJSONValues": dictionary([
                ("mode", token_string(text="all_me")),
            ]),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_qa_all_n,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "notification",
            "WFInput": token_attachment(action_output(u_qa_all, "Contents of URL")),
        }),
        action("is.workflow.actions.notification", {
            "UUID": u_qa_all_show,
            "WFNotificationActionTitle": "敲敲",
            "WFNotificationActionBody": token_string(ref=action_output(u_qa_all_n, "Dictionary Value")),
        }),

        menu_case(g_menu, u_case2, menu_items[1]),
        action("is.workflow.actions.downloadurl", {
            "UUID": u_qa_per,
            "WFURL": quick_assign_url(),
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": auth_headers(),
            "WFHTTPBodyType": "JSON",
            "WFJSONValues": dictionary([
                ("mode", token_string(text="personal")),
            ]),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_qa_per_n,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "notification",
            "WFInput": token_attachment(action_output(u_qa_per, "Contents of URL")),
        }),
        action("is.workflow.actions.notification", {
            "UUID": u_qa_per_show,
            "WFNotificationActionTitle": "敲敲",
            "WFNotificationActionBody": token_string(ref=action_output(u_qa_per_n, "Dictionary Value")),
        }),

        menu_case(g_menu, u_case3, menu_items[2]),
        action("is.workflow.actions.choosefromlist", {
            "UUID": u_pick_payer,
            "WFInput": token_attachment(ref_trip_members),
            "WFChooseFromListActionPrompt": "谁付的钱？",
            "WFChooseFromListActionSelectMultiple": False,
        }),
        action("is.workflow.actions.choosefromlist", {
            "UUID": u_pick_parts,
            "WFInput": token_attachment(ref_trip_members),
            "WFChooseFromListActionPrompt": "谁参与 AA？（默认全选）",
            "WFChooseFromListActionSelectMultiple": True,
            "WFChooseFromListActionSelectAllInitially": True,
        }),
        action("is.workflow.actions.text.combine", {
            "UUID": u_join_parts,
            "text": token_attachment(action_output(u_pick_parts, "Chosen Item")),
            "WFTextSeparator": "New Lines",
        }),
        action("is.workflow.actions.downloadurl", {
            "UUID": u_qa_cus,
            "WFURL": quick_assign_url(),
            "WFHTTPMethod": "POST",
            "ShowHeaders": True,
            "WFHTTPHeaders": auth_headers(),
            "WFHTTPBodyType": "JSON",
            "WFJSONValues": dictionary([
                ("mode", token_string(text="custom")),
                ("payer_name", token_string(ref=action_output(u_pick_payer, "Chosen Item"))),
                ("participant_names", token_string(ref=action_output(u_join_parts, "Combined Text"))),
            ]),
        }),
        action("is.workflow.actions.getvalueforkey", {
            "UUID": u_qa_cus_n,
            "WFGetDictionaryValueType": "Value",
            "WFDictionaryKey": "notification",
            "WFInput": token_attachment(action_output(u_qa_cus, "Contents of URL")),
        }),
        action("is.workflow.actions.notification", {
            "UUID": u_qa_cus_show,
            "WFNotificationActionTitle": "敲敲",
            "WFNotificationActionBody": token_string(ref=action_output(u_qa_cus_n, "Dictionary Value")),
        }),

        menu_end(g_menu, u_menu2),
        conditional(g_trip, 2, u_trip_if2),
    ]


def build_notify_or_error_actions(response_ref, notification_ref, ns, tag):
    """Show server notification, or a helpful error notification if empty/unreachable."""
    g_err = make_uuid(ns, f"{tag}-g-err")
    u_if0 = make_uuid(ns, f"{tag}-err-if0")
    u_err_n = make_uuid(ns, f"{tag}-err-notify")
    u_else = make_uuid(ns, f"{tag}-err-else")
    u_ok_n = make_uuid(ns, f"{tag}-ok-notify")
    u_if2 = make_uuid(ns, f"{tag}-err-if2")
    return [
        conditional(g_err, 0, u_if0, {
            "WFInput": {"Type": "Variable", "Variable": token_attachment(notification_ref)},
            "WFCondition": CONDITION_HAS_NO_VALUE,
        }),
        action("is.workflow.actions.notification", {
            "UUID": u_err_n,
            "WFNotificationActionTitle": "敲敲",
            "WFNotificationActionBody": token_string(text="⚠️ 请求失败或响应为空，请检查网络和访问口令后重试"),
        }),
        conditional(g_err, 1, u_else),
        action("is.workflow.actions.notification", {
            "UUID": u_ok_n,
            "WFNotificationActionTitle": "敲敲",
            "WFNotificationActionBody": token_string(ref=notification_ref),
        }),
        conditional(g_err, 2, u_if2),
    ]
