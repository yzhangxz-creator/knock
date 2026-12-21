// 敲敲 (Knock) — 单文件版本，由 scripts/build-single.mjs 从 src/ 自动生成，请勿直接修改本文件。
// 内容与 src/index.js + src/deepseek.js + src/html.js 完全一致，可直接粘贴到 Cloudflare 控制台的代码编辑器。

// ===== src/deepseek.js =====
// 敲敲 (Knock) — DeepSeek API 客户端、提示词与结构化结果校验
// 所有密钥只在服务端从 env 读取，绝不下发到前端。

const DEEPSEEK_URL = "https://api.deepseek.com/chat/completions";
const DEFAULT_MODEL = "deepseek-flash";

const CATEGORIES = ["expense", "article", "diary", "english"];
const CATEGORY_BOOK = {
  expense: "记账本",
  article: "收藏夹",
  diary: "日记本",
  english: "英语本",
};
const EXPENSE_CATEGORIES = ["餐饮", "交通", "购物", "日用", "娱乐", "医疗", "办公", "其他"];

class DeepSeekError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "DeepSeekError";
    this.status = status;
  }
}

/* ----------------------------- 基础工具 ----------------------------- */

function str(v, max = 2000) {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return "";
  return String(v).trim().slice(0, max);
}

function strList(v, maxItems, maxLen) {
  let arr = v;
  if (typeof arr === "string") arr = arr.split(/[\n,，、;；]+/);
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const x of arr) {
    const s = str(x, maxLen);
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

// 标签统一存储为不带 # 的字符串；前端展示时统一加上 #
function normalizeTags(v) {
  let arr = v;
  if (typeof arr === "string") arr = arr.split(/[\s,，、;；]+/);
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const x of arr) {
    const s = str(x, 40).replace(/^[#＃]+/, "").replace(/\s+/g, "").slice(0, 20);
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= 8) break;
  }
  return out;
}

function parseAmount(v) {
  if (typeof v === "number" && Number.isFinite(v)) return Math.round(Math.abs(v) * 100) / 100;
  if (typeof v === "string") {
    const m = v.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    if (m) return Math.round(Math.abs(parseFloat(m[0])) * 100) / 100;
  }
  return 0;
}

// 参与人 → 账本类型：仅自己 = 个人私账，其余 = 团队公账
function accountTypeFor(participants) {
  const p = str(participants, 60).replace(/\s+/g, "");
  if (!p) return "personal";
  if (/^(仅自己|只有自己|自己|仅我|我|个人|单人)$/.test(p)) return "personal";
  return "team";
}

function normalizeParticipants(v) {
  const p = str(v, 60).replace(/\s+/g, "");
  if (!p) return "仅自己";
  if (/^(只有自己|自己|仅我|我|个人|单人)$/.test(p)) return "仅自己";
  return p;
}

function firstLine(text, max = 24) {
  const line = String(text || "").split(/\n/).map((s) => s.trim()).find(Boolean) || "未命名";
  return line.length > max ? line.slice(0, max) + "…" : line;
}

/* --------------------------- JSON 防御性解析 --------------------------- */

// 从模型输出中提取 JSON 对象：兼容 ```json 代码块、前后多余文字
function extractJson(text) {
  if (text && typeof text === "object") return text;
  let s = String(text || "").trim();
  if (!s) throw new DeepSeekError("AI 返回了空内容，请重试");
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  try {
    return JSON.parse(s);
  } catch (_) {
    /* 继续尝试截取 */
  }
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const candidate = s.slice(start, end + 1);
    try {
      return JSON.parse(candidate);
    } catch (_) {
      try {
        return JSON.parse(candidate.replace(/,\s*([}\]])/g, "$1"));
      } catch (_) {
        /* 失败 */
      }
    }
  }
  throw new DeepSeekError("AI 返回的内容不是有效 JSON，请重试");
}

/* --------------------------- 调用 DeepSeek --------------------------- */

async function callDeepSeek(env, messages, { maxTokens = 2000, thinking = "disabled", timeoutMs = 60000 } = {}) {
  const apiKey = env && env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new DeepSeekError("服务端还没有配置 DEEPSEEK_API_KEY", 500);
  const model = (env && env.DEEPSEEK_MODEL) || DEFAULT_MODEL;

  const body = {
    model,
    messages,
    response_format: { type: "json_object" },
    max_tokens: maxTokens,
    stream: false,
    // deepseek-flash 默认开启思考模式；归档追求速度，关闭思考。复盘需要综合归纳，开启低强度思考。
    thinking: { type: thinking },
  };
  if (thinking === "disabled") body.temperature = 0.2;
  else body.reasoning_effort = "low";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    if (e && e.name === "AbortError") throw new DeepSeekError("DeepSeek 响应超时，请稍后重试", 504);
    throw new DeepSeekError("无法连接 DeepSeek 服务，请稍后重试", 502);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let detail = "";
    try {
      const errJson = await res.json();
      detail = (errJson && errJson.error && (errJson.error.message || errJson.error)) || "";
    } catch (_) {
      /* 忽略 */
    }
    if (res.status === 401) throw new DeepSeekError("DeepSeek API Key 无效，请检查 DEEPSEEK_API_KEY", 502);
    if (res.status === 402) throw new DeepSeekError("DeepSeek 账户余额不足，请前往 DeepSeek 开放平台充值", 502);
    if (res.status === 429) throw new DeepSeekError("DeepSeek 请求太频繁，请稍后再试", 502);
    throw new DeepSeekError("DeepSeek 调用失败（" + res.status + "）" + (detail ? "：" + String(detail).slice(0, 120) : ""), 502);
  }

  let data;
  try {
    data = await res.json();
  } catch (_) {
    throw new DeepSeekError("DeepSeek 返回了无法解析的响应", 502);
  }
  const choice = data && data.choices && data.choices[0];
  const content = choice && choice.message ? choice.message.content : "";
  if (!content || !String(content).trim()) {
    if (choice && choice.finish_reason === "length") throw new DeepSeekError("AI 输出被截断，请缩小复盘范围后重试", 502);
    throw new DeepSeekError("AI 返回了空内容，请重试", 502);
  }
  return extractJson(content);
}

/* ------------------------------ 归档解析 ------------------------------ */

function buildIngestPrompt(now = new Date()) {
  // 北京时间，方便模型理解“今天/昨天”
  const bj = new Date(now.getTime() + 8 * 3600 * 1000);
  const today = bj.toISOString().slice(0, 10);
  return [
    "你是「敲敲」个人收集箱的归档助手。用户发来的是 iPhone 截屏 OCR 文字或随手输入的文字，可能夹杂页面按钮、状态栏、广告等无关内容。",
    "请判断内容属于以下 4 类之一，并只输出一个 JSON 对象，不要输出任何解释或 Markdown。",
    "",
    "今天是 " + today + "（北京时间）。",
    "",
    "【分类规则】",
    "1. expense 记账：支付成功页、账单、订单、收款记录、转账记录，或用户口述的一笔消费（如“午饭花了35”）。",
    "2. article 好文/观点收藏：文章、帖子、评论区观点、教程、资讯等别人写的内容。",
    "3. english 英语学习：以英语单词、短语、句子为主，或中英对照的学习内容。",
    "4. diary 日记/随想：用户自己的想法、心情、备忘、灵感、计划等。无法判断时归入此类。",
    "",
    "【输出格式】",
    "expense：",
    '{"category":"expense","amount":38.00,"merchant":"星巴克","expense_category":"餐饮","participants":"仅自己","note":"拿铁一杯","tags":["咖啡"]}',
    "- amount 为数字，只取实际支付金额。忽略余额、原价、优惠金额、积分、找零等干扰数字；有“实付/实际支付/付款金额”时以它为准。无法判断时填 0。",
    "- merchant 为商户或收款方名称，没有则填简短描述。",
    "- expense_category 只能是：餐饮、交通、购物、日用、娱乐、医疗、办公、其他。",
    "- participants 默认“仅自己”。只有文字明确提到和别人一起、AA、聚餐分摊、团队/团建等，才填写如“全员5人”“我+小王”。",
    "",
    "article：",
    '{"category":"article","title":"标题","summary":["观点1","观点2","观点3"],"tags":["标签1","标签2"]}',
    "- 剔除“关注、点赞、分享、评论、展开全文、收藏”等页面按钮和无关文字。",
    "- title 为文章标题；没有标题时自己概括一个，不超过 30 字。",
    "- summary 为 1～3 条核心观点，每条一句话。",
    "",
    "diary：",
    '{"category":"diary","title":"标题","polished_text":"整理后的随想","tags":["标签"]}',
    "- polished_text 整理成通顺、有条理的文字，保留原意和第一人称，不添加原文没有的事实。",
    "- title 不超过 20 字。",
    "",
    "english：",
    '{"category":"english","title":"主题","expressions":[{"term":"serendipity","translation":"意外发现美好事物的运气","context":"常用于形容偶然的幸运邂逅，语气积极","example":"Finding that café was pure serendipity."}],"tags":["标签"]}',
    "- expressions 提取值得学习的单词、短语或句子；translation 为中文翻译，context 为地道的语境/用法解释，example 为一个实用英文例句。",
    "",
    "tags 为 1～4 个简短中文或英文标签，不带 # 号。所有字段都必须给出。",
  ].join("\n");
}

function normalizeCategory(v) {
  const s = str(v, 30).toLowerCase();
  if (CATEGORIES.includes(s)) return s;
  if (/记账|账|消费|支出|expense|bill/.test(s)) return "expense";
  if (/收藏|文章|好文|观点|article/.test(s)) return "article";
  if (/英语|英文|单词|english/.test(s)) return "english";
  return "diary";
}

function normalizeExpenseCategory(v) {
  const s = str(v, 20);
  if (EXPENSE_CATEGORIES.includes(s)) return s;
  if (/餐|饭|咖啡|奶茶|外卖|吃|饮|食/.test(s)) return "餐饮";
  if (/交通|打车|地铁|公交|火车|机票|油|停车|出行/.test(s)) return "交通";
  if (/购物|衣|鞋|数码|淘宝|京东/.test(s)) return "购物";
  if (/日用|超市|生活|家居/.test(s)) return "日用";
  if (/娱乐|电影|游戏|演出|旅游/.test(s)) return "娱乐";
  if (/医|药|健康/.test(s)) return "医疗";
  if (/办公|学习|书|课程/.test(s)) return "办公";
  return "其他";
}

