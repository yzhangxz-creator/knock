// 旅行项目与多人记账仓储。旧的个人记账仍只存在 items 表，不强制写入本模块。
import { accountTypeFor, normalizeParticipants, parseAmount } from "./deepseek.js";
import { httpError } from "./http.js";
import { centsToYuan, groupExpensesByDay, settleTrip, yuanToCents } from "./split.js";
import { runReadBatch, runWriteBatch, tenantId } from "./schema.js";
import { getItem, prepareUpdateItem, safeParse } from "./repo.js";

const SELF_NAMES = /^(仅自己|只有自己|自己|仅我|我|个人|单人)$/;
const ALL_NAMES = /全员|大家|团队|所有人|我们/;

function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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
    const rawName = typeof row === "string" ? row : row && typeof row === "object" ? row.name : "";
    const name = normalizeMemberName(rawName);
    if (!name) continue;
    const id = String((row && typeof row === "object" && row.id) || "").trim() || crypto.randomUUID();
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

function prepareSetSetting(env, key, value) {
  return env.DB.prepare(
    "INSERT INTO app_settings (owner_id, key, value) VALUES (?, ?, ?) ON CONFLICT(owner_id, key) DO UPDATE SET value = excluded.value"
  ).bind(tenantId(env), key, String(value || ""));
}

export async function getSetting(env, key) {
  const row = await env.DB.prepare("SELECT value FROM app_settings WHERE owner_id = ? AND key = ?")
    .bind(tenantId(env), key)
    .first();
  return row ? String(row.value || "") : "";
}

export async function setSetting(env, key, value) {
  await prepareSetSetting(env, key, value).run();
}

export async function listProjects(env) {
  const res = await env.DB.prepare(
    "SELECT id, name, members_json, created_at, updated_at FROM projects WHERE owner_id = ? ORDER BY updated_at DESC"
  )
    .bind(tenantId(env))
    .all();
  return (res.results || []).map(unpackProject);
}

export async function getProject(env, id) {
  const row = await env.DB.prepare(
    "SELECT id, name, members_json, created_at, updated_at FROM projects WHERE id = ? AND owner_id = ?"
  )
    .bind(id, tenantId(env))
    .first();
  return unpackProject(row);
}

export async function getActiveProjectId(env) {
  return getSetting(env, "active_project_id");
}

export async function setActiveProjectId(env, id) {
  await setSetting(env, "active_project_id", id || "");
}

export async function setActiveProjectAndOverview(env, id) {
  const nextId = String(id || "").trim();
  if (nextId) {
    const owned = await getProject(env, nextId);
    if (!owned) throw httpError("旅行项目不存在", 404, "not_found");
  }
  const setStmt = prepareSetSetting(env, "active_project_id", nextId);
  const listStmt = env.DB.prepare(
    "SELECT id, name, members_json, created_at, updated_at FROM projects WHERE owner_id = ? ORDER BY updated_at DESC"
  ).bind(tenantId(env));
  let listRes;
  if (typeof env.DB.batch === "function") {
    [, listRes] = await env.DB.batch([setStmt, listStmt]);
  } else {
    await setStmt.run();
    listRes = await listStmt.all();
  }
  const projects = ((listRes && listRes.results) || []).map(unpackProject);
  const active = projects.find((p) => p.id === nextId) || null;
  return { active_project_id: nextId, projects, active };
}

export async function createProject(env, { name, members }) {
  const title = String(name || "").trim().slice(0, 40);
  if (!title) throw httpError("请填写旅行名称", 400, "invalid_project");
  const now = new Date().toISOString();
  const project = {
    id: crypto.randomUUID(),
    name: title,
    members: ensureSelfMember(members || []),
    created_at: now,
    updated_at: now,
  };
  await runWriteBatch(env, [
    env.DB.prepare("INSERT INTO projects (id, name, members_json, created_at, updated_at, owner_id) VALUES (?, ?, ?, ?, ?, ?)").bind(
      project.id,
      project.name,
      JSON.stringify(project.members),
      now,
      now,
      tenantId(env)
    ),
    prepareSetSetting(env, "active_project_id", project.id),
  ]);
  return project;
}

