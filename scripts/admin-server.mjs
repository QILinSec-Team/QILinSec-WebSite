import { createServer } from "node:http";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = path.join(rootDir, "src", "content");
const port = Number(process.env.ADMIN_PORT || 8787);
const host = process.env.ADMIN_HOST || "127.0.0.1";
const maxBodySize = 1024 * 1024;
const announcementCategories = ["招新", "比赛", "活动", "站点", "通知"];

const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const slugify = (value) => {
  const base = String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || `content-${new Date().toISOString().slice(0, 10)}`;
};

const parseTags = (value) =>
  String(value || "")
    .split(/[,，\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean);

const yamlString = (value) => `"${String(value || "").replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;

const formatDate = (value) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf())) return new Date().toISOString().slice(0, 10);
  return parsed.toISOString().slice(0, 10);
};

const getCollectionPath = (kind) => {
  if (kind === "announcements") return path.join(contentDir, "announcements");
  if (kind === "posts") return path.join(contentDir, "posts");
  throw new Error("未知内容类型");
};

const uniqueFilePath = async (dir, slug) => {
  let filePath = path.join(dir, `${slug}.md`);
  let index = 2;
  while (existsSync(filePath)) {
    filePath = path.join(dir, `${slug}-${index}.md`);
    index += 1;
  }
  return filePath;
};

const buildMarkdown = (payload) => {
  const kind = payload.kind;
  const title = String(payload.title || "").trim();
  const description = String(payload.description || "").trim();
  const body = String(payload.body || "").trim();
  const date = formatDate(payload.date);
  const tags = parseTags(payload.tags);

  if (!title) throw new Error("标题不能为空");
  if (!description) throw new Error("摘要不能为空");
  if (!body) throw new Error("正文不能为空");

  if (kind === "announcements") {
    const category = announcementCategories.includes(payload.category) ? payload.category : "通知";
    return `---\ntitle: ${yamlString(title)}\ndescription: ${yamlString(description)}\ndate: ${date}\ncategory: ${yamlString(category)}\npinned: ${payload.pinned === true}\ntags: [${tags.map(yamlString).join(", ")}]\n---\n\n${body}\n`;
  }

  if (kind === "posts") {
    const category = String(payload.category || "技术文章").trim() || "技术文章";
    return `---\ntitle: ${yamlString(title)}\ndescription: ${yamlString(description)}\ndate: ${date}\ncategory: ${yamlString(category)}\ntags: [${tags.map(yamlString).join(", ")}]\n---\n\n${body}\n`;
  }

  throw new Error("未知内容类型");
};

const readJsonBody = (request) =>
  new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > maxBodySize) {
        reject(new Error("请求内容过大"));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("JSON 格式无效"));
      }
    });
    request.on("error", reject);
  });

const send = (response, status, body, contentType = "text/html; charset=utf-8") => {
  response.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store",
  });
  response.end(body);
};

const sendJson = (response, status, data) => send(response, status, JSON.stringify(data), "application/json; charset=utf-8");

const listContent = async () => {
  const collections = [
    { kind: "announcements", label: "公告", dir: path.join(contentDir, "announcements") },
    { kind: "posts", label: "博客", dir: path.join(contentDir, "posts") },
  ];

  const result = [];
  for (const collection of collections) {
    await mkdir(collection.dir, { recursive: true });
    const files = (await readdir(collection.dir)).filter((file) => file.endsWith(".md"));
    for (const file of files) {
      const fullPath = path.join(collection.dir, file);
      const raw = await readFile(fullPath, "utf8");
      const title = raw.match(/title:\s*["']?([^"'\n]+)["']?/)?.[1] || file;
      const date = raw.match(/date:\s*([^\n]+)/)?.[1] || "";
      result.push({ kind: collection.kind, label: collection.label, file, title, date });
    }
  }

  return result.sort((a, b) => String(b.date).localeCompare(String(a.date)));
};

const renderAdmin = async () => {
  const today = new Date().toISOString().slice(0, 10);
  const items = await listContent();
  const itemRows = items
    .map(
      (item) => `<li><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(item.title)}</strong><code>${escapeHtml(item.file)}</code><em>${escapeHtml(item.date)}</em></li>`,
    )
    .join("");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>QiLinSec 本地内容后台</title>
  <style>
    :root { color-scheme: dark; --bg:#030508; --panel:rgba(255,255,255,.075); --line:rgba(255,255,255,.13); --text:#f7fafc; --muted:#9ca3af; --red:#e71924; --blue:#18c8f5; }
    * { box-sizing: border-box; }
    body { margin:0; min-width:320px; font-family:"Microsoft YaHei", system-ui, sans-serif; color:var(--text); background:radial-gradient(circle at 15% 12%, rgba(231,25,36,.25), transparent 30%), radial-gradient(circle at 88% 8%, rgba(24,200,245,.2), transparent 28%), linear-gradient(180deg,#030508,#06111a); line-height:1.65; }
    main { width:min(1160px, calc(100% - 32px)); margin:0 auto; padding:48px 0; }
    header { display:flex; justify-content:space-between; gap:24px; align-items:flex-end; margin-bottom:28px; }
    h1 { margin:0; font-size:clamp(2rem, 5vw, 4rem); line-height:1.05; letter-spacing:-.05em; }
    p { color:var(--muted); }
    .grid { display:grid; grid-template-columns:minmax(0, 1.15fr) minmax(320px, .85fr); gap:20px; align-items:start; }
    .panel { border:1px solid var(--line); border-radius:28px; background:var(--panel); box-shadow:0 24px 80px rgba(0,0,0,.35); backdrop-filter:blur(20px); padding:24px; }
    .tabs { display:flex; flex-wrap:wrap; gap:10px; margin-bottom:18px; }
    .tab { min-height:44px; border:1px solid var(--line); border-radius:999px; background:rgba(255,255,255,.06); color:var(--text); padding:10px 16px; cursor:pointer; font-weight:700; }
    .tab.active { border-color:rgba(24,200,245,.6); background:rgba(24,200,245,.16); color:var(--blue); }
    label { display:grid; gap:8px; margin-top:16px; color:var(--muted); font-size:.92rem; }
    input, select, textarea { width:100%; border:1px solid var(--line); border-radius:16px; background:rgba(0,0,0,.24); color:var(--text); padding:12px 14px; font:inherit; outline:none; }
    textarea { min-height:280px; resize:vertical; font-family:"Consolas", "Microsoft YaHei", monospace; }
    input:focus, select:focus, textarea:focus { border-color:rgba(24,200,245,.7); box-shadow:0 0 0 3px rgba(24,200,245,.18); }
    .row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    .check { display:flex; align-items:center; gap:10px; margin-top:16px; color:var(--text); }
    .check input { width:18px; height:18px; }
    .actions { display:flex; flex-wrap:wrap; gap:12px; margin-top:20px; }
    button.primary { min-height:48px; border:0; border-radius:999px; background:linear-gradient(90deg,var(--red),var(--blue)); color:white; padding:12px 20px; font-weight:800; cursor:pointer; }
    button.secondary, a.secondary { min-height:48px; display:inline-flex; align-items:center; border:1px solid var(--line); border-radius:999px; background:rgba(255,255,255,.06); color:var(--text); padding:12px 20px; font-weight:700; text-decoration:none; cursor:pointer; }
    .status { margin-top:16px; min-height:28px; font-weight:700; }
    .status.ok { color:#67e8f9; } .status.error { color:#fb7185; }
    ul { list-style:none; padding:0; margin:0; display:grid; gap:10px; }
    li { border:1px solid var(--line); border-radius:18px; padding:14px; display:grid; gap:4px; }
    li span { color:var(--blue); font-size:.78rem; font-weight:800; letter-spacing:.12em; }
    li strong { font-size:1rem; } li code, li em { color:var(--muted); font-style:normal; font-size:.84rem; }
    .hint { border-left:3px solid var(--blue); padding-left:14px; }
    @media (max-width: 880px) { header, .grid, .row { grid-template-columns:1fr; } header { align-items:start; flex-direction:column; } }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <p style="color:var(--blue);font-weight:800;letter-spacing:.28em;text-transform:uppercase;margin:0 0 12px;">QiLinSec Local Admin</p>
        <h1>麒麟安全团队内容后台</h1>
        <p>本工具仅供本机使用，会把公告和博客直接保存为 Markdown 文件。</p>
      </div>
      <a class="secondary" href="http://127.0.0.1:4321" target="_blank" rel="noreferrer">打开官网预览</a>
    </header>

    <div class="grid">
      <section class="panel">
        <div class="tabs">
          <button class="tab active" type="button" data-kind="announcements">写公告</button>
          <button class="tab" type="button" data-kind="posts">写博客</button>
        </div>
        <form id="contentForm">
          <input type="hidden" name="kind" value="announcements" />
          <label>标题<input name="title" required placeholder="例如：2026 春季招新公告" /></label>
          <label>摘要<input name="description" required placeholder="一句话概括这篇内容" /></label>
          <div class="row">
            <label>日期<input name="date" type="date" value="${today}" /></label>
            <label>文件名 Slug（可空）<input name="slug" placeholder="例如：spring-recruitment" /></label>
          </div>
          <div class="row">
            <label>分类
              <select name="category" id="categorySelect">
                ${announcementCategories.map((category) => `<option>${category}</option>`).join("")}
              </select>
            </label>
            <label>标签<input name="tags" placeholder="多个标签用逗号分隔，例如：招新, CTF" /></label>
          </div>
          <label class="check" id="pinnedWrap"><input name="pinned" type="checkbox" /> 置顶公告</label>
          <label>正文 Markdown<textarea name="body" required placeholder="在这里输入正文，支持 Markdown。"></textarea></label>
          <div class="actions">
            <button class="primary" type="submit">保存 Markdown</button>
            <button class="secondary" type="button" id="previewBtn">预览正文</button>
            <button class="secondary" type="reset">清空</button>
          </div>
          <div class="status" id="status"></div>
        </form>
      </section>

      <aside class="panel">
        <h2 style="margin-top:0;">已有内容</h2>
        <p class="hint">保存后请回到官网开发服务页面刷新；如果新增了文件，Astro 通常会自动热更新。</p>
        <ul id="contentList">${itemRows || "<li><strong>暂无内容</strong></li>"}</ul>
        <h2>正文预览</h2>
        <div class="panel" id="preview" style="box-shadow:none;background:rgba(0,0,0,.16);min-height:160px;"><p>点击“预览正文”后显示。</p></div>
      </aside>
    </div>
  </main>

<script>
const form = document.querySelector('#contentForm');
const statusEl = document.querySelector('#status');
const preview = document.querySelector('#preview');
const tabs = document.querySelectorAll('.tab');
const categorySelect = document.querySelector('#categorySelect');
const pinnedWrap = document.querySelector('#pinnedWrap');
const announcementCategories = ${JSON.stringify(announcementCategories)};

const escapeHtml = (value = '') => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const renderMarkdownLite = (value) => escapeHtml(value)
  .replace(/^### (.*)$/gm, '<h3>$1</h3>')
  .replace(/^## (.*)$/gm, '<h2>$1</h2>')
  .replace(/^# (.*)$/gm, '<h1>$1</h1>')
  .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  .replace(/^- (.*)$/gm, '<li>$1</li>')
  .replace(/\n/g, '<br>');

const setKind = (kind) => {
  form.kind.value = kind;
  tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.kind === kind));
  if (kind === 'announcements') {
    categorySelect.innerHTML = announcementCategories.map((category) => '<option>' + category + '</option>').join('');
    pinnedWrap.style.display = 'flex';
  } else {
    categorySelect.innerHTML = '<option>技术文章</option><option>漏洞复现</option><option>CTF Writeup</option><option>红蓝复盘</option><option>安全开发</option>';
    pinnedWrap.style.display = 'none';
    form.pinned.checked = false;
  }
};

tabs.forEach((tab) => tab.addEventListener('click', () => setKind(tab.dataset.kind)));
document.querySelector('#previewBtn').addEventListener('click', () => {
  preview.innerHTML = renderMarkdownLite(form.body.value || '暂无正文');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  statusEl.textContent = '保存中...';
  statusEl.className = 'status';

  const data = Object.fromEntries(new FormData(form).entries());
  data.pinned = form.pinned.checked;

  try {
    const response = await fetch('/api/content', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '保存失败');
    statusEl.textContent = '已保存：' + result.relativePath;
    statusEl.className = 'status ok';
  } catch (error) {
    statusEl.textContent = error.message;
    statusEl.className = 'status error';
  }
});
</script>
</body>
</html>`;
};

const handleSave = async (request, response) => {
  const payload = await readJsonBody(request);
  const kind = payload.kind;
  const dir = getCollectionPath(kind);
  await mkdir(dir, { recursive: true });

  const markdown = buildMarkdown(payload);
  const slug = slugify(payload.slug || payload.title);
  const filePath = await uniqueFilePath(dir, slug);
  await writeFile(filePath, markdown, "utf8");

  sendJson(response, 201, {
    ok: true,
    relativePath: path.relative(rootDir, filePath).replaceAll(path.sep, "/"),
  });
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host || `${host}:${port}`}`);

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/admin")) {
      send(response, 200, await renderAdmin());
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/content") {
      sendJson(response, 200, { items: await listContent() });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/content") {
      await handleSave(request, response);
      return;
    }

    send(response, 404, "Not found", "text/plain; charset=utf-8");
  } catch (error) {
    sendJson(response, 400, { ok: false, error: error.message || "请求失败" });
  }
});

server.listen(port, host, () => {
  console.log(`QiLinSec local admin running at http://${host}:${port}`);
  console.log("Press Ctrl+C to stop.");
});