// 把模型结果整理成固定结构，缺字段时给出合理默认值
function normalizeStructured(parsed, rawText) {
  const obj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  const category = normalizeCategory(obj.category || obj.type);
  const tags = normalizeTags(obj.tags);
  let data;
  if (category === "expense") {
    const participants = normalizeParticipants(obj.participants);
    data = {
      amount: parseAmount(obj.amount),
      merchant: str(obj.merchant, 60) || "未命名商户",
      expense_category: normalizeExpenseCategory(obj.expense_category || obj.expense_type),
      participants,
      account_type: accountTypeFor(participants),
      note: str(obj.note, 300),
    };
  } else if (category === "article") {
    let summary = strList(obj.summary || obj.key_points || obj.points, 3, 300);
    if (!summary.length) summary = [firstLine(rawText, 80)];
    data = {
      title: str(obj.title, 80) || firstLine(rawText, 30),
      summary,
    };
  } else if (category === "english") {
    let list = obj.expressions || obj.words || obj.items;
    if (!Array.isArray(list)) list = [];
    const expressions = list
      .map((e) => {
        if (typeof e === "string") return { term: str(e, 200), translation: "", context: "", example: "" };
        if (!e || typeof e !== "object") return null;
        return {
          term: str(e.term || e.word || e.phrase || e.expression, 200),
          translation: str(e.translation || e.meaning || e.chinese, 300),
          context: str(e.context || e.usage || e.explanation, 500),
          example: str(e.example || e.sentence, 500),
        };
      })
      .filter((e) => e && e.term)
      .slice(0, 20);
    if (!expressions.length) {
      expressions.push({ term: firstLine(rawText, 60), translation: "", context: "", example: "" });
    }
    data = {
      title: str(obj.title, 80) || expressions[0].term,
      expressions,
    };
  } else {
    data = {
      title: str(obj.title, 80) || firstLine(rawText, 20),
      polished_text: str(obj.polished_text || obj.content || obj.text, 5000) || String(rawText || "").trim(),
    };
  }
  return { category, data, tags };
}