export async function updateProject(env, id, patch) {
  const project = await getProject(env, id);
  if (!project) throw httpError("旅行项目不存在", 404, "not_found");
  if (patch.name !== undefined) {
    const title = String(patch.name || "").trim().slice(0, 40);
    if (!title) throw httpError("请填写旅行名称", 400, "invalid_project");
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
  await env.DB.prepare("UPDATE projects SET name = ?, members_json = ?, updated_at = ? WHERE id = ? AND owner_id = ?")
    .bind(project.name, JSON.stringify(project.members), project.updated_at, id, tenantId(env))
    .run();
  return project;
}

export async function listTripExpenses(env, projectId) {
  const res = await env.DB.prepare(
    "SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE project_id = ? AND owner_id = ? ORDER BY created_at DESC"
  )
    .bind(projectId, tenantId(env))
    .all();
  return (res.results || []).map(unpackExpense);
}

export async function getTripExpense(env, id) {
  const row = await env.DB.prepare("SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE id = ? AND owner_id = ?")
    .bind(id, tenantId(env))
    .first();
  return unpackExpense(row);
}

export async function getTripExpenseByItem(env, itemId) {
  const row = await env.DB.prepare("SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE item_id = ? AND owner_id = ?")
    .bind(itemId, tenantId(env))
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
    const re = new RegExp(escapeRegex(m.name) + "(?:付|垫|请|买)");
    if (re.test(text)) return m.id;
  }
  if (/我(?:付|垫|请)/.test(text) || !named) {
    const self = findMemberByName(members, "我");
    return self ? self.id : members[0].id;
  }
  const self = findMemberByName(members, "我");
  return self ? self.id : members[0].id;
}

