// Pricing data for services, and sample services covering several budgets. All fictional.
export const METHODS_PRICE = ['fixed', 'negotiable'];
export const CATEGORIES = ['web', 'mobile', 'design', 'data', 'infra', 'security', 'other'];
/** Market coverage only: developers pick the label and set whatever price they like. */
export const SEGMENTS = ['student', 'personal', 'business', 'professional', 'enterprise'];

const L = (id, en, ja) => ({ id, en, ja });
const SPEC_CATEGORY = { frontend: 'web', backend: 'web', fullstack: 'web', mobile: 'mobile', design: 'design', ai: 'data', devops: 'infra', security: 'security' };
const segmentOf = (price) => (price < 1e6 ? 'student' : price < 5e6 ? 'personal' : price < 15e6 ? 'business' : price < 40e6 ? 'professional' : 'enterprise');

// existing demo services: [category, priceType, segment, price when there was no package]
const EXISTING = {
  s1: ['web', 'negotiable', 'business'], s2: ['web', 'fixed', 'personal'], s3: ['design', 'negotiable', 'business'],
  s4: ['mobile', 'negotiable', 'professional', 18000000], s5: ['infra', 'fixed', 'personal'], s6: ['security', 'negotiable', 'business', 8000000],
};

// [id, developer, category, priceType, segment, price, title, description, stack]
const SAMPLES = [
  ['n1', 'rizki-mustofa', 'web', 'fixed', 'student', 350000, L('Landing page portofolio pelajar', 'Student portfolio page', '学生向けポートフォリオ'), L('Satu halaman responsif untuk tugas atau portofolio.', 'One responsive page for coursework or a portfolio.', '課題や作品紹介向けの1ページ。'), ['HTML', 'CSS', 'JavaScript']],
  ['n2', 'salman-alfarizi', 'web', 'negotiable', 'personal', 1500000, L('Website toko untuk UMKM', 'Shop website for small businesses', '小規模店舗向けサイト'), L('Katalog produk, kontak pesanan, dan peta lokasi.', 'Product catalogue, order contact and location map.', '商品一覧、注文窓口、地図。'), ['React', 'Vite']],
  ['n3', 'salman-alfarizi', 'web', 'fixed', 'student', 250000, L('Perbaikan tampilan responsif', 'Responsive layout fix', 'レスポンシブ修正'), L('Merapikan tampilan HP untuk maksimal 3 halaman.', 'Tidies the phone layout of up to 3 pages.', '3ページまでのスマホ表示を調整。'), ['CSS']],
  ['n4', 'mizan-nurhakim', 'web', 'negotiable', 'business', 7000000, L('REST API dan basis data', 'REST API and database', 'REST APIとデータベース'), L('Perancangan skema, API, dan dokumentasi.', 'Schema design, API and documentation.', 'スキーマ設計、API、文書化。'), ['Go', 'PostgreSQL']],
  ['n5', 'rendy-muhamad-dezan', 'design', 'fixed', 'personal', 1200000, L('Desain logo dan identitas usaha', 'Logo and brand identity', 'ロゴとブランド設計'), L('Logo, warna, dan panduan pemakaian singkat.', 'Logo, colours and a short usage guide.', 'ロゴ、配色、簡単な使用ガイド。'), ['Figma']],
  ['n6', 'muhamad-fadil-furqon-al-qudsi', 'mobile', 'fixed', 'personal', 4000000, L('Aplikasi Android katalog sederhana', 'Simple Android catalogue app', '簡易Androidカタログアプリ'), L('Daftar produk dan tombol pesan.', 'Product list with an order button.', '商品一覧と注文ボタン。'), ['Flutter']],
  ['n7', 'aqil-safaat', 'data', 'negotiable', 'professional', 20000000, L('Chatbot layanan pelanggan', 'Customer service chatbot', 'カスタマーサポート用チャットボット'), L('Menjawab pertanyaan umum dari data usaha Anda.', 'Answers common questions from your business data.', '自社データからよくある質問に回答。'), ['Python', 'FastAPI']],
  ['n8', 'zidan-gunawan', 'infra', 'negotiable', 'enterprise', 45000000, L('Infrastruktur dan pemantauan skala besar', 'Large-scale infrastructure and monitoring', '大規模インフラと監視'), L('Otomasi deploy, pemantauan, dan pemulihan untuk banyak layanan.', 'Deployment automation, monitoring and recovery for many services.', '多数のサービスの自動化・監視・復旧。'), ['Kubernetes', 'Terraform']],
  ['n9', 'rina-rahmawijaya', 'security', 'fixed', 'personal', 2000000, L('Pemeriksaan keamanan dasar website', 'Basic website security check', '基本セキュリティ点検'), L('Pemeriksaan berizin dan daftar perbaikan.', 'An authorised check and a fix list.', '許可を得た点検と改善リスト。'), ['OWASP']],
  ['n10', 'amelia-pujaniarsih', 'web', 'negotiable', 'enterprise', 75000000, L('Sistem informasi perusahaan', 'Company information system', '企業向け情報システム'), L('Banyak peran pengguna, laporan, dan integrasi.', 'Multiple roles, reporting and integrations.', '複数の権限、帳票、外部連携。'), ['Next.js', 'PostgreSQL']],
  ['n11', 'amelia-pujaniarsih', 'web', 'fixed', 'professional', 18000000, L('Dashboard admin usaha', 'Business admin dashboard', '業務用管理画面'), L('Login, data utama, dan ringkasan harian.', 'Sign-in, core records and daily summary.', 'ログイン、基本データ、日次集計。'), ['React', 'Node.js']],
];

/** Gives every service a price, a pricing method and a category. Nothing is removed. */
export function upgradeServices(d) {
  for (const x of d.services) {
    if (x.priceType) continue;
    const meta = EXISTING[x.id];
    const listed = x.packages[0]?.price;
    x.price = listed ?? meta?.[3] ?? 0;
    x.category = meta?.[0] || SPEC_CATEGORY[x.spec] || 'other';
    x.priceType = meta?.[1] || 'negotiable';
    x.segment = meta?.[2] || segmentOf(x.price);
    x.active = true;
  }
  // The second package of the demo web service becomes a service of its own, with its own price.
  const web = d.services.find((x) => x.id === 's1');
  if (web?.packages[1] && !d.services.some((x) => x.id === 's1-product')) {
    const pkg = web.packages[1];
    const suffix = (title) => (typeof title === 'string' ? `${title} (${pkg.name})` : Object.fromEntries(Object.entries(title).map(([k, v]) => [k, `${v} (${pkg.name})`])));
    d.services.push({ ...web, id: 's1-product', title: suffix(web.title), desc: pkg.desc || web.desc, price: pkg.price, segment: 'professional', packages: [pkg] });
    web.packages = [web.packages[0]];
  }
  for (const [id, memberId, category, priceType, segment, price, title, desc, stack] of SAMPLES) {
    const m = d.members.find((x) => x.id === memberId);
    if (!m || d.services.some((x) => x.id === id)) continue;
    d.services.push({ id, memberId, spec: m.spec, category, priceType, segment, price, title, desc, stack, projectIds: [], packages: [], team: false, active: true });
  }
}
