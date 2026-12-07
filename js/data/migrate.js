// Upgrades stored data in place. Nothing is ever dropped or reset: missing fields are added,
// and the account roster below is applied exactly once.
import { createSeed, ROLES } from './seed.js';
import { upgradeServices } from './catalog.js';

export const VERSION = 8;

/** Demo accounts (with their projects and activity) that the roster takes over. */
export const REPLACES = {
  raka: 'arman-hardiansyah', nadia: 'rizki-mustofa', haruto: 'mizan-nurhakim', sinta: 'rendy-muhamad-dezan',
  bima: 'muhamad-fadil-furqon-al-qudsi', aiko: 'aqil-safaat', dimas: 'zidan-gunawan', putri: 'rina-rahmawijaya',
  arif: 'salman-alfarizi', maria: 'amelia-pujaniarsih',
};

/** Source of truth for these accounts: [id, name, appRole, spec]. */
export const ROSTER = [
  ['arman-hardiansyah', 'Arman Hardiansyah', 'admin', 'fullstack'],
  ['rizki-mustofa', 'Rizki Mustofa', 'admin', 'frontend'],
  ['mizan-nurhakim', 'Mizan Nurhakim', 'member', 'backend'],
  ['rendy-muhamad-dezan', 'Rendy Muhamad Dezan', 'member', 'design'],
  ['muhamad-fadil-furqon-al-qudsi', 'Muhamad Fadil Furqon Al-Qudsi', 'member', 'mobile'],
  ['aqil-safaat', 'Aqil Safaat', 'member', 'ai'],
  ['zidan-gunawan', 'Zidan Gunawan', 'member', 'devops'],
  ['rina-rahmawijaya', 'Rina Rahmawijaya', 'member', 'security'],
  ['salman-alfarizi', 'Salman Alfarizi', 'member', 'frontend'],
  ['amelia-pujaniarsih', 'Amelia Pujaniarsih', 'member', 'fullstack'],
];

/** Replace an account id wherever it is referenced (owners, likes, messages, links). */
function renameId(node, from, to) {
  if (Array.isArray(node)) { node.forEach((v, i) => { if (v === from) node[i] = to; else renameId(v, from, to); }); return; }
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if (v === from) node[k] = to;
    else if (k === 'link' && v === `/developers/${from}`) node[k] = `/developers/${to}`;
    else renameId(v, from, to);
  }
}

function applyRoster(d, renamed) {
  const now = new Date().toISOString();
  for (const [id, name, appRole, spec] of ROSTER) {
    // Match by id; fall back to an exact name so an existing account is never duplicated.
    let m = d.members.find((x) => x.id === id) || d.members.find((x) => x.name.trim().toLowerCase() === name.toLowerCase());
    if (m) {
      if (m.id !== id) { renamed.push([m.id, id]); renameId(d, m.id, id); }
      // The headline follows the specialization only if it was still the default one.
      if (m.spec !== spec && JSON.stringify(m.role) === JSON.stringify(ROLES[m.spec])) m.role = ROLES[spec];
      Object.assign(m, { name, appRole, spec });
    } else {
      // No invented biography, skills or ratings for these people: they fill in their own.
      d.members.push({
        id, name, appRole, spec, role: ROLES[spec], bio: '', years: 0, availability: 'open', skills: [], following: [], experience: [], portfolio: [],
        visibility: 'public', portfolioVisible: true, avatar: '', cover: '', suspended: false, joinedAt: now, lastActive: now,
        contacts: { email: '', github: '', linkedin: '', website: '' }, publish: { email: false, github: false, linkedin: false, website: false },
      });
    }
  }
}

const filled = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.values(v).some(Boolean) : Boolean(v));