function addProjectMemberInMemory(members, rawName) {
  const name = normalizeMemberName(rawName);
  if (!name) return { member: null, added: false };
  const existing = findMemberByName(members, name);
  if (existing) return { member: existing, added: false };
  const member = { id: name === "我" ? "me" : crypto.randomUUID(), name: SELF_NAMES.test(name) ? "我" : name };
  members.push(member);
  return { member, added: true };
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

function prepareSyncItemTripStmt(env, item, project, expense, now) {
  if (!item) return null;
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
  item.updated_at = now || new Date().toISOString();
  return prepareUpdateItem(env, item);
}

export async function attachExpenseToProject(env, item, projectId, cachedProject) {
  if (!item || item.category !== "expense") return null;
  const project = cachedProject || (await getProject(env, projectId));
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
  const expenseStmt = existing
    ? env.DB.prepare(
        "UPDATE trip_expenses SET project_id = ?, amount_cents = ?, payer_id = ?, participants_json = ?, category = ?, merchant = ?, note = ?, occurred_at = ?, confirm_status = ?, pending_names_json = ?, updated_at = ? WHERE id = ? AND owner_id = ?"
      ).bind(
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
        expense.id,
        tenantId(env)
      )
    : env.DB.prepare(
        "INSERT INTO trip_expenses (id, project_id, item_id, amount_cents, payer_id, participants_json, category, merchant, note, occurred_at, confirm_status, pending_names_json, created_at, updated_at, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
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
        expense.updated_at,
        tenantId(env)
      );
  const itemStmt = prepareSyncItemTripStmt(env, item, project, expense, now);
  await runWriteBatch(env, [expenseStmt, itemStmt]);
  return decorateExpense(expense, project);
}

export async function attachIngestedItems(env, items) {
  const expenses = (items || []).filter((it) => it && it.category === "expense");
  if (!expenses.length) return [];
  const projectId = await getActiveProjectId(env);
  if (!projectId) return [];
  const project = await getProject(env, projectId);
  if (!project) return [];
  const attached = [];
  for (const item of expenses) {
    const row = await attachExpenseToProject(env, item, projectId, project);
    if (row) attached.push(row);
  }
  return attached;
}

async function applyTripExpensePatch(env, id, patch) {
  const expense = await getTripExpense(env, id);
  if (!expense) throw httpError("这笔记账不存在", 404, "not_found");
  const project = await getProject(env, expense.project_id);
  if (!project) throw httpError("旅行项目不存在", 404, "not_found");

  // 先在内存中校验并计算全部变更，校验全部通过后再通过单次原子 batch 落库，避免半写入。
  const nextMembers = project.members.map((m) => Object.assign({}, m));
  let memberAdded = false;
  const nextExpense = Object.assign({}, expense, {
    participant_ids: (expense.participant_ids || []).slice(),
    pending_names: (expense.pending_names || []).slice(),
  });

  if (patch.add_pending_member) {
    const { member, added } = addProjectMemberInMemory(nextMembers, patch.add_pending_member);
    if (added) memberAdded = true;
    if (member && !nextExpense.participant_ids.includes(member.id)) nextExpense.participant_ids.push(member.id);
    nextExpense.pending_names = nextExpense.pending_names.filter((n) => n !== normalizeMemberName(patch.add_pending_member));
    if (!nextExpense.pending_names.length && nextExpense.participant_ids.length) nextExpense.confirm_status = "ok";
  }
  if (patch.participant_ids !== undefined) {
    if (!Array.isArray(patch.participant_ids)) throw httpError("参与人格式不正确", 400, "invalid_participants");
    const allowed = new Set(nextMembers.map((m) => m.id));
    const ids = [];
    for (const raw of patch.participant_ids) {
      const mid = String(raw || "");
      if (allowed.has(mid) && !ids.includes(mid)) ids.push(mid);
    }
    if (!ids.length) throw httpError("至少保留一位参与人", 400, "invalid_participants");
    nextExpense.participant_ids = ids;
  }
  if (patch.payer_id !== undefined) {
    const payer = nextMembers.find((m) => m.id === patch.payer_id);
    if (!payer) throw httpError("付款人不在这个旅行里", 400, "invalid_payer");
    nextExpense.payer_id = payer.id;
  }
  if (patch.confirm === true || patch.confirm_status === "ok") {
    if (!nextExpense.participant_ids.length) throw httpError("至少保留一位参与人", 400, "invalid_participants");
    nextExpense.confirm_status = "ok";
    nextExpense.pending_names = [];
  }

  const now = new Date().toISOString();
  nextExpense.updated_at = now;
  const nextProject = Object.assign({}, project, {
    members: nextMembers,
    updated_at: memberAdded ? now : project.updated_at,
  });

  const item = nextExpense.item_id ? await getItem(env, nextExpense.item_id) : null;
  const stmts = [];
  if (memberAdded) {
    stmts.push(
      env.DB.prepare("UPDATE projects SET members_json = ?, updated_at = ? WHERE id = ? AND owner_id = ?").bind(
        JSON.stringify(nextProject.members),
        nextProject.updated_at,
        nextProject.id,
        tenantId(env)
      )
    );
  }
  stmts.push(
    env.DB.prepare(
      "UPDATE trip_expenses SET payer_id = ?, participants_json = ?, confirm_status = ?, pending_names_json = ?, updated_at = ? WHERE id = ? AND owner_id = ?"
    ).bind(
      nextExpense.payer_id,
      JSON.stringify(nextExpense.participant_ids),
      nextExpense.confirm_status === "pending" ? "pending" : "ok",
      JSON.stringify(nextExpense.pending_names || []),
      nextExpense.updated_at,
      nextExpense.id,
      tenantId(env)
    )
  );
  if (item) {
    stmts.push(prepareSyncItemTripStmt(env, item, nextProject, nextExpense, now));
  }
  await runWriteBatch(env, stmts);
  return { expense: decorateExpense(nextExpense, nextProject), project: nextProject };
}

export async function patchTripExpense(env, id, patch) {
  const { expense } = await applyTripExpensePatch(env, id, patch);
  return expense;
}

export function buildProjectBoard(project, rawExpenses) {
  const expenses = (rawExpenses || []).map((e) => decorateExpense(e, project));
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

export async function patchTripExpenseWithBoard(env, id, patch) {
  const { expense, project } = await applyTripExpensePatch(env, id, patch);
  const rawExpenses = await listTripExpenses(env, project.id);
  return { expense, board: buildProjectBoard(project, rawExpenses) };
}

export function prepareDeleteTripExpenseByItem(env, itemId) {
  if (!itemId) return null;
  return env.DB.prepare("DELETE FROM trip_expenses WHERE item_id = ? AND owner_id = ?").bind(itemId, tenantId(env));
}

export async function deleteTripExpenseByItem(env, itemId) {
  const stmt = prepareDeleteTripExpenseByItem(env, itemId);
  if (stmt) await stmt.run();
}

export async function projectBoard(env, projectId) {
  const [projRes, expRes] = await runReadBatch(env, [
    env.DB.prepare("SELECT id, name, members_json, created_at, updated_at FROM projects WHERE id = ? AND owner_id = ?").bind(projectId, tenantId(env)),
    env.DB.prepare("SELECT " + EXPENSE_COLUMNS + " FROM trip_expenses WHERE project_id = ? AND owner_id = ? ORDER BY created_at DESC").bind(projectId, tenantId(env)),
  ]);
  const projRow = projRes && projRes.results && projRes.results[0];
  const project = unpackProject(projRow);
  if (!project) throw httpError("旅行项目不存在", 404, "not_found");
  const rawExpenses = ((expRes && expRes.results) || []).map(unpackExpense);
  return buildProjectBoard(project, rawExpenses);
}

export async function tripOverview(env) {
  const [projRes, settingRes] = await runReadBatch(env, [
    env.DB.prepare("SELECT id, name, members_json, created_at, updated_at FROM projects WHERE owner_id = ? ORDER BY updated_at DESC").bind(tenantId(env)),
    env.DB.prepare("SELECT value FROM app_settings WHERE owner_id = ? AND key = ?").bind(tenantId(env), "active_project_id"),
  ]);
  const projects = ((projRes && projRes.results) || []).map(unpackProject);
  const settingRow = settingRes && settingRes.results && settingRes.results[0];
  const activeId = settingRow ? String(settingRow.value || "") : "";
  const active = projects.find((p) => p.id === activeId) || null;
  return { projects, active_project_id: active ? active.id : "", active };
}
