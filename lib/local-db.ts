// 手机本地数据库层 — 替代 Prisma/SQLite
// 整个库作为一个 JSON 文档存在 IndexedDB，首次访问加载进内存，
// 提供贴近 Prisma 语义的 CRUD，方便把 lib/*.ts 从 Prisma 平移过来。
//
// 设计要点：
//  - 单 DB「fitai-local」单 object store「kv」，整库 JSON 存在 key「db」下。
//  - 每张「表」就是文档里的一个数组；id 自增计数器存在 seq 里。
//  - 所有写操作 await 落盘，保证手机杀进程后数据不丢。
//  - 服务端/构建期 (无 indexedDB) 退化成纯内存，便于 next build 预渲染不报错。

export type Row = Record<string, any> & { id: number };
type Doc = { tables: Record<string, Row[]>; seq: Record<string, number> };

const DB_NAME = "fitai-local";
const STORE = "kv";
const KEY = "db";

let _doc: Doc | null = null;
let _idb: Promise<IDBDatabase> | null = null;
let _writeChain: Promise<void> = Promise.resolve();

function hasIDB(): boolean {
  return typeof indexedDB !== "undefined";
}

function openIDB(): Promise<IDBDatabase> {
  if (_idb) return _idb;
  _idb = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return _idb;
}

async function load(): Promise<Doc> {
  if (_doc) return _doc;
  if (!hasIDB()) {
    _doc = { tables: {}, seq: {} };
    return _doc;
  }
  const db = await openIDB();
  const raw = await new Promise<any>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const doc: Doc = raw && typeof raw === "object" ? raw : { tables: {}, seq: {} };
  if (!doc.tables) doc.tables = {};
  if (!doc.seq) doc.seq = {};
  _doc = doc;
  return doc;
}

// 写操作串行化落盘，避免并发事务互相覆盖
async function persist(): Promise<void> {
  if (!hasIDB() || !_doc) return;
  const snapshot = _doc;
  _writeChain = _writeChain.then(
    () =>
      new Promise<void>((resolve, reject) => {
        openIDB().then((db) => {
          const tx = db.transaction(STORE, "readwrite");
          tx.objectStore(STORE).put(snapshot, KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        }, reject);
      }),
  );
  return _writeChain;
}

async function table(name: string): Promise<Row[]> {
  const d = await load();
  if (!d.tables[name]) d.tables[name] = [];
  return d.tables[name];
}

// ── 匹配 / 排序 ────────────────────────────────────────────────
type Where = Record<string, any> | ((row: Row) => boolean) | undefined;
type OrderBy = Record<string, "asc" | "desc"> | undefined;

function match(row: Row, where: Where): boolean {
  if (!where) return true;
  if (typeof where === "function") return where(row);
  return Object.entries(where).every(([k, v]) => row[k] === v);
}

function sortRows(rows: Row[], orderBy: OrderBy): Row[] {
  if (!orderBy) return rows;
  const entries = Object.entries(orderBy);
  if (!entries.length) return rows;
  const [field, dir] = entries[0];
  const sign = dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (av < bv) return -1 * sign;
    if (av > bv) return 1 * sign;
    return 0;
  });
}

// ── 公共 CRUD（贴近 Prisma 语义）─────────────────────────────────
export async function findMany(
  name: string,
  opts?: { where?: Where; orderBy?: OrderBy; take?: number },
): Promise<Row[]> {
  const t = await table(name);
  let rows = t.filter((r) => match(r, opts?.where));
  rows = sortRows(rows, opts?.orderBy);
  if (opts?.take != null) rows = rows.slice(0, opts.take);
  // 返回拷贝，避免外部直接改到内存里的引用
  return rows.map((r) => ({ ...r }));
}

export async function findFirst(
  name: string,
  opts?: { where?: Where; orderBy?: OrderBy },
): Promise<Row | null> {
  const rows = await findMany(name, { ...opts, take: 1 });
  return rows[0] ?? null;
}

export async function count(name: string, where?: Where): Promise<number> {
  const t = await table(name);
  return t.filter((r) => match(r, where)).length;
}

export async function insert(name: string, data: Record<string, any>): Promise<Row> {
  const d = await load();
  const t = await table(name);
  const id = (d.seq[name] ?? 0) + 1;
  d.seq[name] = id;
  const row: Row = { id, ...data };
  t.push(row);
  await persist();
  return { ...row };
}

export async function updateMany(
  name: string,
  where: Where,
  data: Record<string, any>,
): Promise<number> {
  const t = await table(name);
  let n = 0;
  for (const r of t) {
    if (match(r, where)) {
      Object.assign(r, data);
      n++;
    }
  }
  if (n) await persist();
  return n;
}

export async function update(
  name: string,
  where: Where,
  data: Record<string, any>,
): Promise<Row | null> {
  const t = await table(name);
  const r = t.find((x) => match(x, where));
  if (!r) return null;
  Object.assign(r, data);
  await persist();
  return { ...r };
}

export async function upsert(
  name: string,
  where: Where,
  create: Record<string, any>,
  updateData: Record<string, any>,
): Promise<Row> {
  const t = await table(name);
  const r = t.find((x) => match(x, where));
  if (r) {
    Object.assign(r, updateData);
    await persist();
    return { ...r };
  }
  return insert(name, create);
}

export async function deleteMany(name: string, where?: Where): Promise<number> {
  const d = await load();
  const t = await table(name);
  const before = t.length;
  const kept = t.filter((r) => !match(r, where));
  d.tables[name] = kept;
  const removed = before - kept.length;
  if (removed) await persist();
  return removed;
}

// 表为空时灌入种子数据（用于补剂/装备等静态品牌库）
export async function seedIfEmpty(
  name: string,
  rows: Array<Record<string, any>>,
): Promise<void> {
  const t = await table(name);
  if (t.length > 0) return;
  for (const row of rows) await insert(name, row);
}

// 表为空时整批灌入「带原始 id」的种子数据（保留外键引用，如 product.brandId）。
// seq 计数器推进到最大 id，之后新增不会撞 id。
export async function bulkLoadIfEmpty(
  name: string,
  rows: Array<Record<string, any>>,
): Promise<void> {
  const d = await load();
  const t = await table(name);
  if (t.length > 0) return;
  d.tables[name] = rows.map((r) => ({ ...r })) as Row[];
  const maxId = rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0);
  d.seq[name] = Math.max(d.seq[name] ?? 0, maxId);
  await persist();
}

// ── 备份 / 恢复 / 重置（后续给用户做数据导出用）─────────────────
export async function exportAll(): Promise<Doc> {
  const d = await load();
  return JSON.parse(JSON.stringify(d));
}

export async function importAll(doc: Doc): Promise<void> {
  _doc = {
    tables: doc.tables ?? {},
    seq: doc.seq ?? {},
  };
  await persist();
}

export async function resetAll(): Promise<void> {
  _doc = { tables: {}, seq: {} };
  await persist();
}