/** Hand each demo account over to its roster person. One account per person remains. */
function replaceDemo(d, renamed) {
  for (const [from, to] of Object.entries(REPLACES)) {
    const demo = d.members.find((m) => m.id === from);
    if (!demo) continue;
    const [, name, appRole, spec] = ROSTER.find((r) => r[0] === to);
    const oldName = demo.name;
    const own = d.members.find((m) => m.id === to) || d.members.find((m) => m !== demo && m.name.trim().toLowerCase() === name.toLowerCase());
    if (own) {
      d.members.splice(d.members.indexOf(own), 1);
      if (own.id !== to) { renamed.push([own.id, to]); renameId(d, own.id, to); }
    }
    renamed.push([from, to]);
    renameId(d, from, to);
    // Anything the person had already filled in on their own account wins over demo values.
    if (own) for (const key of ['bio', 'avatar', 'cover', 'skills', 'experience', 'portfolio', 'following', 'contacts', 'publish']) if (filled(own[key])) demo[key] = own[key];
    // Demo contact links carried the old name.
    for (const [key, value] of Object.entries(demo.contacts || {})) if (String(value).includes('example.com')) demo.contacts[key] = value.replace(from, to);
    Object.assign(demo, { name, appRole, spec, role: ROLES[spec], visibility: 'public' });
    for (const i of d.inquiries) {
      if (i.name === oldName) i.name = name;
      const o = i.order;
      if (!o) continue;
      if (o.devId === to) o.devName = name;
      for (const e of o.history) if (e.byId === to) e.byName = name;
      for (const msg of o.chat) if (msg.senderId === to) msg.senderName = name;
    }
  }
}

/** Sample ratings and feature lists for the demo projects of the roster accounts. */
function addProjectSamples(d) {
  const L = (id, en, ja) => ({ id, en, ja });
  const F = (title, desc) => ({ title, desc });
  const auth = F(L('Autentikasi', 'Authentication', '認証'), L('Masuk dan hak akses sesuai peran.', 'Sign-in with role-based access.', 'ログインと役割ごとの権限。'));
  const dash = F(L('Dashboard admin', 'Admin dashboard', '管理画面'), L('Ringkasan data harian untuk pengelola.', 'Daily overview for the manager.', '管理者向けの日次一覧。'));
  const alerts = F(L('Notifikasi', 'Notifications', '通知'), L('Pengingat saat ada hal yang perlu ditindaklanjuti.', 'Reminders when something needs attention.', '対応が必要なときに知らせます。'));
  const reports = F(L('Laporan dan ekspor', 'Reports and export', 'レポート出力'), L('Rekap yang bisa diunduh.', 'Downloadable summaries.', '集計をダウンロードできます。'));
  const samples = {
    kelas: [4.5, [auth, alerts]], tandur: [4.7, [auth, alerts]], posyandu: [4.6, [auth, reports]], aksara: [4.6, [auth, reports]], rilis: [4.4, [alerts, dash]],
    pagar: [4.8, [auth, reports]], antre: [4.5, [auth, dash, alerts]], warung: [4.3, [reports, alerts]],
  };
  for (const [id, [sampleRating, features]] of Object.entries(samples)) {
    const p = d.projects.find((x) => x.id === id);
    if (p && !p.features) Object.assign(p, { sampleRating, features, purpose: p.summary });
  }
}

