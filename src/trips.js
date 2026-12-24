// 旅行项目与多人记账仓储。旧的个人记账仍只存在 items 表，不强制写入本模块。
import { accountTypeFor, normalizeParticipants, parseAmount } from "./deepseek.js";
import { centsToYuan, groupExpensesByDay, settleTrip, yuanToCents } from "./split.js";
import { getItem, safeParse, updateItem } from "./repo.js";

const SELF_NAMES = /^(仅自己|只有自己|自己|仅我|我|个人|单人)$/;
const ALL_NAMES = /全员|大家|团队|所有人|我们/;

export function normalizeMemberName(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, "")
    .slice(0, 20);
}

export function parseMemberList(raw) {
  const list = Array.isArray(raw) ? raw : safeParse(raw, []);
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const row of list) {
    const name = normalizeMemberName(row && (row.name || row));
    if (!name) continue;
    const id = String((row && row.id) || "").trim() || crypto.randomUUID();
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name });
    if (out.length >= 20) break;
  }
  return out;
}

export function ensureSelfMember(members) {
  const list = parseMemberList(members);
  if (!list.some((m) => m.id === "me" || m.name === "我")) {
    list.unshift({ id: "me", name: "我" });
  } else {
    const self = list.find((m) => m.id === "me" || m.name === "我");
    if (self && self.id !== "me") self.id = "me";
    if (self) self.name = self.name || "我";
  }
  return list;
}

