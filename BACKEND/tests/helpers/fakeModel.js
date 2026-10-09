// Tiny in-memory stand-in for the Mongoose API surface our controllers use.
let n = 0;
const oid = () => (++n).toString(16).padStart(24, "0");

function matches(doc, filter) {
  return Object.entries(filter).every(([k, v]) => {
    if (v && typeof v === "object" && "$gte" in v) return new Date(doc[k]) >= v.$gte;
    return String(doc[k]) === String(v);
  });
}

function makeModel() {
  const rows = [];
  const wrap = (doc) => {
    if (!doc) return doc;
    doc.save = async () => { doc.updatedAt = new Date(); return doc; };
    doc.toObject = () => JSON.parse(JSON.stringify({ ...doc, save: undefined, toObject: undefined }));
    return doc;
  };
  const chain = (arr) => {
    const c = {
      select(s) { if (typeof s === "string" && s.startsWith("-")) { const drop = s.slice(1).split(" -"); arr = arr.map((d) => { const o = { ...d }; drop.forEach((k) => delete o[k.replace("-", "")]); return o; }); } return c; },
      sort(s) { const [k, dir] = Object.entries(s)[0]; arr = [...arr].sort((a, b) => (new Date(a[k]) - new Date(b[k])) * dir); return c; },
      limit(x) { arr = arr.slice(0, x); return c; },
      lean() { return c; },
      then(res, rej) { return Promise.resolve(arr).then(res, rej); },
    };
    return c;
  };
  return {
    rows,
    async create(data) { const d = wrap({ _id: oid(), createdAt: new Date(), updatedAt: new Date(), ...data }); rows.push(d); return d; },
    find(filter = {}) { return chain(rows.filter((d) => matches(d, filter))); },
    findOne(filter) { const f = rows.find((d) => matches(d, filter)); const c = chain(f ? [f] : []); c.then = (res, rej) => Promise.resolve(f || null).then(res, rej); c.lean = () => c; c.select = () => c; return c; },
    async findById(id) { return rows.find((d) => d._id === id) || null; },
    async bulkWrite() {},
  };
}
module.exports = { makeModel };