/** Two open orders so the handover step can be tried straight away. */
function addOpenOrders(d) {
  const client = d.members.find((m) => m.id === 'dewi');
  if (!client) return;
  const ago = (days) => new Date(Date.now() - days * 864e5).toISOString();
  const make = (id, devId, subject, stage, delivery) => {
    const dev = d.members.find((m) => m.id === devId);
    if (!dev || d.inquiries.some((i) => i.id === id)) return;
    const event = (key, by, days) => ({ key, byId: by.id, byName: by.name, at: ago(days) });
    const chat = [{ id: `${id}-m1`, senderId: dev.id, senderName: dev.name, role: 'developer', at: ago(5), text: 'Pembayaran sudah dikonfirmasi, pengerjaan saya mulai.', file: null }];
    if (delivery) chat.push({ id: `${id}-m2`, senderId: dev.id, senderName: dev.name, role: 'developer', at: ago(1), text: `Hasil pekerjaan sudah saya serahkan, silakan diperiksa.\n${delivery.link}`, file: null });
    d.inquiries.unshift({
      id, type: 'website', targetId: dev.id, serviceId: null, fromId: client.id, name: client.name, kind: 'shop', budget: 'mid', deadline: '', status: 'accepted', at: ago(8),
      subject, brief: 'Contoh pesanan untuk mencoba alur serah hasil.', messages: [],
      order: {
        stage, devId: dev.id, devName: dev.name, clientName: client.name, price: 4500000, scope: 'Halaman katalog, detail produk, dan formulir pesanan.', method: 'qris',
        quotedAt: ago(7), paySentAt: ago(6), paidAt: ago(5), startedAt: ago(5), ...(delivery ? { delivery, deliveredAt: ago(1) } : {}),
        history: [event('quoted', dev, 7), event('paySent', client, 6), event('paid', dev, 5), ...(delivery ? [event('delivered', dev, 1)] : [])],
        chat,
      },
    });
  };
  make('contoh-dikerjakan', 'salman-alfarizi', 'Katalog Online Toko Sumber Rejeki', 'working');
  make('contoh-diserahkan', 'amelia-pujaniarsih', 'Pemesanan Antar Toko Sumber Rejeki', 'delivered', {
    link: 'https://example.com/demo/pemesanan', file: null, purpose: 'Pelanggan bisa memesan antar tanpa menelepon.', stack: ['Next.js', 'PostgreSQL'],
    features: [{ title: 'Formulir pesanan', desc: 'Pilih barang, alamat, dan jadwal antar.' }, { title: 'Dashboard admin', desc: 'Daftar pesanan masuk dan statusnya.' }],
  });
  // Who confirmed the sample payments: an admin, not the developer.
  const admin = d.members.find((m) => m.appRole === 'admin');
  if (admin) for (const i of d.inquiries) if (['i0', 'contoh-dikerjakan', 'contoh-diserahkan'].includes(i.id)) for (const e of i.order?.history || []) if (e.key === 'paid') Object.assign(e, { byId: admin.id, byName: admin.name });
}

/** Fictional examples so ratings, work history and an archived chat can be seen at once. */
function addSamples(d) {
  const seed = createSeed();
  const L = (id, en, ja) => ({ id, en, ja });
  const F = (title, desc) => ({ title, desc });
  const SAMPLES = {
    0: [4.8, L('Membantu koperasi mencatat stok dan penjualan yang sebelumnya ditulis manual.', 'Helps a cooperative record stock and sales that used to be written by hand.', '手書きだった協同組合の在庫と売上の記録を支援します。'), [F(L('Autentikasi dan hak akses', 'Authentication and permissions', '認証と権限管理'), L('Login dengan peran kasir dan pengelola.', 'Sign-in with cashier and manager roles.', 'レジ担当と管理者の役割別ログイン。')), F(L('Dashboard admin', 'Admin dashboard', '管理ダッシュボード'), L('Ringkasan penjualan harian dan stok menipis.', 'Daily sales and low-stock overview.', '日次売上と在庫不足の一覧。')), F(L('Sistem transaksi', 'Transaction system', '取引システム'), L('Pencatatan pesanan, pembayaran, dan struk.', 'Orders, payments and receipts.', '注文、支払い、レシートの記録。'))]],
    1: [4.5, L('Menyediakan komponen antarmuka yang konsisten dan mudah diakses.', 'Provides consistent, accessible interface components.', '一貫性がありアクセシブルなUI部品を提供します。'), [F(L('Pustaka komponen', 'Component library', 'コンポーネント集'), L('Tombol, form, dan dialog dengan dukungan keyboard.', 'Buttons, forms and dialogs with keyboard support.', 'キーボード対応のボタン、フォーム、ダイアログ。'))]],
    2: [4.6, L('Mengurangi kerja mengetik ulang dokumen pindaian.', 'Cuts down on retyping scanned documents.', 'スキャン文書の打ち直し作業を減らします。'), [F(L('API pemrosesan dokumen', 'Document processing API', '文書処理API'), L('Unggah gambar dan terima teksnya.', 'Upload an image, get its text back.', '画像をアップロードするとテキストを返します。'))]],
  };
  seed.projects.forEach((sample, n) => {
    const p = d.projects.find((x) => x.id === sample.id);
    if (!p || !SAMPLES[n] || p.features) return;
    const [sampleRating, purpose, features] = SAMPLES[n];
    Object.assign(p, { sampleRating, purpose, features });
  });

  const client = d.members.find((m) => m.id === 'dewi');
  const dev = d.members.find((m) => m.id === 'raka');
  if (!client || !dev || d.inquiries.some((i) => i.order)) return;
  const ago = (days) => new Date(Date.now() - days * 864e5).toISOString();
  const event = (key, by, days) => ({ key, byId: by.id, byName: by.name, at: ago(days) });
  const msg = (id, who, role, days, text) => ({ id, senderId: who.id, senderName: who.name, role, at: ago(days), text, file: null });
  d.inquiries.push({
    id: 'i0', type: 'website', targetId: dev.id, serviceId: null, fromId: client.id, name: client.name, kind: 'company', budget: 'mid', deadline: '', status: 'done', at: ago(52),
    subject: 'Profil Toko Sumber Rejeki', brief: L('Website profil usaha dengan daftar cabang dan jam buka.', 'A business profile site with branches and opening hours.', '支店と営業時間を載せた会社サイト。'), messages: [],
    order: {
      stage: 'completed', devId: dev.id, devName: dev.name, clientName: client.name, price: 6500000, scope: 'Halaman profil, daftar cabang, dan formulir pertanyaan.', method: 'transfer',
      quotedAt: ago(50), paySentAt: ago(49), paidAt: ago(48), startedAt: ago(48), deliveredAt: ago(33), completedAt: ago(30), showOnProfile: true,
      delivery: { purpose: 'Memudahkan pelanggan menemukan cabang terdekat dan jam buka tanpa harus menelepon.', stack: ['HTML', 'CSS', 'JavaScript'], features: [F('Daftar cabang', 'Alamat dan jam buka setiap cabang.'), F('Formulir pertanyaan', 'Pelanggan mengirim pertanyaan dari halaman kontak.')] },
      review: { stars: 5, text: 'Pengerjaan sesuai jadwal dan komunikasinya jelas.', at: ago(30) },
      history: [event('quoted', dev, 50), event('paySent', client, 49), event('paid', dev, 48), event('delivered', dev, 33), event('completed', client, 30)],
      chat: [msg('om1', dev, 'developer', 48, 'Pembayaran sudah dikonfirmasi. Mohon kirim daftar alamat cabang.'), msg('om2', client, 'client', 47, 'Ada tiga cabang, daftarnya saya kirim hari ini.'), msg('om3', client, 'client', 31, 'Tolong jam buka hari Minggu diperbaiki.'), msg('om4', dev, 'developer', 31, 'Sudah saya perbaiki, silakan dicek.')],
    },
  });
}