function unpackProject(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    members: ensureSelfMember(parseMemberList(row.members_json)),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function unpackExpense(row) {
  if (!row) return null;
  const ids = safeParse(row.participants_json, []);
  const pendingNames = safeParse(row.pending_names_json, []);
  const confirmStatus = row.confirm_status === "pending" ? "pending" : "ok";
  return {
    id: row.id,
    project_id: row.project_id,
    item_id: row.item_id || "",
    amount_cents: Number(row.amount_cents) || 0,
    amount: centsToYuan(row.amount_cents),
    payer_id: row.payer_id,
    participant_ids: Array.isArray(ids) ? ids.map(String) : [],
    category: row.category || "其他",
    merchant: row.merchant || "",
    note: row.note || "",
    occurred_at: row.occurred_at || null,
    confirm_status: confirmStatus,
    pending_names: Array.isArray(pendingNames) ? pendingNames.map((n) => normalizeMemberName(n)).filter(Boolean) : [],
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const EXPENSE_COLUMNS =
  "id, project_id, item_id, amount_cents, payer_id, participants_json, category, merchant, note, occurred_at, confirm_status, pending_names_json, created_at, updated_at";

export async function getSetting(env, key) {
  const row = await env.DB.prepare("SELECT value FROM app_settings WHERE key = ?").bind(key).first();
  return row ? String(row.value || "") : "";
}

export async function setSetting(env, key, value) {
  await env.DB.prepare(
    "INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  )
    .bind(key, String(value || ""))
    .run();
}

export async function listProjects(env) {
  const res = await env.DB.prepare("SELECT id, name, members_json, created_at, updated_at FROM projects ORDER BY updated_at DESC").all();
  return (res.results || []).map(unpackProject);
}

export async function getProject(env, id) {
  const row = await env.DB.prepare("SELECT id, name, members_json, created_at, updated_at FROM projects WHERE id = ?")
    .bind(id)
    .first();
  return unpackProject(row);
}

export async function getActiveProjectId(env) {
  return getSetting(env, "active_project_id");
}

export async function setActiveProjectId(env, id) {
  await setSetting(env, "active_project_id", id || "");
}

export async function createProject(env, { name, members }) {
  const title = String(name || "").trim().slice(0, 40);
  if (!title) {
    const err = new Error("请填写旅行名称");
    err.status = 400;
    err.code = "invalid_project";
    throw err;
  }
  const now = new Date().toISOString();
  const project = {
    id: crypto.randomUUID(),
    name: title,
    members: ensureSelfMember(members || []),
    created_at: now,
    updated_at: now,
  };
  await env.DB.prepare("INSERT INTO projects (id, name, members_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .bind(project.id, project.name, JSON.stringify(project.members), now, now)
    .run();
  await setActiveProjectId(env, project.id);
  return project;
}

export async function updateProject(env, id, patch) {
  const project = await getProject(env, id);
  if (!project) {
    const err = new Error("旅行项目不存在");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  if (patch.name !== undefined) {
    const title = String(patch.name || "").trim().slice(0, 40);
    if (!title) {
      const err = new Error("请填写旅行名称");
      err.status = 400;
      err.code = "invalid_project";
      throw err;
    }
    project.name = title;
  }
  if (patch.members !== undefined) project.members = ensureSelfMember(patch.members);
  if (patch.add_member) {
    const name = normalizeMemberName(patch.add_member);
    if (name && !project.members.some((m) => m.name === name)) {
      project.members.push({ id: name === "我" ? "me" : crypto.randomUUID(), name });
    }
  }
  project.updated_at = new Date().toISOString();
  await env.DB.prepare("UPDATE projects SET name = ?, members_json = ?, updated_at = ? WHERE id = ?")
    .bind(project.name, JSON.stringify(project.members), project.updated_at, id)
    .run();
  return project;
}

export async function listTripExpenses(env, projectId) {
  const res = await env.DB.prepare(
    "SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE project_id = ? ORDER BY created_at DESC"
  )
    .bind(projectId)
    .all();
  return (res.results || []).map(unpackExpense);
}

export async function getTripExpense(env, id) {
  const row = await env.DB.prepare("SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE id = ?")
    .bind(id)
    .first();
  return unpackExpense(row);
}

export async function getTripExpenseByItem(env, itemId) {
  const row = await env.DB.prepare("SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE item_id = ?")
    .bind(itemId)
    .first();
  return unpackExpense(row);
}

function findMemberByName(members, name) {
  const n = normalizeMemberName(name);
  if (!n) return null;
  if (SELF_NAMES.test(n)) return members.find((m) => m.id === "me") || members.find((m) => m.name === "我") || null;
  return members.find((m) => m.name === n) || null;
}

export function extractNamesFromParticipants(participants) {
  const p = normalizeParticipants(participants);
  if (SELF_NAMES.test(p.replace(/\s+/g, ""))) return ["我"];
  const names = [];
  const push = (raw) => {
    const n = normalizeMemberName(raw);
    if (!n || names.includes(n)) return;
    if (/^\d+$/.test(n) || /人$/.test(n)) return;
    names.push(SELF_NAMES.test(n) ? "我" : n);
  };
  if (/[+＋、,，&和]/.test(p)) {
    p.split(/[+＋、,，&和]/).forEach(push);
  }
  return names;
}

export function collectTripNames(data) {
  const explicit = Array.isArray(data && data.participant_names) ? data.participant_names : [];
  const fromField = extractNamesFromParticipants(data && data.participants);
  const names = [];
  for (const n of explicit.concat(fromField)) {
    const name = normalizeMemberName(n);
    if (name && !names.includes(name)) names.push(SELF_NAMES.test(name) ? "我" : name);
  }
  return names;
}

export function resolveTripAssignment(project, data, rawText) {
  const members = project.members;
  const names = collectTripNames(data);
  const blob = String((data && data.participants) || "") + " " + String(rawText || "");
  if (ALL_NAMES.test(blob) || /^全员/.test(normalizeParticipants(data && data.participants))) {
    return { participantIds: members.map((m) => m.id), pending: false, pendingNames: [] };
  }
  const ids = [];
  const pendingNames = [];
  for (const name of names) {
    const hit = findMemberByName(members, name);
    if (hit) {
      if (!ids.includes(hit.id)) ids.push(hit.id);
    } else if (!pendingNames.includes(name)) {
      pendingNames.push(name);
    }
  }
  const payerName = normalizeMemberName(data && data.payer);
  if (payerName && !findMemberByName(members, payerName) && !SELF_NAMES.test(payerName) && !pendingNames.includes(payerName)) {
    pendingNames.push(payerName);
  }
  if (pendingNames.length || !ids.length) {
    return { participantIds: ids, pending: true, pendingNames };
  }
  return { participantIds: ids, pending: false, pendingNames: [] };
}

export function resolveParticipantIds(project, data, rawText) {
  return resolveTripAssignment(project, data, rawText).participantIds;
}

export function resolvePayerId(project, data, rawText) {
  const members = project.members;
  const named = normalizeMemberName(data && data.payer);
  if (named) {
    const hit = findMemberByName(members, named);
    if (hit) return hit.id;
  }
  const text = String(rawText || "");
  for (const m of members) {
    if (m.name === "我") continue;
    const re = new RegExp(m.name + "(?:付|垫|请|买)");
    if (re.test(text)) return m.id;
  }
  if (/我(?:付|垫|请)/.test(text) || !named) {
    const self = findMemberByName(members, "我");
    return self ? self.id : members[0].id;
  }
  const self = findMemberByName(members, "我");
  return self ? self.id : members[0].id;
}

async function addProjectMember(env, project, rawName) {
  const name = normalizeMemberName(rawName);
  if (!name) return null;
  const existing = findMemberByName(project.members, name);
  if (existing) return existing;
  const member = { id: name === "我" ? "me" : crypto.randomUUID(), name: SELF_NAMES.test(name) ? "我" : name };
  project.members.push(member);
  project.updated_at = new Date().toISOString();
  await env.DB.prepare("UPDATE projects SET members_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(project.members), project.updated_at, project.id)
    .run();
  return member;
}

function isTeamExpense(data) {
  const participants = normalizeParticipants(data && data.participants);
  if (accountTypeFor(participants) === "team") return true;
  const names = Array.isArray(data && data.participant_names) ? data.participant_names : [];
  return names.filter((n) => !SELF_NAMES.test(normalizeMemberName(n))).length > 0;
}

function decorateExpense(expense, project) {
  const members = project.members;
  const byId = Object.fromEntries(members.map((m) => [m.id, m]));
  return Object.assign({}, expense, {
    payer_name: (byId[expense.payer_id] && byId[expense.payer_id].name) || expense.payer_id,
    participants: expense.participant_ids.map((id) => ({
      id,
      name: (byId[id] && byId[id].name) || id,
    })),
    confirm_status: expense.confirm_status === "pending" ? "pending" : "ok",
    pending_names: Array.isArray(expense.pending_names) ? expense.pending_names : [],
  });
}

async function syncItemTripFields(env, item, project, expense) {
  if (!item) return;
  const names = expense.participant_ids
    .map((id) => {
      const m = project.members.find((x) => x.id === id);
      return m ? m.name : "";
    })
    .filter(Boolean);
  const payer = project.members.find((m) => m.id === expense.payer_id);
  item.data = Object.assign({}, item.data, {
    project_id: project.id,
    trip_expense_id: expense.id,
    amount_cents: expense.amount_cents,
    payer: payer ? payer.name : item.data.payer || "我",
    payer_id: expense.payer_id,
    participant_ids: expense.participant_ids,
    trip_confirm: expense.confirm_status === "pending" ? "pending" : "ok",
    pending_member_names: expense.pending_names || [],
  });
  if (expense.confirm_status !== "pending") {
    item.data.participant_names = names;
    item.data.participants = names.length <= 1 && names[0] === "我" ? "仅自己" : names.join("+");
    item.data.account_type = names.length <= 1 && names[0] === "我" ? "personal" : "team";
  }
  item.updated_at = new Date().toISOString();
  await updateItem(env, item);
}

export async function attachExpenseToProject(env, item, projectId) {
  if (!item || item.category !== "expense") return null;
  const project = await getProject(env, projectId);
  if (!project) return null;
  const data = item.data || {};
  const existingEarly = item.id ? await getTripExpenseByItem(env, item.id) : null;
  if (!isTeamExpense(data) && !existingEarly && !(data.project_id && data.project_id === project.id)) return null;

  const amountCents = data.amount_cents != null ? Math.round(Number(data.amount_cents) || 0) : yuanToCents(parseAmount(data.amount));
  if (amountCents <= 0) return null;
  const existing = existingEarly;
  const keepExisting = existing && existing.confirm_status !== "pending";
  const assignment = keepExisting
    ? { participantIds: existing.participant_ids, pending: false, pendingNames: [] }
    : resolveTripAssignment(project, data, item.raw_text);
  const payerId = keepExisting ? existing.payer_id : resolvePayerId(project, data, item.raw_text);
  const now = new Date().toISOString();
  const expense = {
    id: existing ? existing.id : crypto.randomUUID(),
    project_id: project.id,
    item_id: item.id,
    amount_cents: amountCents,
    payer_id: payerId,
    participant_ids: assignment.participantIds,
    category: data.subcategory || data.expense_category || item.subcategory || "其他",
    merchant: data.merchant || "",
    note: data.note || "",
    occurred_at: data.occurred_at || item.due_at || null,
    confirm_status: assignment.pending ? "pending" : "ok",
    pending_names: assignment.pendingNames,
    created_at: existing ? existing.created_at : item.created_at || now,
    updated_at: now,
  };
  if (existing) {
    await env.DB.prepare(
      "UPDATE trip_expenses SET project_id = ?, amount_cents = ?, payer_id = ?, participants_json = ?, category = ?, merchant = ?, note = ?, occurred_at = ?, confirm_status = ?, pending_names_json = ?, updated_at = ? WHERE id = ?"
    )
      .bind(
        expense.project_id,
        expense.amount_cents,
        expense.payer_id,
        JSON.stringify(expense.participant_ids),
        expense.category,
        expense.merchant,
        expense.note,
        expense.occurred_at,
        expense.confirm_status,
        JSON.stringify(expense.pending_names || []),
        expense.updated_at,
        expense.id
      )
      .run();
  } else {
    await env.DB.prepare(
      "INSERT INTO trip_expenses (id, project_id, item_id, amount_cents, payer_id, participants_json, category, merchant, note, occurred_at, confirm_status, pending_names_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        expense.id,
        expense.project_id,
        expense.item_id,
        expense.amount_cents,
        expense.payer_id,
        JSON.stringify(expense.participant_ids),
        expense.category,
        expense.merchant,
        expense.note,
        expense.occurred_at,
        expense.confirm_status,
        JSON.stringify(expense.pending_names || []),
        expense.created_at,
        expense.updated_at
      )
      .run();
  }
  await syncItemTripFields(env, item, project, expense);
  return decorateExpense(expense, project);
}

export async function attachIngestedItems(env, items) {
  const projectId = await getActiveProjectId(env);
  if (!projectId) return [];
  const attached = [];
  for (const item of items || []) {
    const row = await attachExpenseToProject(env, item, projectId);
    if (row) attached.push(row);
  }
  return attached;
}

export async function patchTripExpense(env, id, patch) {
  const expense = await getTripExpense(env, id);
  if (!expense) {
    const err = new Error("这笔记账不存在");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  const project = await getProject(env, expense.project_id);
  if (!project) {
    const err = new Error("旅行项目不存在");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  if (patch.add_pending_member) {
    const member = await addProjectMember(env, project, patch.add_pending_member);
    if (member && !expense.participant_ids.includes(member.id)) expense.participant_ids.push(member.id);
    expense.pending_names = (expense.pending_names || []).filter((n) => n !== normalizeMemberName(patch.add_pending_member));
    if (!expense.pending_names.length && expense.participant_ids.length) expense.confirm_status = "ok";
  }
  if (patch.participant_ids !== undefined) {
    const allowed = new Set(project.members.map((m) => m.id));
    const ids = [];
    for (const raw of patch.participant_ids || []) {
      const mid = String(raw || "");
      if (allowed.has(mid) && !ids.includes(mid)) ids.push(mid);
    }
    if (!ids.length) {
      const err = new Error("至少保留一位参与人");
      err.status = 400;
      err.code = "invalid_participants";
      throw err;
    }
    expense.participant_ids = ids;
  }
  if (patch.payer_id !== undefined) {
    const payer = project.members.find((m) => m.id === patch.payer_id);
    if (!payer) {
      const err = new Error("付款人不在这个旅行里");
      err.status = 400;
      err.code = "invalid_payer";
      throw err;
    }
    expense.payer_id = payer.id;
  }
  if (patch.confirm === true || patch.confirm_status === "ok") {
    if (!expense.participant_ids.length) {
      const err = new Error("至少保留一位参与人");
      err.status = 400;
      err.code = "invalid_participants";
      throw err;
    }
    expense.confirm_status = "ok";
    expense.pending_names = [];
  }
  expense.updated_at = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE trip_expenses SET payer_id = ?, participants_json = ?, confirm_status = ?, pending_names_json = ?, updated_at = ? WHERE id = ?"
  )
    .bind(
      expense.payer_id,
      JSON.stringify(expense.participant_ids),
      expense.confirm_status === "pending" ? "pending" : "ok",
      JSON.stringify(expense.pending_names || []),
      expense.updated_at,
      expense.id
    )
    .run();
  if (expense.item_id) {
    const item = await getItem(env, expense.item_id);
    if (item) await syncItemTripFields(env, item, project, expense);
  }
  return decorateExpense(expense, project);
}

export async function deleteTripExpenseByItem(env, itemId) {
  if (!itemId) return;
  await env.DB.prepare("DELETE FROM trip_expenses WHERE item_id = ?").bind(itemId).run();
}

export async function projectBoard(env, projectId) {
  const project = await getProject(env, projectId);
  if (!project) {
    const err = new Error("旅行项目不存在");
    err.status = 404;
    err.code = "not_found";
    throw err;
  }
  const expenses = (await listTripExpenses(env, projectId)).map((e) => decorateExpense(e, project));
  const settled = settleTrip(
    project.members,
    expenses.filter((e) => e.confirm_status !== "pending")
  );
  return {
    project,
    expenses,
    days: groupExpensesByDay(expenses),
    nets: settled.nets,
    transfers: settled.transfers,
    balanced: settled.balanced,
  };
}

export async function tripOverview(env) {
  const projects = await listProjects(env);
  const activeId = await getActiveProjectId(env);
  const active = projects.find((p) => p.id === activeId) || null;
  return { projects, active_project_id: active ? active.id : "", active };
}