function formatMoney(n) {
  return "¥" + (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
}

function buildNotification(category, data) {
  const book = CATEGORY_BOOK[category] || "收集箱";
  let label = "";
  if (category === "expense") label = (data.merchant || "") + " " + formatMoney(data.amount);
  else if (category === "english") label = (data.expressions && data.expressions[0] && data.expressions[0].term) || data.title || "";
  else label = data.title || "";
  label = String(label).trim();
  if (label.length > 30) label = label.slice(0, 30) + "…";
  return "✅ 已归档到" + book + (label ? " · " + label : "");
}

async function analyzeText(env, text) {
  const parsed = await callDeepSeek(
    env,
    [
      { role: "system", content: buildIngestPrompt() },
      { role: "user", content: "请归档以下内容：\n\n" + text },
    ],
    { maxTokens: 2000, thinking: "disabled", timeoutMs: 45000 }
  );
  return normalizeStructured(parsed, text);
}

/* ------------------------------ 二次复盘 ------------------------------ */

function reviewKind(category) {
  if (category === "article") return "outline";
  if (category === "english") return "quiz";
  if (category === "expense") return "expense_report";
  return "summary";
}

const REVIEW_TITLES = {
  outline: "复习提纲",
  quiz: "英语口语小测验",
  expense_report: "消费分析报告",
  summary: "阶段复盘",
};

function itemForReview(it) {
  const base = { 时间: it.created_at, 标签: it.tags };
  const d = it.data || {};
  if (it.category === "expense") {
    return Object.assign(base, {
      金额: d.amount,
      商户: d.merchant,
      消费分类: d.expense_category,
      参与人: d.participants,
      账本: d.account_type === "team" ? "团队公账" : "个人私账",
      备注: d.note,
    });
  }
  if (it.category === "article") return Object.assign(base, { 标题: d.title, 核心观点: d.summary });
  if (it.category === "english") return Object.assign(base, { 主题: d.title, 表达: d.expressions });
  return Object.assign(base, { 标题: d.title, 内容: d.polished_text });
}

// 估算团队消费的参与人数
function participantCount(participants) {
  const p = str(participants, 60).replace(/\s+/g, "");
  if (accountTypeFor(p) === "personal") return 1;
  const m = p.match(/(\d+)\s*[人位个]/);
  if (m) return Math.max(2, parseInt(m[1], 10));
  const cn = { 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
  const mc = p.match(/([两二三四五六七八九十])[人位个]/);
  if (mc) return cn[mc[1]];
  if (/[+＋、,，&和]/.test(p)) {
    const parts = p.split(/[+＋、,，&和]/).filter(Boolean);
    if (parts.length >= 2) return parts.length;
  }
  if (/全员|大家|团队|所有人/.test(p)) return 5;
  return 2;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

// 服务端精确计算消费统计与 AA 分账（假设团队公账都由“我”先垫付）
function computeExpenseStats(items) {
  const expenses = items.filter((it) => it.category === "expense");
  let total = 0;
  let personal = 0;
  let team = 0;
  const byCategory = {};
  const groups = {};
  for (const it of expenses) {
    const d = it.data || {};
    const amount = parseAmount(d.amount);
    total += amount;
    const cat = d.expense_category || "其他";
    byCategory[cat] = round2((byCategory[cat] || 0) + amount);
    if (d.account_type === "team") {
      team += amount;
      const key = normalizeParticipants(d.participants);
      if (!groups[key]) groups[key] = { participants: key, count: participantCount(key), amount: 0, items: 0 };
      groups[key].amount += amount;
      groups[key].items += 1;
    } else {
      personal += amount;
    }
  }
  const settlements = Object.values(groups).map((g) => {
    const perPerson = round2(g.amount / g.count);
    return {
      participants: g.participants,
      count: g.count,
      items: g.items,
      amount: round2(g.amount),
      per_person: perPerson,
      my_share: perPerson,
      others_owe_me: round2(g.amount - perPerson),
    };
  });
  const othersOweMe = round2(settlements.reduce((s, x) => s + x.others_owe_me, 0));
  return {
    count: expenses.length,
    total: round2(total),
    personal_total: round2(personal),
    team_total: round2(team),
    by_category: Object.entries(byCategory)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
    aa: {
      assumption: "假设团队公账均由“我”先垫付，按参与人数平均分摊",
      settlements,
      others_owe_me_total: othersOweMe,
    },
  };
}

function buildReviewPrompt(kind) {
  const common = "你是「敲敲」的复盘助手。下面是用户收集箱里的记录（JSON）。请只输出一个 JSON 对象，不要输出 Markdown 代码块或额外解释。内容使用简体中文。";
  if (kind === "outline") {
    return [
      common,
      "任务：把收藏的好文/观点整理成结构化复习提纲或知识课件。",
      "输出格式：",
      '{"title":"提纲标题","overview":"一段总体概述","sections":[{"heading":"章节标题","points":["要点1","要点2"]}],"key_takeaways":["核心结论"],"review_questions":["复习问题"]}',
      "要求：合并重复观点，按主题归类；sections 2～6 个，每个 2～5 条要点；review_questions 2～5 个，用于自测。",
    ].join("\n");
  }
  if (kind === "quiz") {
    return [
      common,
      "任务：根据记录中的英语单词、短语和句子，出 5 道互动口语小测验，帮助用户开口练习。",
      "输出格式：",
      '{"title":"测验标题","quiz":[{"question":"题目（可用中文情景描述，要求用英语说出）","hint":"提示，可给出关键词或句型","reference_answer":"参考英文回答","explanation":"中文讲解：用法、地道表达或常见错误"}]}',
      "要求：quiz 必须正好 5 道；尽量覆盖不同的词和表达；优先情景对话、翻译句子、用指定表达造句等口语题型。如果素材不足 5 个，可围绕已有表达从不同角度出题。",
    ].join("\n");
  }
  if (kind === "expense_report") {
    return [
      common,
      "任务：分析记账记录，写一份消费分析报告，并给出 AA 分账结算建议。",
      "服务端已经算好了精确统计 stats（含分类合计、个人私账/团队公账合计、按参与人分组的 AA 分账），请直接引用这些数字，不要自己重新计算或改动数字。",
      "输出格式：",
      '{"title":"报告标题","overview":"总体消费情况概述","insights":["消费洞察1","消费洞察2"],"suggestions":["节省或记账建议"],"settlement_advice":["AA 分账结算建议，写清楚谁应给谁多少钱"]}',
      "要求：insights 2～5 条；没有团队公账时，settlement_advice 说明本期无需 AA 结算。",
    ].join("\n");
  }
  return [
    common,
    "任务：对这段时间的记录做阶段复盘总结，并给出可执行的行动建议。",
    "输出格式：",
    '{"title":"复盘标题","overview":"总体概述","highlights":["这段时间的重点或反复出现的主题"],"sections":[{"heading":"主题","points":["要点"]}],"suggestions":["行动建议"]}',
    "要求：highlights 2～5 条；sections 0～5 个；suggestions 2～5 条，具体可执行。",
  ].join("\n");
}

function normalizeSections(v) {
  if (!Array.isArray(v)) return [];
  return v
    .map((s) => {
      if (typeof s === "string") return { heading: "", points: [str(s, 500)] };
      if (!s || typeof s !== "object") return null;
      return {
        heading: str(s.heading || s.title, 100),
        points: strList(s.points || s.bullets || s.items || s.content, 10, 500),
      };
    })
    .filter((s) => s && (s.heading || s.points.length))
    .slice(0, 10);
}

function normalizeReview(kind, parsed, stats) {
  const obj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  const title = str(obj.title, 80) || REVIEW_TITLES[kind];
  if (kind === "quiz") {
    let list = obj.quiz || obj.questions || obj.items;
    if (!Array.isArray(list) && Array.isArray(parsed)) list = parsed;
    if (!Array.isArray(list)) list = [];
    const quiz = list
      .map((q) => {
        if (!q || typeof q !== "object") return null;
        return {
          question: str(q.question || q.prompt, 500),
          hint: str(q.hint, 300),
          reference_answer: str(q.reference_answer || q.answer, 800),
          explanation: str(q.explanation, 800),
        };
      })
      .filter((q) => q && q.question)
      .slice(0, 5);
    return { kind, title, quiz };
  }
  if (kind === "outline") {
    return {
      kind,
      title,
      overview: str(obj.overview || obj.summary, 1000),
      sections: normalizeSections(obj.sections),
      key_takeaways: strList(obj.key_takeaways || obj.takeaways, 8, 300),
      review_questions: strList(obj.review_questions || obj.questions, 8, 300),
    };
  }
  if (kind === "expense_report") {
    return {
      kind,
      title,
      overview: str(obj.overview || obj.summary, 1000),
      insights: strList(obj.insights, 8, 400),
      suggestions: strList(obj.suggestions || obj.advice, 8, 400),
      settlement_advice: strList(obj.settlement_advice || obj.settlement, 8, 400),
      stats,
    };
  }
  return {
    kind,
    title,
    overview: str(obj.overview || obj.summary, 1000),
    highlights: strList(obj.highlights, 8, 400),
    sections: normalizeSections(obj.sections),
    suggestions: strList(obj.suggestions || obj.advice || obj.actions, 8, 400),
  };
}

async function generateReview(env, { category, items, rangeLabel, tag }) {
  const kind = reviewKind(category);
  const stats = kind === "expense_report" ? computeExpenseStats(items) : null;
  const payload = {
    范围: rangeLabel,
    标签: tag || "不限",
    记录数: items.length,
    记录: items.map(itemForReview),
  };
  if (stats) payload.stats = stats;
  const parsed = await callDeepSeek(
    env,
    [
      { role: "system", content: buildReviewPrompt(kind) },
      { role: "user", content: JSON.stringify(payload) },
    ],
    { maxTokens: kind === "quiz" ? 3000 : 4000, thinking: kind === "quiz" ? "disabled" : "enabled", timeoutMs: 90000 }
  );
  const result = normalizeReview(kind, parsed, stats);
  if (kind === "quiz" && result.quiz.length === 0) throw new DeepSeekError("AI 没有生成测验题，请重试", 502);
  return result;
}

// ===== src/html.js =====
// 敲敲 (Knock) — 前端单页应用（自包含 HTML/CSS/JS，由 Worker 在 / 返回）

const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="敲敲">
<meta name="theme-color" content="#FAF9F6">
<meta name="format-detection" content="telephone=no">
<meta name="robots" content="noindex, nofollow">
<title>敲敲</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='#FAF9F6'/%3E%3Crect x='19' y='12' width='26' height='40' rx='5' fill='#C2623A'/%3E%3Ccircle cx='38' cy='32' r='2.6' fill='#FAF9F6'/%3E%3Cpath d='M12 24a11 11 0 0 0 0 16' stroke='#C2623A' stroke-width='3.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="apple-touch-icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='#FAF9F6'/%3E%3Crect x='19' y='12' width='26' height='40' rx='5' fill='#C2623A'/%3E%3Ccircle cx='38' cy='32' r='2.6' fill='#FAF9F6'/%3E%3Cpath d='M12 24a11 11 0 0 0 0 16' stroke='#C2623A' stroke-width='3.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<style>
:root {
  --paper: #FAF9F6;
  --card: #FFFFFF;
  --ink: #2B2825;
  --ink-2: #5F5A54;
  --muted: #948E86;
  --line: #ECE8E1;
  --line-strong: #DDD7CD;
  --accent: #C2623A;
  --accent-ink: #A34E2B;
  --accent-soft: #F8EBE3;
  --danger: #B3402F;
  --expense: #B8612F; --expense-bg: #FBEFE6;
  --article: #3F6B8A; --article-bg: #EAF1F6;
  --diary: #5E7A4E;  --diary-bg: #EEF3E9;
  --english: #7A5A9A; --english-bg: #F1ECF6;
  --team: #8A5A1E; --team-bg: #FBF1DC;
  --personal: #4F6B5A; --personal-bg: #EAF1EC;
  --shadow: 0 1px 2px rgba(43, 40, 37, 0.04), 0 6px 20px rgba(43, 40, 37, 0.05);
  --radius: 18px;
  --sat: env(safe-area-inset-top, 0px);
  --sab: env(safe-area-inset-bottom, 0px);
}
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; padding: 0; }
body {
  background: var(--paper);
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif;
  font-size: 16px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  min-height: 100dvh;
}
button, input, textarea, select { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
[hidden] { display: none !important; }

.app { max-width: 680px; margin: 0 auto; padding: calc(var(--sat) + 14px) 16px calc(var(--sab) + 48px); }

/* 顶栏 */
.top { display: flex; align-items: center; justify-content: space-between; padding: 4px 2px 14px; }
.brand { display: flex; align-items: center; gap: 9px; font-size: 22px; font-weight: 700; letter-spacing: 0.02em; }
.brand svg { width: 28px; height: 28px; }
.top-actions { display: flex; align-items: center; gap: 6px; }
.btn-review {
  display: inline-flex; align-items: center; gap: 6px;
  background: var(--ink); color: #fff; border-radius: 999px;
  padding: 8px 15px; font-size: 14px; font-weight: 600;
  transition: transform .12s ease, opacity .12s ease;
}
.btn-review:active { transform: scale(0.97); }
.icon-btn {
  width: 38px; height: 38px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--ink-2);
}
.icon-btn:hover { background: rgba(43,40,37,0.05); }
.icon-btn svg { width: 20px; height: 20px; }

/* 输入 */
.composer {
  background: var(--card); border: 1px solid var(--line); border-radius: var(--radius);
  padding: 12px 12px 10px 14px; box-shadow: var(--shadow);
}
.composer textarea {
  width: 100%; border: 0; resize: none; background: transparent; outline: none;
  min-height: 52px; max-height: 220px; font-size: 16px; line-height: 1.5; padding: 2px 0;
}
.composer textarea::placeholder { color: #B3ADA4; }
.composer-row { display: flex; justify-content: flex-end; align-items: center; }
.btn-primary {
  background: var(--accent); color: #fff; border-radius: 999px; padding: 8px 18px;
  font-size: 15px; font-weight: 600; transition: transform .12s ease, opacity .12s ease;
}
.btn-primary:disabled { opacity: .45; cursor: default; }
.btn-primary:not(:disabled):active { transform: scale(0.97); }
.btn-ghost {
  border: 1px solid var(--line-strong); border-radius: 999px; padding: 8px 16px; font-size: 15px; color: var(--ink-2); background: var(--card);
}
.btn-danger { color: var(--danger); border: 1px solid #EBCFC9; border-radius: 999px; padding: 8px 16px; font-size: 15px; background: #fff; }

/* 筛选 */
.filters { margin-top: 18px; }
.pills { display: flex; gap: 7px; overflow-x: auto; padding: 2px 2px 4px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
.pills::-webkit-scrollbar { display: none; }
.pill {
  flex: 0 0 auto; border-radius: 999px; padding: 7px 13px; font-size: 14px; font-weight: 500;
  color: var(--ink-2); background: transparent; border: 1px solid var(--line-strong);
  transition: background .15s ease, color .15s ease, border-color .15s ease;
}
.pill[aria-pressed="true"] { background: var(--ink); color: #fff; border-color: var(--ink); }
.search { position: relative; margin-top: 10px; }
.search input {
  width: 100%; border: 1px solid var(--line); background: var(--card); border-radius: 14px;
  padding: 10px 38px 10px 38px; font-size: 15px; outline: none;
}
.search input:focus { border-color: var(--line-strong); }
.search .s-ico { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: var(--muted); width: 17px; height: 17px; }
.search .s-clear { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); width: 30px; height: 30px; border-radius: 999px; color: var(--muted); font-size: 18px; }
.active-tag {
  display: inline-flex; align-items: center; gap: 6px; margin-top: 10px;
  background: var(--accent-soft); color: var(--accent-ink); border-radius: 999px; padding: 5px 8px 5px 12px; font-size: 14px; font-weight: 500;
}
.active-tag button { color: var(--accent-ink); width: 20px; height: 20px; border-radius: 999px; font-size: 16px; line-height: 1; }

/* 记账统计 */
.stats {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 14px;
}
.stat { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 12px 12px 11px; }
.stat .k { font-size: 12.5px; color: var(--muted); }
.stat .v { font-size: 18px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
.stat.main .v { color: var(--accent-ink); }

/* 列表 */
.list { display: flex; flex-direction: column; gap: 12px; margin-top: 14px; }
.empty { text-align: center; color: var(--muted); padding: 56px 0; font-size: 15px; }
.card {
  background: var(--card); border: 1px solid var(--line); border-radius: var(--radius);
  padding: 14px 16px 13px; box-shadow: var(--shadow); cursor: pointer;
  transition: transform .12s ease;
}
.card:active { transform: scale(0.995); }
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.badge { font-size: 12px; font-weight: 600; border-radius: 7px; padding: 2px 7px; line-height: 1.5; }
.badge.expense { color: var(--expense); background: var(--expense-bg); }
.badge.article { color: var(--article); background: var(--article-bg); }
.badge.diary { color: var(--diary); background: var(--diary-bg); }
.badge.english { color: var(--english); background: var(--english-bg); }
.badge.personal { color: var(--personal); background: var(--personal-bg); }
.badge.team { color: var(--team); background: var(--team-bg); }
.badge.neutral { color: var(--ink-2); background: #F3F0EB; }
.time { font-size: 12.5px; color: var(--muted); white-space: nowrap; }

.exp-main { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.exp-merchant { font-size: 17px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.exp-amount { font-size: 20px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; letter-spacing: -0.01em; }
.exp-note { color: var(--ink-2); font-size: 14px; margin-top: 2px; }
.participants { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 11px; }
.pchip {
  border: 1px solid var(--line-strong); border-radius: 999px; padding: 4px 11px; font-size: 13px; color: var(--ink-2); background: #fff;
  transition: background .12s ease, color .12s ease;
}
.pchip[aria-pressed="true"] { background: var(--accent-soft); border-color: #EBCFBF; color: var(--accent-ink); font-weight: 600; }
.pchip-input { border: 1px solid var(--accent); border-radius: 999px; padding: 3px 11px; font-size: 13px; width: 120px; outline: none; }

.title { font-size: 17px; font-weight: 650; line-height: 1.4; }
.points { margin: 8px 0 0; padding-left: 18px; color: var(--ink-2); font-size: 14.5px; }
.points li { margin: 3px 0; }
.diary-text { color: var(--ink-2); font-size: 15px; margin-top: 6px; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; }
.expr { margin-top: 8px; }
.expr + .expr { border-top: 1px dashed var(--line); padding-top: 8px; }
.expr .term { font-weight: 650; font-size: 16px; }
.expr .trans { color: var(--ink-2); font-size: 14.5px; }
.expr .ctx { color: var(--muted); font-size: 13.5px; margin-top: 2px; }
.expr .ex { font-size: 14px; color: var(--ink-2); margin-top: 3px; font-style: italic; }

.tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.tag { font-size: 13px; color: var(--accent-ink); background: transparent; padding: 0; }
.tag:hover { text-decoration: underline; }

/* 提示条 */
.toasts {
  position: fixed; left: 0; right: 0; top: calc(var(--sat) + 66px); z-index: 80;
  display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; padding: 0 16px;
}
.toast {
  pointer-events: auto; max-width: 92vw;
  background: rgba(43, 40, 37, 0.92); color: #fff; border-radius: 999px; padding: 10px 18px;
  font-size: 14.5px; font-weight: 500; box-shadow: 0 8px 24px rgba(43,40,37,0.18);
  opacity: 0; transform: translateY(-10px); transition: opacity .22s ease, transform .22s ease;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.toast.show { opacity: 1; transform: translateY(0); }
.toast.error { background: rgba(150, 52, 38, 0.94); }

/* 弹层 */
.overlay {
  position: fixed; inset: 0; z-index: 60; background: rgba(43, 40, 37, 0.32);
  display: flex; align-items: flex-end; justify-content: center;
  opacity: 0; transition: opacity .2s ease;
}
.overlay.show { opacity: 1; }
.sheet {
  background: var(--paper); width: 100%; max-width: 680px; max-height: 92dvh; overflow-y: auto;
  border-radius: 22px 22px 0 0; padding: 10px 18px calc(var(--sab) + 22px);
  transform: translateY(24px); transition: transform .24s cubic-bezier(.2,.8,.2,1);
  -webkit-overflow-scrolling: touch;
}
.overlay.show .sheet { transform: translateY(0); }
@media (min-width: 720px) {
  .overlay { align-items: center; }
  .sheet { border-radius: 22px; max-height: 86dvh; }
}
.grab { width: 38px; height: 5px; border-radius: 999px; background: var(--line-strong); margin: 4px auto 10px; }
.sheet-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.sheet-title { font-size: 19px; font-weight: 700; }
.close { width: 34px; height: 34px; border-radius: 999px; background: #EFEBE4; color: var(--ink-2); font-size: 20px; line-height: 1; }

.field { margin-top: 16px; }
.field > label, .field > .label { display: block; font-size: 13.5px; color: var(--muted); margin-bottom: 7px; }
.seg { display: flex; flex-wrap: wrap; gap: 8px; }
.seg .pill { background: var(--card); }
.seg .pill[aria-pressed="true"] { background: var(--ink); }
.input, .textarea, select.input {
  width: 100%; border: 1px solid var(--line-strong); background: var(--card); border-radius: 12px; padding: 10px 12px; font-size: 16px; outline: none;
}
.textarea { resize: vertical; min-height: 90px; line-height: 1.55; }
.raw {
  background: #F3F0EB; border-radius: 12px; padding: 12px; font-size: 14px; color: var(--ink-2);
  white-space: pre-wrap; word-break: break-word; max-height: 260px; overflow-y: auto;
}
.detail-actions { display: flex; justify-content: space-between; gap: 10px; margin-top: 22px; }
.detail-actions .right { display: flex; gap: 10px; }
.kv { display: flex; gap: 10px; align-items: baseline; }
.detail-amount { font-size: 30px; font-weight: 750; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }

/* 复盘 */
.review-form .field:first-of-type { margin-top: 4px; }
.review-go { width: 100%; margin-top: 20px; padding: 12px; font-size: 16px; }
.loading { display: flex; align-items: center; justify-content: center; gap: 10px; color: var(--ink-2); padding: 40px 0; }
.spinner { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--line-strong); border-top-color: var(--accent); animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spinner { animation-duration: 2s; } .toast, .overlay, .sheet { transition: none; } }
.result { margin-top: 22px; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px; }
.result h3 { font-size: 18px; margin: 0 0 8px; }
.result h4 { font-size: 15.5px; margin: 16px 0 6px; }
.result p { margin: 6px 0; color: var(--ink-2); }
.result ul, .result ol { margin: 4px 0 4px; padding-left: 20px; color: var(--ink-2); }
.result li { margin: 3px 0; }
.result .sub { font-size: 13px; color: var(--muted); margin-bottom: 6px; }
.tbl { width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 6px; }
.tbl th, .tbl td { text-align: left; padding: 7px 4px; border-bottom: 1px solid var(--line); }
.tbl th { color: var(--muted); font-weight: 500; font-size: 13px; }
.tbl td.num, .tbl th.num { text-align: right; font-variant-numeric: tabular-nums; }
.quiz-item { border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; margin-top: 10px; }
.quiz-q { font-weight: 600; }
.quiz-hint { color: var(--muted); font-size: 14px; margin-top: 4px; }
.quiz-toggle { margin-top: 10px; font-size: 14px; color: var(--accent-ink); font-weight: 600; }
.quiz-a { margin-top: 8px; background: var(--accent-soft); border-radius: 10px; padding: 10px 12px; font-size: 14.5px; }
.quiz-a .en { font-weight: 600; color: var(--ink); }
.quiz-a .ex { color: var(--ink-2); margin-top: 4px; }

/* 口令 */
.gate { align-items: center; padding: 16px; }
.gate .sheet { border-radius: 22px; max-width: 380px; padding: 22px 20px 20px; transform: none; }
.gate .sheet-title { margin-bottom: 14px; }
.gate .btn-primary { width: 100%; margin-top: 14px; padding: 11px; }
.gate-error { color: var(--danger); font-size: 14px; margin-top: 8px; min-height: 20px; }
.settings-row { display: flex; gap: 10px; margin-top: 8px; }
</style>
</head>
<body>
<div class="toasts" id="toasts" aria-live="polite"></div>

<main class="app">
  <header class="top">
    <div class="brand">
      <svg viewBox="0 0 64 64" aria-hidden="true"><rect x='19' y='12' width='26' height='40' rx='5' fill='#C2623A'/><circle cx='38' cy='32' r='2.6' fill='#FAF9F6'/><path d='M12 24a11 11 0 0 0 0 16' stroke='#C2623A' stroke-width='3.2' fill='none' stroke-linecap='round'/></svg>
      <span>敲敲</span>
    </div>
    <div class="top-actions">
      <button class="btn-review" id="btnReview" type="button">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/></svg>
        AI 复盘
      </button>
      <button class="icon-btn" id="btnSettings" type="button" aria-label="访问口令设置" title="访问口令设置">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
      </button>
    </div>
  </header>

  <section class="composer">
    <textarea id="input" rows="2" placeholder="粘贴文字或写点随想…" aria-label="输入要归档的内容"></textarea>
    <div class="composer-row">
      <button class="btn-primary" id="btnSend" type="button">归档</button>
    </div>
  </section>

  <section class="filters">
    <div class="pills" id="catPills" role="group" aria-label="分类筛选">
      <button class="pill" type="button" data-cat="all" aria-pressed="true">全部</button>
      <button class="pill" type="button" data-cat="expense" aria-pressed="false">记账本</button>
      <button class="pill" type="button" data-cat="article" aria-pressed="false">收藏夹</button>
      <button class="pill" type="button" data-cat="diary" aria-pressed="false">日记本</button>
      <button class="pill" type="button" data-cat="english" aria-pressed="false">英语本</button>
    </div>
    <div class="search">
      <svg class="s-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input id="search" type="search" placeholder="搜索 #标签 或关键词" aria-label="搜索标签或关键词" autocomplete="off" enterkeyhint="search">
      <button class="s-clear" id="searchClear" type="button" aria-label="清除搜索" hidden>×</button>
    </div>
    <div id="activeTag" hidden></div>
  </section>

  <section class="stats" id="stats" hidden>
    <div class="stat main"><div class="k">总支出</div><div class="v" id="stTotal">¥0.00</div></div>
    <div class="stat"><div class="k">个人私账</div><div class="v" id="stPersonal">¥0.00</div></div>
    <div class="stat"><div class="k">团队公账</div><div class="v" id="stTeam">¥0.00</div></div>
  </section>

  <section class="list" id="list" aria-live="polite"></section>
</main>

<!-- 详情 -->
<div class="overlay" id="detailOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="detailTitle">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="detailTitle">详情</div>
      <button class="close" type="button" data-close="detailOverlay" aria-label="关闭">×</button>
    </div>
    <div id="detailBody"></div>
  </div>
</div>

<!-- 复盘 -->
<div class="overlay" id="reviewOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="reviewTitle">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="reviewTitle">AI 复盘</div>
      <button class="close" type="button" data-close="reviewOverlay" aria-label="关闭">×</button>
    </div>
    <div class="review-form">
      <div class="field">
        <div class="label">时间</div>
        <div class="seg" id="rvRange">
          <button class="pill" type="button" data-v="7d" aria-pressed="true">近 7 天</button>
          <button class="pill" type="button" data-v="30d" aria-pressed="false">近 30 天</button>
          <button class="pill" type="button" data-v="all" aria-pressed="false">全部</button>
        </div>
      </div>
      <div class="field">
        <div class="label">分类</div>
        <div class="seg" id="rvCat">
          <button class="pill" type="button" data-v="all" aria-pressed="true">全部</button>
          <button class="pill" type="button" data-v="article" aria-pressed="false">收藏夹</button>
          <button class="pill" type="button" data-v="english" aria-pressed="false">英语本</button>
          <button class="pill" type="button" data-v="expense" aria-pressed="false">记账本</button>
          <button class="pill" type="button" data-v="diary" aria-pressed="false">日记本</button>
        </div>
      </div>
      <div class="field">
        <label for="rvTag">#标签</label>
        <input class="input" id="rvTag" list="tagList" placeholder="不限" autocomplete="off">
        <datalist id="tagList"></datalist>
      </div>
      <button class="btn-primary review-go" id="btnRunReview" type="button">开始复盘</button>
    </div>
    <div id="reviewResult"></div>
  </div>
</div>

<!-- 口令设置 -->
<div class="overlay" id="settingsOverlay" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" style="max-width:420px">
    <div class="grab"></div>
    <div class="sheet-head">
      <div class="sheet-title" id="settingsTitle">访问口令</div>
      <button class="close" type="button" data-close="settingsOverlay" aria-label="关闭">×</button>
    </div>
    <input class="input" id="settingsToken" type="password" autocomplete="current-password" aria-label="新的访问口令">
    <div class="settings-row">
      <button class="btn-ghost" id="btnClearToken" type="button">清除口令</button>
      <span style="flex:1"></span>
      <button class="btn-primary" id="btnSaveToken" type="button">保存</button>
    </div>
  </div>
</div>

<!-- 口令门 -->
<div class="overlay gate" id="gate" hidden>
  <form class="sheet" id="gateForm" role="dialog" aria-modal="true" aria-labelledby="gateTitle">
    <div class="sheet-title" id="gateTitle">访问口令</div>
    <input class="input" id="gateInput" type="password" autocomplete="current-password" aria-label="访问口令">
    <div class="gate-error" id="gateError"></div>
    <button class="btn-primary" type="submit" id="gateSubmit">进入</button>
  </form>
</div>

<script>
(function () {
  "use strict";

  var TOKEN_KEY = "knock_app_token";
  var BOOK = { expense: "记账本", article: "收藏夹", diary: "日记本", english: "英语本" };
  var PARTICIPANT_PRESETS = ["仅自己", "全员5人", "我+小王"];
  var CATS = ["expense", "article", "diary", "english"];

  var state = {
    token: "",
    category: "all",
    tag: "",
    q: "",
    items: [],
    totals: { total: 0, personal: 0, team: 0 },
    tags: [],
    review: { range: "7d", category: "all" },
    pendingAuto: null,
    loading: false
  };

  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    return "¥" + v.toFixed(2);
  }
  function fmtTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    var now = new Date();
    var pad = function (x) { return (x < 10 ? "0" : "") + x; };
    var hm = pad(d.getHours()) + ":" + pad(d.getMinutes());
    if (d.toDateString() === now.toDateString()) return "今天 " + hm;
    var y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return "昨天 " + hm;
    var md = (d.getMonth() + 1) + "月" + d.getDate() + "日";
    if (d.getFullYear() !== now.getFullYear()) md = d.getFullYear() + "年" + md;
    return md + " " + hm;
  }

  /* ---------- 提示 ---------- */
  function toast(msg, type, ms) {
    var el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " error" : "");
    el.textContent = msg;
    $("toasts").appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () { el.remove(); }, 260);
    }, ms || 2600);
  }

  /* ---------- 请求 ---------- */
  function api(path, options) {
    options = options || {};
    var headers = { "Authorization": "Bearer " + state.token };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 401) {
          showGate("访问口令不正确");
          var e = new Error(data.error || "访问口令不正确");
          e.status = 401;
          throw e;
        }
        if (!res.ok || data.ok === false) {
          var err = new Error(data.error || ("请求失败（" + res.status + "）"));
          err.status = res.status;
          throw err;
        }
        return data;
      });
    }, function () {
      throw new Error("网络连接失败，请稍后重试");
    });
  }

  /* ---------- 口令 ---------- */
  function getSavedToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }
  function saveToken(t) {
    try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  }
  function showGate(msg) {
    $("gateError").textContent = msg || "";
    openOverlay("gate");
    setTimeout(function () { $("gateInput").focus(); }, 80);
  }
  function hideGate() {
    $("gateError").textContent = "";
    $("gateInput").value = "";
    closeOverlay("gate");
  }

  $("gateForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var t = $("gateInput").value.trim();
    if (!t) { $("gateError").textContent = "请输入访问口令"; return; }
    var btn = $("gateSubmit");
    btn.disabled = true;
    var prev = state.token;
    state.token = t;
    api("/api/auth").then(function () {
      saveToken(t);
      hideGate();
      afterAuth();
    }).catch(function (e) {
      state.token = prev;
      $("gateError").textContent = e.status === 401 ? "访问口令不正确" : e.message;
    }).then(function () { btn.disabled = false; });
  });

  $("btnSettings").addEventListener("click", function () {
    $("settingsToken").value = "";
    $("settingsToken").placeholder = state.token ? "已设置，输入新口令可更换" : "输入访问口令";
    openOverlay("settingsOverlay");
  });
  $("btnSaveToken").addEventListener("click", function () {
    var t = $("settingsToken").value.trim();
    if (!t) { closeOverlay("settingsOverlay"); return; }
    var prev = state.token;
    state.token = t;
    api("/api/auth").then(function () {
      saveToken(t);
      closeOverlay("settingsOverlay");
      toast("口令已更新");
      loadItems();
    }).catch(function (e) {
      state.token = prev;
      if (e.status !== 401) toast(e.message, "error");
    });
  });
  $("btnClearToken").addEventListener("click", function () {
    saveToken("");
    state.token = "";
    state.items = [];
    render();
    closeOverlay("settingsOverlay");
    showGate("");
  });

  /* ---------- 弹层 ---------- */
  function openOverlay(id) {
    var o = $(id);
    o.hidden = false;
    requestAnimationFrame(function () { o.classList.add("show"); });
    document.body.style.overflow = "hidden";
  }
  function closeOverlay(id) {
    var o = $(id);
    o.classList.remove("show");
    setTimeout(function () { o.hidden = true; }, 200);
    var anyOpen = ["detailOverlay", "reviewOverlay", "settingsOverlay", "gate"].some(function (x) {
      return x !== id && !$(x).hidden;
    });
    if (!anyOpen) document.body.style.overflow = "";
  }
  document.addEventListener("click", function (ev) {
    var c = ev.target.closest("[data-close]");
    if (c) { closeOverlay(c.getAttribute("data-close")); return; }
    if (ev.target.classList && ev.target.classList.contains("overlay") && ev.target.id !== "gate") {
      closeOverlay(ev.target.id);
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    ["detailOverlay", "reviewOverlay", "settingsOverlay"].forEach(function (id) {
      if (!$(id).hidden) closeOverlay(id);
    });
  });

  /* ---------- 列表 ---------- */
  function loadItems() {
    if (!state.token) return Promise.resolve();
    var params = new URLSearchParams();
    if (state.category !== "all") params.set("category", state.category);
    if (state.tag) params.set("tag", state.tag);
    else if (state.q) params.set("q", state.q);
    state.loading = true;
    return api("/api/items?" + params.toString()).then(function (data) {
      state.items = data.items || [];
      state.totals = data.totals || { total: 0, personal: 0, team: 0 };
      state.tags = data.tags || [];
      render();
    }).catch(function (e) {
      if (e.status !== 401) toast(e.message, "error");
    }).then(function () { state.loading = false; });
  }

  function tagHtml(tags) {
    if (!tags || !tags.length) return "";
    return '<div class="tags">' + tags.map(function (t) {
      return '<button class="tag" type="button" data-tag="' + esc(t) + '">#' + esc(t) + "</button>";
    }).join("") + "</div>";
  }

  function headHtml(item, extra) {
    return '<div class="card-head"><div class="meta"><span class="badge ' + item.category + '">' + esc(BOOK[item.category] || item.category) + "</span>" +
      (extra || "") + '</div><span class="time">' + esc(fmtTime(item.created_at)) + "</span></div>";
  }

  function participantChips(item) {
    var cur = (item.data && item.data.participants) || "仅自己";
    var list = PARTICIPANT_PRESETS.slice();
    if (list.indexOf(cur) < 0) list.push(cur);
    var html = '<div class="participants" data-pid="' + esc(item.id) + '">';
    list.forEach(function (p) {
      html += '<button class="pchip" type="button" data-participant="' + esc(p) + '" aria-pressed="' + (p === cur ? "true" : "false") + '">' + esc(p) + "</button>";
    });
    html += '<button class="pchip" type="button" data-participant-custom="1">自定义</button></div>';
    return html;
  }

  function cardHtml(item) {
    var d = item.data || {};
    var body = "";
    var extra = "";
    if (item.category === "expense") {
      var team = d.account_type === "team";
      extra = '<span class="badge ' + (team ? "team" : "personal") + '">' + (team ? "公账" : "私账") + "</span>" +
        (d.expense_category ? '<span class="badge neutral">' + esc(d.expense_category) + "</span>" : "");
      body = '<div class="exp-main"><div class="exp-merchant">' + esc(d.merchant || "未命名商户") + '</div><div class="exp-amount">' + money(d.amount) + "</div></div>" +
        (d.note ? '<div class="exp-note">' + esc(d.note) + "</div>" : "") +
        participantChips(item);
    } else if (item.category === "article") {
      body = '<div class="title">' + esc(d.title || "未命名") + "</div>";
      if (d.summary && d.summary.length) {
        body += '<ul class="points">' + d.summary.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
      }
    } else if (item.category === "diary") {
      body = '<div class="title">' + esc(d.title || "随想") + '</div><div class="diary-text">' + esc(d.polished_text || "") + "</div>";
    } else if (item.category === "english") {
      var ex = d.expressions || [];
      body = '<div class="title">' + esc(d.title || (ex[0] && ex[0].term) || "英语") + "</div>";
      ex.slice(0, 3).forEach(function (e) {
        body += '<div class="expr"><span class="term">' + esc(e.term) + '</span> <span class="trans">' + esc(e.translation) + "</span>" +
          (e.context ? '<div class="ctx">' + esc(e.context) + "</div>" : "") +
          (e.example ? '<div class="ex">' + esc(e.example) + "</div>" : "") + "</div>";
      });
      if (ex.length > 3) body += '<div class="exp-note">还有 ' + (ex.length - 3) + " 条</div>";
    }
    return '<article class="card" data-id="' + esc(item.id) + '">' + headHtml(item, extra) + body + tagHtml(item.tags) + "</article>";
  }

  function render() {
    var list = $("list");
    if (!state.items.length) {
      list.innerHTML = '<div class="empty">' + (state.token ? "还没有记录" : "") + "</div>";
    } else {
      list.innerHTML = state.items.map(cardHtml).join("");
    }
    var showStats = state.category === "expense";
    $("stats").hidden = !showStats;
    if (showStats) {
      $("stTotal").textContent = money(state.totals.total);
      $("stPersonal").textContent = money(state.totals.personal);
      $("stTeam").textContent = money(state.totals.team);
    }
    var at = $("activeTag");
    if (state.tag) {
      at.hidden = false;
      at.innerHTML = '<span class="active-tag">#' + esc(state.tag) + '<button type="button" id="clearTag" aria-label="取消标签筛选">×</button></span>';
    } else {
      at.hidden = true;
      at.innerHTML = "";
    }
    $("searchClear").hidden = !$("search").value;
    var dl = $("tagList");
    dl.innerHTML = state.tags.map(function (t) { return '<option value="#' + esc(t.tag) + '"></option>'; }).join("");
  }

  /* ---------- 筛选交互 ---------- */
  $("catPills").addEventListener("click", function (ev) {
    var b = ev.target.closest(".pill");
    if (!b) return;
    state.category = b.getAttribute("data-cat");
    Array.prototype.forEach.call($("catPills").children, function (p) {
      p.setAttribute("aria-pressed", p === b ? "true" : "false");
    });
    loadItems();
  });

  var searchTimer = null;
  $("search").addEventListener("input", function () {
    var v = $("search").value.trim();
    $("searchClear").hidden = !v;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (/^[#＃]/.test(v)) {
        state.tag = v.replace(/^[#＃]+/, "");
        state.q = "";
      } else {
        state.q = v;
        state.tag = "";
      }
      loadItems();
    }, 260);
  });
  $("search").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") { ev.preventDefault(); $("search").blur(); }
  });
  $("searchClear").addEventListener("click", function () {
    $("search").value = "";
    state.q = "";
    state.tag = "";
    loadItems();
  });
  $("activeTag").addEventListener("click", function (ev) {
    if (ev.target.id === "clearTag") {
      state.tag = "";
      if (/^[#＃]/.test($("search").value.trim())) $("search").value = "";
      loadItems();
    }
  });

  /* ---------- 卡片交互 ---------- */
  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  function setParticipants(id, p) {
    p = String(p || "").trim();
    if (!p) return;
    api("/api/items/" + encodeURIComponent(id), { method: "PATCH", body: { participants: p } }).then(function (res) {
      var it = findItem(id);
      if (it) { it.data = res.item.data; it.updated_at = res.item.updated_at; }
      if (!$("detailOverlay").hidden && detailId === id) renderDetail(res.item);
      return loadItems();
    }).catch(function (e) {
      if (e.status !== 401) toast(e.message, "error");
    });
  }

  $("list").addEventListener("click", function (ev) {
    var tagBtn = ev.target.closest(".tag");
    if (tagBtn) {
      ev.stopPropagation();
      state.tag = tagBtn.getAttribute("data-tag");
      state.q = "";
      $("search").value = "";
      loadItems();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    var custom = ev.target.closest("[data-participant-custom]");
    if (custom) {
      ev.stopPropagation();
      var wrap = custom.parentNode;
      var input = document.createElement("input");
      input.className = "pchip-input";
      input.placeholder = "如 我+小李";
      input.maxLength = 30;
      wrap.replaceChild(input, custom);
      input.focus();
      var done = false;
      var commit = function () {
        if (done) return;
        done = true;
        var v = input.value.trim();
        if (v) setParticipants(wrap.getAttribute("data-pid"), v);
        else render();
      };
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); commit(); }
        if (e.key === "Escape") { done = true; render(); }
      });
      input.addEventListener("blur", commit);
      input.addEventListener("click", function (e) { e.stopPropagation(); });
      return;
    }
    var chip = ev.target.closest("[data-participant]");
    if (chip) {
      ev.stopPropagation();
      var pid = chip.parentNode.getAttribute("data-pid");
      if (chip.getAttribute("aria-pressed") === "true") return;
      setParticipants(pid, chip.getAttribute("data-participant"));
      return;
    }
    if (ev.target.closest(".pchip-input")) { ev.stopPropagation(); return; }
    var card = ev.target.closest(".card");
    if (card) openDetail(card.getAttribute("data-id"));
  });

  /* ---------- 详情 ---------- */
  var detailId = null;
  var detailDraft = null;

  function openDetail(id) {
    var it = findItem(id);
    if (it) { renderDetail(it); openOverlay("detailOverlay"); return; }
    api("/api/items/" + encodeURIComponent(id)).then(function (res) {
      renderDetail(res.item);
      openOverlay("detailOverlay");
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }

  function renderDetail(item) {
    detailId = item.id;
    detailDraft = { category: item.category, participants: (item.data && item.data.participants) || "仅自己" };
    var d = item.data || {};
    var html = "";
    html += '<div class="meta"><span class="time">' + esc(fmtTime(item.created_at)) + "</span></div>";

    if (item.category === "expense") {
      html += '<div class="kv" style="margin-top:6px"><div class="detail-amount">' + money(d.amount) + "</div>" +
        '<span class="badge ' + (d.account_type === "team" ? "team" : "personal") + '">' + (d.account_type === "team" ? "团队公账" : "个人私账") + "</span></div>";
      html += '<div class="field"><label for="dMerchant">商户</label><input class="input" id="dMerchant" maxlength="60" value="' + esc(d.merchant || "") + '"></div>';
      html += '<div class="field"><label for="dAmount">金额</label><input class="input" id="dAmount" inputmode="decimal" value="' + esc(d.amount) + '"></div>';
      html += '<div class="field"><label for="dExpCat">消费分类</label><select class="input" id="dExpCat">' +
        ["餐饮", "交通", "购物", "日用", "娱乐", "医疗", "办公", "其他"].map(function (c) {
          return '<option' + (c === d.expense_category ? " selected" : "") + ">" + c + "</option>";
        }).join("") + "</select></div>";
      if (d.note) html += '<div class="field"><div class="label">备注</div><div>' + esc(d.note) + "</div></div>";
      html += '<div class="field"><div class="label">参与人</div><div class="participants" id="dParticipants" style="margin-top:0">';
      var list = PARTICIPANT_PRESETS.slice();
      if (list.indexOf(detailDraft.participants) < 0) list.push(detailDraft.participants);
      list.forEach(function (p) {
        html += '<button class="pchip" type="button" data-dp="' + esc(p) + '" aria-pressed="' + (p === detailDraft.participants ? "true" : "false") + '">' + esc(p) + "</button>";
      });
      html += '</div><input class="input" id="dParticipantCustom" style="margin-top:8px" maxlength="30" placeholder="自定义参与人，如 我+小李"></div>';
    } else if (item.category === "article") {
      html += '<div class="title" style="margin-top:6px">' + esc(d.title || "") + "</div>";
      if (d.summary && d.summary.length) html += '<ul class="points">' + d.summary.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
    } else if (item.category === "diary") {
      html += '<div class="title" style="margin-top:6px">' + esc(d.title || "") + '</div><div style="white-space:pre-wrap;margin-top:6px;color:var(--ink-2)">' + esc(d.polished_text || "") + "</div>";
    } else if (item.category === "english") {
      html += '<div class="title" style="margin-top:6px">' + esc(d.title || "") + "</div>";
      (d.expressions || []).forEach(function (e) {
        html += '<div class="expr"><span class="term">' + esc(e.term) + '</span> <span class="trans">' + esc(e.translation) + "</span>" +
          (e.context ? '<div class="ctx">' + esc(e.context) + "</div>" : "") +
          (e.example ? '<div class="ex">' + esc(e.example) + "</div>" : "") + "</div>";
      });
    }

    html += tagHtml(item.tags);

    html += '<div class="field"><div class="label">分类</div><div class="seg" id="dCat">' +
      CATS.map(function (c) {
        return '<button class="pill" type="button" data-dc="' + c + '" aria-pressed="' + (c === item.category ? "true" : "false") + '">' + BOOK[c] + "</button>";
      }).join("") + "</div></div>";

    html += '<div class="field"><label for="dTags">标签</label><input class="input" id="dTags" value="' + esc((item.tags || []).map(function (t) { return "#" + t; }).join(" ")) + '"></div>';

    html += '<div class="field"><div class="label">原文</div><div class="raw">' + esc(item.raw_text || "") + "</div></div>";

    html += '<div class="detail-actions"><button class="btn-danger" type="button" id="dDelete">删除</button>' +
      '<div class="right"><button class="btn-primary" type="button" id="dSave">保存</button></div></div>';

    $("detailBody").innerHTML = html;
  }

  $("detailBody").addEventListener("click", function (ev) {
    var dc = ev.target.closest("[data-dc]");
    if (dc) {
      detailDraft.category = dc.getAttribute("data-dc");
      Array.prototype.forEach.call($("dCat").children, function (p) {
        p.setAttribute("aria-pressed", p === dc ? "true" : "false");
      });
      return;
    }
    var dp = ev.target.closest("[data-dp]");
    if (dp) {
      detailDraft.participants = dp.getAttribute("data-dp");
      $("dParticipantCustom").value = "";
      Array.prototype.forEach.call($("dParticipants").children, function (p) {
        p.setAttribute("aria-pressed", p === dp ? "true" : "false");
      });
      return;
    }
    var tagBtn = ev.target.closest(".tag");
    if (tagBtn) {
      state.tag = tagBtn.getAttribute("data-tag");
      state.q = "";
      $("search").value = "";
      closeOverlay("detailOverlay");
      loadItems();
      return;
    }
    if (ev.target.id === "dSave") saveDetail();
    if (ev.target.id === "dDelete") deleteDetail();
  });

  function saveDetail() {
    if (!detailId) return;
    var body = { category: detailDraft.category, tags: $("dTags").value };
    if ($("dMerchant")) {
      body.data = {
        merchant: $("dMerchant").value,
        amount: $("dAmount").value,
        expense_category: $("dExpCat").value
      };
      var custom = $("dParticipantCustom").value.trim();
      body.participants = custom || detailDraft.participants;
    }
    api("/api/items/" + encodeURIComponent(detailId), { method: "PATCH", body: body }).then(function () {
      closeOverlay("detailOverlay");
      toast("已保存");
      return loadItems();
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }

  function deleteDetail() {
    if (!detailId) return;
    if (!window.confirm("删除这条记录？")) return;
    api("/api/items/" + encodeURIComponent(detailId), { method: "DELETE" }).then(function () {
      closeOverlay("detailOverlay");
      toast("已删除");
      return loadItems();
    }).catch(function (e) { if (e.status !== 401) toast(e.message, "error"); });
  }

  /* ---------- 归档 ---------- */
  var sending = false;
  function ingest(text, source) {
    text = String(text || "").trim();
    if (!text) { toast("先输入内容", "error"); return Promise.resolve(false); }
    if (!state.token) {
      state.pendingAuto = { text: text, source: source };
      showGate("");
      return Promise.resolve(false);
    }
    if (sending) return Promise.resolve(false);
    sending = true;
    var btn = $("btnSend");
    btn.disabled = true;
    btn.textContent = "归档中…";
    return api("/api/ingest", { method: "POST", body: { text: text, source: source || "web" } }).then(function (res) {
      if (source === "web") $("input").value = "";
      autoGrow();
      if (source === "ios-url") toast("✅ 已归档");
      else toast(res.notification || "✅ 已归档");
      return loadItems().then(function () { return true; });
    }).catch(function (e) {
      if (e.status === 401) state.pendingAuto = { text: text, source: source };
      else toast(e.message, "error", 3600);
      return false;
    }).then(function (ok) {
      sending = false;
      btn.disabled = false;
      btn.textContent = "归档";
      return ok;
    });
  }

  function autoGrow() {
    var t = $("input");
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight, 220) + "px";
  }
  $("input").addEventListener("input", autoGrow);
  $("btnSend").addEventListener("click", function () { ingest($("input").value, "web"); });
  $("input").addEventListener("keydown", function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
      ev.preventDefault();
      ingest($("input").value, "web");
    }
  });

  /* ---------- URL 参数自动归档（备用方案） ---------- */
  function detectAuto() {
    var params = new URLSearchParams(location.search);
    var auto = params.get("auto");
    var text = params.get("text");
    if ((auto === "true" || auto === "1") && text && text.trim()) {
      state.pendingAuto = { text: text, source: "ios-url" };
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
    }
  }

  function afterAuth() {
    var p = loadItems();
    if (state.pendingAuto) {
      var a = state.pendingAuto;
      state.pendingAuto = null;
      ingest(a.text, a.source);
    }
    return p;
  }

  /* ---------- 复盘 ---------- */
  function bindSeg(id, key) {
    $(id).addEventListener("click", function (ev) {
      var b = ev.target.closest(".pill");
      if (!b) return;
      state.review[key] = b.getAttribute("data-v");
      Array.prototype.forEach.call($(id).children, function (p) {
        p.setAttribute("aria-pressed", p === b ? "true" : "false");
      });
    });
  }
  bindSeg("rvRange", "range");
  bindSeg("rvCat", "category");

  $("btnReview").addEventListener("click", function () {
    if (!state.token) { showGate(""); return; }
    openOverlay("reviewOverlay");
  });

  function listBlock(title, arr, ordered) {
    if (!arr || !arr.length) return "";
    var tag = ordered ? "ol" : "ul";
    return "<h4>" + esc(title) + "</h4><" + tag + ">" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</" + tag + ">";
  }
  function sectionsBlock(sections) {
    if (!sections || !sections.length) return "";
    return sections.map(function (s) {
      return (s.heading ? "<h4>" + esc(s.heading) + "</h4>" : "") +
        (s.points && s.points.length ? "<ul>" + s.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "");
    }).join("");
  }

  function renderReview(data) {
    var r = data.result || {};
    var rangeLabel = { "7d": "近 7 天", "30d": "近 30 天", all: "全部" }[data.range] || "";
    var html = '<div class="result">';
    html += '<div class="sub">' + esc(rangeLabel) + (data.category !== "all" ? " · " + esc(BOOK[data.category]) : "") +
      (data.tag ? " · #" + esc(data.tag) : "") + " · " + esc(data.item_count) + " 条记录</div>";
    html += "<h3>" + esc(r.title || "复盘") + "</h3>";
    if (r.overview) html += "<p>" + esc(r.overview) + "</p>";

    if (r.kind === "quiz") {
      (r.quiz || []).forEach(function (q, i) {
        html += '<div class="quiz-item"><div class="quiz-q">' + (i + 1) + ". " + esc(q.question) + "</div>" +
          (q.hint ? '<div class="quiz-hint">提示：' + esc(q.hint) + "</div>" : "") +
          '<button class="quiz-toggle" type="button" data-quiz-toggle="1" aria-expanded="false">查看答案</button>' +
          '<div class="quiz-a" hidden>' + (q.reference_answer ? '<div class="en">' + esc(q.reference_answer) + "</div>" : "") +
          (q.explanation ? '<div class="ex">' + esc(q.explanation) + "</div>" : "") + "</div></div>";
      });
    } else if (r.kind === "expense_report") {
      var s = r.stats || {};
      html += '<div class="stats" style="margin-top:12px">' +
        '<div class="stat main"><div class="k">总支出</div><div class="v">' + money(s.total) + "</div></div>" +
        '<div class="stat"><div class="k">个人私账</div><div class="v">' + money(s.personal_total) + "</div></div>" +
        '<div class="stat"><div class="k">团队公账</div><div class="v">' + money(s.team_total) + "</div></div></div>";
      if (s.by_category && s.by_category.length) {
        html += '<h4>分类合计</h4><table class="tbl"><tbody>' + s.by_category.map(function (c) {
          return "<tr><td>" + esc(c.name) + '</td><td class="num">' + money(c.amount) + "</td></tr>";
        }).join("") + "</tbody></table>";
      }
      html += listBlock("消费洞察", r.insights);
      html += listBlock("建议", r.suggestions);
      html += "<h4>AA 分账结算</h4>";
      var aa = s.aa || {};
      if (aa.settlements && aa.settlements.length) {
        html += '<p style="font-size:13px;color:var(--muted)">' + esc(aa.assumption || "") + "</p>";
        html += '<table class="tbl"><thead><tr><th>参与人</th><th class="num">合计</th><th class="num">人均</th><th class="num">他人应付我</th></tr></thead><tbody>' +
          aa.settlements.map(function (g) {
            return "<tr><td>" + esc(g.participants) + "（" + esc(g.count) + "人）</td><td class='num'>" + money(g.amount) +
              '</td><td class="num">' + money(g.per_person) + '</td><td class="num">' + money(g.others_owe_me) + "</td></tr>";
          }).join("") +
          '<tr><td><b>合计</b></td><td class="num"></td><td class="num"></td><td class="num"><b>' + money(aa.others_owe_me_total) + "</b></td></tr></tbody></table>";
      }
      if (r.settlement_advice && r.settlement_advice.length) {
        html += "<ul>" + r.settlement_advice.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      } else if (!(aa.settlements && aa.settlements.length)) {
        html += "<p>本期没有团队公账，无需 AA 结算。</p>";
      }
    } else if (r.kind === "outline") {
      html += sectionsBlock(r.sections);
      html += listBlock("核心结论", r.key_takeaways);
      html += listBlock("复习问题", r.review_questions, true);
    } else {
      html += listBlock("重点", r.highlights);
      html += sectionsBlock(r.sections);
      html += listBlock("行动建议", r.suggestions);
    }
    html += "</div>";
    $("reviewResult").innerHTML = html;
  }

  $("reviewResult").addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-quiz-toggle]");
    if (!t) return;
    var ans = t.nextElementSibling;
    var open = !ans.hidden;
    ans.hidden = open;
    t.textContent = open ? "查看答案" : "隐藏答案";
    t.setAttribute("aria-expanded", open ? "false" : "true");
  });

  $("btnRunReview").addEventListener("click", function () {
    var btn = $("btnRunReview");
    btn.disabled = true;
    $("reviewResult").innerHTML = '<div class="loading"><span class="spinner"></span><span>正在复盘…</span></div>';
    api("/api/review", {
      method: "POST",
      body: { range: state.review.range, category: state.review.category, tag: $("rvTag").value.trim() }
    }).then(function (data) {
      renderReview(data);
    }).catch(function (e) {
      $("reviewResult").innerHTML = e.status === 401 ? "" : '<div class="result"><p>' + esc(e.message) + "</p></div>";
    }).then(function () { btn.disabled = false; });
  });

  /* ---------- 启动 ---------- */
  detectAuto();
  state.token = getSavedToken();
  render();
  if (!state.token) {
    showGate("");
  } else {
    api("/api/auth").then(afterAuth).catch(function (e) {
      if (e.status !== 401) toast(e.message, "error");
    });
  }
})();
</script>
</body>
</html>
`;

// ===== src/index.js =====
// 敲敲 (Knock) — Cloudflare Worker 入口：路由、访问口令校验、D1 读写、AI 归档与复盘


const MAX_TEXT_LENGTH = 12000;
const REVIEW_MAX_ITEMS = 300;
const ITEM_COLUMNS = "id, category, raw_text, data_json, tags_json, source, created_at, updated_at";

/* ------------------------------ 响应工具 ------------------------------ */

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
      extraHeaders
    ),
  });
}

function fail(message, status = 400, code) {
  return json({ ok: false, error: message, code: code || undefined, notification: "⚠️ " + message }, status);
}

function htmlResponse() {
  return new Response(HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

/* ------------------------------ 访问口令 ------------------------------ */

function readToken(request) {
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const x = request.headers.get("X-App-Token");
  if (x) return x.trim();
  return "";
}

// 先做 SHA-256 再逐字节比较，避免通过比较耗时猜测口令
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

async function checkAuth(request, env) {
  const expected = env && env.APP_TOKEN ? String(env.APP_TOKEN) : "";
  if (!expected) return fail("服务端还没有配置 APP_TOKEN 访问口令", 500, "no_app_token");
  const given = readToken(request);
  if (!given || !(await safeEqual(given, expected))) return fail("访问口令不正确", 401, "unauthorized");
  return null;
}

/* ------------------------------ 数据转换 ------------------------------ */

function safeParse(text, fallback) {
  try {
    const v = JSON.parse(text);
    return v === null || v === undefined ? fallback : v;
  } catch (_) {
    return fallback;
  }
}

function rowToItem(row) {
  return {
    id: row.id,
    category: row.category,
    raw_text: row.raw_text,
    data: safeParse(row.data_json, {}),
    tags: safeParse(row.tags_json, []),
    source: row.source,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function roundMoney(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function cleanTag(tag) {
  return String(tag || "").trim().replace(/^[#＃]+/, "").slice(0, 40);
}

async function readJsonBody(request) {
  const text = await request.text();
  if (!text || !text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch (_) {
    // 兼容表单提交
    const ct = request.headers.get("Content-Type") || "";
    if (ct.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams(text);
      return Object.fromEntries(params.entries());
    }
    throw new Error("请求内容不是有效的 JSON");
  }
}

function dbMissing(env) {
  if (!env || !env.DB) return fail("服务端还没有绑定 D1 数据库（绑定名需为 DB）", 500, "no_db");
  return null;
}

function dbError(e) {
  const msg = String((e && e.message) || e);
  if (/no such table/i.test(msg)) return fail("数据库还没有建表，请先执行 schema.sql", 500, "no_table");
  return fail("数据库操作失败：" + msg.slice(0, 160), 500, "db_error");
}

/* -------------------------------- 归档 -------------------------------- */

async function handleIngest(request, env) {
  let body;
  try {
    body = await readJsonBody(request);
  } catch (e) {
    return fail(e.message, 400);
  }
  let text = body && (body.text ?? body.content ?? body.ocr);
  if (Array.isArray(text)) text = text.join("\n");
  text = typeof text === "string" ? text.trim() : text == null ? "" : String(text).trim();
  if (!text) return fail("没有收到要归档的文字", 400, "empty_text");
  if (text.length > MAX_TEXT_LENGTH) text = text.slice(0, MAX_TEXT_LENGTH);
  const source = String((body && body.source) || "web").slice(0, 40);

  const missing = dbMissing(env);
  if (missing) return missing;

  let result;
  try {
    result = await analyzeText(env, text);
  } catch (e) {
    if (e instanceof DeepSeekError) return fail(e.message, e.status, "ai_error");
    return fail("AI 解析失败，请稍后重试", 502, "ai_error");
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare(
      "INSERT INTO items (id, category, raw_text, data_json, tags_json, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(id, result.category, text, JSON.stringify(result.data), JSON.stringify(result.tags), source, now, now)
      .run();
  } catch (e) {
    return dbError(e);
  }

  const item = {
    id,
    category: result.category,
    raw_text: text,
    data: result.data,
    tags: result.tags,
    source,
    created_at: now,
    updated_at: now,
  };
  return json({ ok: true, item, notification: buildNotification(result.category, result.data) });
}

/* -------------------------------- 列表 -------------------------------- */

function rangeStart(range) {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 0;
  if (!days) return null;
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
}

async function queryItems(env, { category, tag, q, range, limit }) {
  const where = [];
  const binds = [];
  if (category && category !== "all" && CATEGORIES.includes(category)) {
    where.push("category = ?");
    binds.push(category);
  }
  const t = cleanTag(tag);
  if (t) {
    where.push("EXISTS (SELECT 1 FROM json_each(items.tags_json) WHERE lower(json_each.value) = lower(?))");
    binds.push(t);
  }
  const kw = String(q || "").trim().slice(0, 60);
  if (kw) {
    where.push("(instr(lower(raw_text), lower(?)) > 0 OR instr(lower(data_json), lower(?)) > 0 OR instr(lower(tags_json), lower(?)) > 0)");
    binds.push(kw, kw, kw);
  }
  const start = rangeStart(range);
  if (start) {
    where.push("created_at >= ?");
    binds.push(start);
  }
  const sql =
    "SELECT " + ITEM_COLUMNS + " FROM items" +
    (where.length ? " WHERE " + where.join(" AND ") : "") +
    " ORDER BY created_at DESC LIMIT ?";
  binds.push(limit);
  const res = await env.DB.prepare(sql).bind(...binds).all();
  return (res.results || []).map(rowToItem);
}

function computeTotals(items) {
  let total = 0;
  let personal = 0;
  let team = 0;
  let count = 0;
  for (const it of items) {
    if (it.category !== "expense") continue;
    const amount = parseAmount(it.data && it.data.amount);
    total += amount;
    if (it.data && it.data.account_type === "team") team += amount;
    else personal += amount;
    count++;
  }
  return { total: roundMoney(total), personal: roundMoney(personal), team: roundMoney(team), count };
}

async function handleList(request, env) {
  const missing = dbMissing(env);
  if (missing) return missing;
  const url = new URL(request.url);
  const limitRaw = parseInt(url.searchParams.get("limit") || "500", 10);
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 500, 1), 1000);
  try {
    const items = await queryItems(env, {
      category: url.searchParams.get("category") || "all",
      tag: url.searchParams.get("tag") || "",
      q: url.searchParams.get("q") || "",
      range: url.searchParams.get("range") || "all",
      limit,
    });
    // 全部标签（用于搜索建议）
    const tagRows = await env.DB.prepare(
      "SELECT json_each.value AS tag, COUNT(*) AS n FROM items, json_each(items.tags_json) GROUP BY json_each.value ORDER BY n DESC, tag ASC LIMIT 100"
    ).all();
    const tags = (tagRows.results || []).map((r) => ({ tag: r.tag, count: r.n }));
    return json({ ok: true, items, totals: computeTotals(items), tags });
  } catch (e) {
    return dbError(e);
  }
}

/* ----------------------------- 单条读写 ----------------------------- */

async function getItem(env, id) {
  const row = await env.DB.prepare("SELECT " + ITEM_COLUMNS + " FROM items WHERE id = ?").bind(id).first();
  return row ? rowToItem(row) : null;
}

function strField(v, max) {
  if (v === null || v === undefined || typeof v === "object") return "";
  return String(v).trim().slice(0, max);
}

// 用户修改分类后，原结构对不上时，用原文和已有字段拼出新分类的基本结构
function reshapeForCategory(item, newCategory) {
  const d = item.data || {};
  const title = d.title || d.merchant || "";
  const text = d.polished_text || (Array.isArray(d.summary) ? d.summary.join("\n") : "") || d.note || item.raw_text;
  if (newCategory === "expense") {
    const participants = "仅自己";
    return {
      amount: parseAmount(d.amount),
      merchant: strField(d.merchant || title, 60) || "未命名商户",
      expense_category: "其他",
      participants,
      account_type: "personal",
      note: strField(text, 300),
    };
  }
  if (newCategory === "article") {
    return { title: strField(title, 80) || item.raw_text.split("\n")[0].slice(0, 30), summary: [strField(text, 300)] };
  }
  if (newCategory === "english") {
    return {
      title: strField(title, 80) || item.raw_text.split("\n")[0].slice(0, 60),
      expressions: [{ term: strField(title, 200) || item.raw_text.split("\n")[0].slice(0, 60), translation: "", context: "", example: "" }],
    };
  }
  return { title: strField(title, 80) || item.raw_text.split("\n")[0].slice(0, 20), polished_text: strField(text, 5000) || item.raw_text };
}

async function handlePatch(request, env, id) {
  const missing = dbMissing(env);
  if (missing) return missing;
  let body;
  try {
    body = await readJsonBody(request);
  } catch (e) {
    return fail(e.message, 400);
  }
  if (!body || typeof body !== "object") return fail("请求内容格式不正确", 400);

  try {
    const item = await getItem(env, id);
    if (!item) return fail("记录不存在或已删除", 404, "not_found");

    let category = item.category;
    let data = Object.assign({}, item.data);
    let tags = item.tags;

    if (body.category !== undefined) {
      if (!CATEGORIES.includes(body.category)) return fail("分类不正确", 400);
      if (body.category !== category) {
        category = body.category;
        data = reshapeForCategory(item, category);
      }
    }

    if (body.data && typeof body.data === "object") {
      const patch = body.data;
      if (category === "expense") {
        if (patch.amount !== undefined) data.amount = parseAmount(patch.amount);
        if (patch.merchant !== undefined) data.merchant = strField(patch.merchant, 60) || data.merchant;
        if (patch.expense_category !== undefined) data.expense_category = strField(patch.expense_category, 20) || data.expense_category;
        if (patch.note !== undefined) data.note = strField(patch.note, 300);
      } else if (category === "article") {
        if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
        if (patch.summary !== undefined) {
          const s = Array.isArray(patch.summary) ? patch.summary : String(patch.summary).split("\n");
          data.summary = s.map((x) => strField(x, 300)).filter(Boolean).slice(0, 3);
        }
      } else if (category === "diary") {
        if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
        if (patch.polished_text !== undefined) data.polished_text = strField(patch.polished_text, 5000) || data.polished_text;
      } else if (category === "english") {
        if (patch.title !== undefined) data.title = strField(patch.title, 80) || data.title;
      }
    }

    if (category === "expense") {
      const p = body.participants !== undefined ? body.participants : body.data && body.data.participants;
      if (p !== undefined) data.participants = normalizeParticipants(p);
      data.participants = normalizeParticipants(data.participants);
      // 账本类型始终由参与人推导，保证一致
      data.account_type = accountTypeFor(data.participants);
    }

    if (body.tags !== undefined) tags = normalizeTags(body.tags);

    const now = new Date().toISOString();
    await env.DB.prepare("UPDATE items SET category = ?, data_json = ?, tags_json = ?, updated_at = ? WHERE id = ?")
      .bind(category, JSON.stringify(data), JSON.stringify(tags), now, id)
      .run();

    return json({ ok: true, item: Object.assign({}, item, { category, data, tags, updated_at: now }) });
  } catch (e) {
    return dbError(e);
  }
}

async function handleDelete(env, id) {
  const missing = dbMissing(env);
  if (missing) return missing;
  try {
    const item = await getItem(env, id);
    if (!item) return fail("记录不存在或已删除", 404, "not_found");
    await env.DB.prepare("DELETE FROM items WHERE id = ?").bind(id).run();
    return json({ ok: true, id });
  } catch (e) {
    return dbError(e);
  }
}

/* -------------------------------- 复盘 -------------------------------- */

const RANGE_LABEL = { "7d": "近 7 天", "30d": "近 30 天", all: "全部时间" };

async function handleReview(request, env) {
  const missing = dbMissing(env);
  if (missing) return missing;
  let body;
  try {
    body = await readJsonBody(request);
  } catch (e) {
    return fail(e.message, 400);
  }
  const range = ["7d", "30d", "all"].includes(body.range) ? body.range : "all";
  const category = CATEGORIES.includes(body.category) ? body.category : "all";
  const tag = cleanTag(body.tag);

  let items;
  try {
    items = await queryItems(env, { category, tag, range, limit: REVIEW_MAX_ITEMS });
  } catch (e) {
    return dbError(e);
  }
  if (!items.length) return fail("所选范围内没有记录", 404, "no_items");

  try {
    const result = await generateReview(env, {
      category,
      items,
      rangeLabel: RANGE_LABEL[range],
      tag: tag ? "#" + tag : "",
    });
    return json({
      ok: true,
      range,
      category,
      tag,
      item_count: items.length,
      result,
    });
  } catch (e) {
    if (e instanceof DeepSeekError) return fail(e.message, e.status, "ai_error");
    return fail("AI 复盘失败，请稍后重试", 502, "ai_error");
  }
}

/* -------------------------------- 路由 -------------------------------- */

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method.toUpperCase();

    if (method === "OPTIONS" && path.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, X-App-Token",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    if (path.startsWith("/api/")) {
      const authFail = await checkAuth(request, env);
      if (authFail) return authFail;

      if (path === "/api/auth" && method === "GET") return json({ ok: true });
      if ((path === "/api/ingest" || path === "/api/analyze" || path === "/api/deepseek") && method === "POST") {
        return handleIngest(request, env);
      }
      if (path === "/api/items" && method === "GET") return handleList(request, env);
      if (path === "/api/review" && method === "POST") return handleReview(request, env);

      const m = path.match(/^\/api\/items\/([^/]+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (method === "GET") {
          const miss = dbMissing(env);
          if (miss) return miss;
          try {
            const item = await getItem(env, id);
            return item ? json({ ok: true, item }) : fail("记录不存在或已删除", 404, "not_found");
          } catch (e) {
            return dbError(e);
          }
        }
        if (method === "PATCH" || method === "PUT") return handlePatch(request, env, id);
        if (method === "DELETE") return handleDelete(env, id);
      }
      return fail("接口不存在", 404, "not_found");
    }

    if ((path === "/" || path === "/index.html") && (method === "GET" || method === "HEAD")) {
      return htmlResponse();
    }
    if (path === "/favicon.ico") return new Response(null, { status: 204 });
    if (path === "/manifest.webmanifest") {
      return new Response(
        JSON.stringify({
          name: "敲敲",
          short_name: "敲敲",
          start_url: "/",
          display: "standalone",
          background_color: "#FAF9F6",
          theme_color: "#FAF9F6",
        }),
        { headers: { "Content-Type": "application/manifest+json; charset=utf-8" } }
      );
    }

    return new Response("页面不存在", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  },
};

export default worker;