/** Returns the upgraded data and any account ids that changed, or null if the data is unusable. */
export function migrate(d) {
  if (!d || ![1, 2, 3, 4, 5, 6, 7, VERSION].includes(d.version) || !Array.isArray(d.members) || !Array.isArray(d.inquiries ?? [])) return null;
  const renamed = [];
  if (d.version === VERSION) return { data: d, renamed, changed: false };
  if (d.version < 4) {
    if (d.version < 3) {
      const seed = createSeed();
      for (const [key, value] of Object.entries(seed)) if (Array.isArray(value) && !d[key]) d[key] = [];
      for (const i of d.inquiries) {
        i.messages ||= [];
        i.status = { replied: 'reviewing', closed: 'done' }[i.status] || i.status;
      }
      if (!d.members.some((m) => m.id === 'dewi')) { const dewi = seed.members.find((m) => m.id === 'dewi'); if (dewi) d.members.push(dewi); }
      addSamples(d);
      replaceDemo(d, renamed);
      applyRoster(d, renamed);
    } else {
      replaceDemo(d, renamed);
    }
    addProjectSamples(d);
    addOpenOrders(d);
  }
  d.withdrawals ||= [];
  // Second admin, so nobody has to decide their own disputes or withdrawals. Applied once.
  const second = d.version < 6 && d.members.find((m) => m.id === 'rizki-mustofa');
  if (second) second.appRole = 'admin';
  if (d.version < 7) {
    upgradeServices(d);
    // Reviews are now shown automatically. Ones whose author had declined stay private.
    for (const i of d.inquiries) if (i.order?.review && i.order.showOnProfile === false) i.order.review.private = true;
  }
  // Nobody follows themselves, and nobody twice.
  for (const m of d.members) if (Array.isArray(m.following)) m.following = [...new Set(m.following)].filter((id) => id !== m.id);
  d.version = VERSION;
  return { data: d, renamed, changed: true };
}
