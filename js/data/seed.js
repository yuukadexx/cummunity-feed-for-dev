// Fictional demo data. Seeded text is trilingual: L(Indonesian, English, Japanese).
const L = (id, en, ja) => ({ id, en, ja });
export const MEMBER_ID_MIGRATIONS = {
  raka: 'arman-hardiansyah',
  nadia: 'rizki-mustofa',
  haruto: 'mizan-nurhakim',
  sinta: 'rendy-muhamad-dezan',
  bima: 'muhamad-fadil-furqon-al-qudsi',
  aiko: 'aqil-safaat',
  dimas: 'zidan-gunawan',
  putri: 'rina-rahmawijaya',
  yoga: 'salman-alfarizi',
  maria: 'amelia-pujaniarsih',
};
const NOW = Date.now();
const ago = (days, hours = 0) => new Date(NOW - days * 864e5 - hours * 36e5).toISOString();
const ahead = (days, hour = 19) => { const d = new Date(NOW + days * 864e5); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

export const ROLES = {
  frontend: L('Frontend Developer', 'Frontend Developer', 'フロントエンド開発者'),
  backend: L('Backend Developer', 'Backend Developer', 'バックエンド開発者'),
  fullstack: L('Full-stack Developer', 'Full-stack Developer', 'フルスタック開発者'),
  mobile: L('Mobile Developer', 'Mobile Developer', 'モバイル開発者'),
  design: L('Product Designer', 'Product Designer', 'プロダクトデザイナー'),
  ai: L('Machine Learning Engineer', 'Machine Learning Engineer', '機械学習エンジニア'),
  devops: L('DevOps Engineer', 'DevOps Engineer', 'DevOpsエンジニア'),
  security: L('Security Engineer', 'Security Engineer', 'セキュリティエンジニア'),
};

// id, name, specialization, years, availability, skills, bio, visibility
const PEOPLE = [
  ['arman-hardiansyah', 'Arman Hardiansyah', 'fullstack', 7, 'open', ['TypeScript', 'React', 'Node.js', 'PostgreSQL'], L('Membangun produk web dari skema database sampai detail antarmuka. Senang membantu anggota baru merilis proyek pertama.', 'I build web products from database schema to interface detail, and like helping newer members ship their first project.', 'データベース設計からUIの細部まで、Webプロダクトを一貫して作っています。新しいメンバーの初リリースを手伝うのが好きです。')],
  ['rizki-mustofa', 'Rizki Mustofa', 'frontend', 5, 'open', ['React', 'TypeScript', 'CSS', 'Accessibility'], L('Fokus pada antarmuka yang cepat dan bisa dipakai semua orang, termasuk lewat keyboard dan pembaca layar.', 'Focused on fast interfaces everyone can use, including by keyboard and screen reader.', 'キーボードやスクリーンリーダーも含め、誰でも使える高速なUIに注力しています。')],
  ['mizan-nurhakim', 'Mizan Nurhakim', 'backend', 8, 'limited', ['Go', 'PostgreSQL', 'Redis', 'gRPC'], L('Merancang API dan layanan yang tetap tenang saat beban naik.', 'I design APIs and services that stay calm when traffic rises.', '負荷が増えても安定して動くAPIとサービスを設計しています。')],
  ['rendy-muhamad-dezan', 'Rendy Muhamad Dezan', 'design', 6, 'open', ['Figma', 'Design Systems', 'User Research', 'Prototyping'], L('Mengubah alur yang membingungkan menjadi layar yang jelas, berdasarkan wawancara pengguna.', 'I turn confusing flows into clear screens, based on what users actually say in interviews.', 'ユーザーインタビューをもとに、分かりにくい導線を明快な画面へと作り直します。')],
  ['muhamad-fadil-furqon-al-qudsi', 'Muhamad Fadil Furqon Al-Qudsi', 'mobile', 4, 'open', ['Flutter', 'Dart', 'Kotlin', 'Firebase'], L('Aplikasi mobile yang tetap berguna saat sinyal buruk.', 'Mobile apps that stay useful on a poor connection.', '電波が弱くても使えるモバイルアプリを作っています。')],
  ['aqil-safaat', 'Aqil Safaat', 'ai', 5, 'limited', ['Python', 'PyTorch', 'FastAPI', 'NLP'], L('Meneliti pemrosesan bahasa Indonesia dan Jepang, lalu menjadikannya layanan yang bisa dipakai.', 'I work on Indonesian and Japanese language processing and turn it into usable services.', 'インドネシア語と日本語の言語処理を研究し、実用的なサービスにしています。')],
  ['zidan-gunawan', 'Zidan Gunawan', 'devops', 7, 'busy', ['Docker', 'Kubernetes', 'Terraform', 'GitHub Actions'], L('Membuat rilis menjadi hal yang membosankan, dalam arti yang baik.', 'I make releases boring, in the good way.', 'リリースを良い意味で退屈な作業にします。')],
  ['rina-rahmawijaya', 'Rina Rahmawijaya', 'security', 6, 'open', ['OWASP', 'Python', 'Burp Suite', 'Threat Modeling'], L('Membantu tim menemukan celah sebelum orang lain menemukannya.', 'I help teams find the holes before someone else does.', '他の誰かに見つかる前に、チームが脆弱性を発見できるよう支援します。')],
  ['salman-alfarizi', 'Salman Alfarizi', 'frontend', 3, 'open', ['Vue', 'JavaScript', 'CSS', 'Vite'], L('Menyukai CSS modern dan komponen yang sederhana.', 'I like modern CSS and small, plain components.', 'モダンCSSとシンプルなコンポーネントが好きです。')],
  ['amelia-pujaniarsih', 'Amelia Pujaniarsih', 'fullstack', 6, 'limited', ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL'], L('Membangun alat internal yang benar-benar dipakai tim setiap hari.', 'I build internal tools that teams actually open every day.', 'チームが毎日使う社内ツールを作っています。')],
  ['fajar', 'Fajar Nugroho', 'backend', 4, 'open', ['Java', 'Spring Boot', 'MySQL', 'Kafka'], L('Backend untuk sistem pembayaran dan antrean pesan.', 'Backend work on payments and message queues.', '決済とメッセージキューのバックエンドを担当しています。')],
  ['yui', 'Yui Nakamura', 'design', 4, 'open', ['Figma', 'Motion', 'Illustration', 'CSS'], L('Desainer yang juga menulis CSS agar hasil akhir sesuai rancangan.', 'A designer who writes CSS so the result matches the intent.', '設計どおりに仕上げるため、CSSも書くデザイナーです。')],
  ['arif', 'Arif Hidayat', 'mobile', 5, 'busy', ['React Native', 'TypeScript', 'Swift', 'SQLite'], L('Membuat aplikasi lintas platform yang terasa seperti aplikasi asli.', 'Cross-platform apps that feel native.', 'ネイティブのように感じるクロスプラットフォームアプリを作ります。')],
  ['clara', 'Clara Wijaya', 'ai', 3, 'open', ['Python', 'scikit-learn', 'Pandas', 'SQL'], L('Menjembatani analisis data dan fitur produk.', 'Bridging data analysis and product features.', 'データ分析とプロダクト機能の橋渡しをしています。')],
  ['kenji', 'Kenji Watanabe', 'devops', 9, 'limited', ['Linux', 'AWS', 'Prometheus', 'Rust'], L('Observability, keandalan, dan sedikit Rust di akhir pekan.', 'Observability, reliability, and some Rust on weekends.', 'オブザーバビリティと信頼性、週末は少しRust。')],
  ['salsa', 'Salsabila Putri', 'frontend', 2, 'open', ['Svelte', 'JavaScript', 'Tailwind CSS', 'Figma'], L('Baru dua tahun menulis kode dan aktif belajar di ruang diskusi.', 'Two years into writing code and learning out loud in discussions.', 'コードを書いて2年。ディスカッションで学びを共有しています。')],
  ['andre', 'Andre Siregar', 'backend', 6, 'open', ['Rust', 'PostgreSQL', 'Axum', 'WebAssembly'], L('Tertarik pada performa dan alat baris perintah.', 'Interested in performance and command-line tools.', 'パフォーマンスとCLIツールに関心があります。')],
  ['lina', 'Lina Hartono', 'fullstack', 5, 'open', ['Laravel', 'PHP', 'Vue', 'MySQL'], L('Membantu usaha kecil memindahkan pekerjaan manual ke aplikasi web.', 'Helping small businesses move manual work into web apps.', '小規模事業者の手作業をWebアプリに移す支援をしています。')],
  ['sora', 'Sora Kobayashi', 'mobile', 3, 'limited', ['Swift', 'SwiftUI', 'iOS', 'Figma'], L('Pengembang iOS yang memperhatikan detail interaksi.', 'iOS developer who sweats interaction details.', '操作の細部にこだわるiOS開発者です。')],
  ['reza', 'Reza Mahendra', 'security', 4, 'busy', ['Go', 'Network Security', 'Linux', 'OWASP'], L('Pengujian keamanan jaringan dan aplikasi.', 'Network and application security testing.', 'ネットワークとアプリのセキュリティ検証をしています。')],
  ['intan', 'Intan Permata', 'design', 3, 'open', ['Figma', 'UX Writing', 'Research', 'Accessibility'], L('Merapikan kata-kata di antarmuka agar orang tidak perlu menebak.', 'I fix interface wording so people don’t have to guess.', '迷わせないUIの言葉づかいを整えています。')],
  ['gilang', 'Gilang Ramadhan', 'frontend', 4, 'limited', ['Angular', 'TypeScript', 'RxJS', 'Jest'], L('Aplikasi dashboard besar dan pengujian otomatis.', 'Large dashboard apps and automated tests.', '大規模ダッシュボードと自動テストを担当しています。')],
  ['private1', 'Wahyu Setiawan', 'backend', 5, 'busy', ['Python', 'Django'], L('Profil ini disetel privat.', 'This profile is private.', 'このプロフィールは非公開です。'), 'private'],
];

function member([id, name, spec, years, availability, skills, bio, visibility = 'public'], i) {
  const handle = name.toLowerCase().replace(/\s+/g, '.');
  return {
    id, name, spec, role: ROLES[spec], years, availability, skills, bio, visibility,
    portfolioVisible: true, avatar: '', cover: '',
    appRole: id === 'arman-hardiansyah' ? 'admin' : 'member', suspended: false,
    joinedAt: ago(420 - i * 15), lastActive: ago(0, (i * 5) % 70 + 1),
    contacts: { email: `${handle}@example.com`, github: `https://example.com/github/${handle}`, linkedin: `https://example.com/linkedin/${handle}`, website: i % 3 === 0 ? `https://example.com/${id}` : '' },
    publish: { email: i % 4 !== 2, github: true, linkedin: i % 3 !== 1, website: true },
    experience: [
      { title: ROLES[spec], org: ['Nusa Labs', 'Kopi Cloud', 'Sakura Works', 'Lintas Digital', 'Orbit Studio'][i % 5], from: 2026 - Math.min(years, 3), to: null },
      { title: L('Developer Lepas', 'Freelance Developer', 'フリーランス開発者'), org: L('Klien mandiri', 'Independent clients', '個人クライアント'), from: 2026 - years, to: 2026 - Math.min(years, 3) },
    ],
    portfolio: [
      { title: L('Studi kasus klien', 'Client case study', 'クライアント事例'), desc: L(`Pekerjaan ${skills[0]} untuk produk yang sedang berjalan.`, `${skills[0]} work on a live product.`, `稼働中プロダクトでの${skills[0]}開発。`), url: `https://example.com/portfolio/${id}` },
    ],
    following: [],
  };
}

// id, owner, title, category, status, stack, contributors, summary, description
const PROJECTS = [
  ['lumbung', 'arman-hardiansyah', 'Lumbung', 'web', 'live', ['React', 'Node.js', 'PostgreSQL'], ['rizki-mustofa', 'rendy-muhamad-dezan'], L('Pencatatan stok dan penjualan untuk koperasi desa.', 'Stock and sales records for village cooperatives.', '村の協同組合向けの在庫・販売管理。'), L('Koperasi masih mencatat stok di buku tulis. Lumbung menyediakan pencatatan sederhana, laporan harian, dan peringatan saat stok menipis.', 'Cooperatives still track stock in notebooks. Lumbung offers simple entry, daily reports and low-stock warnings.', '在庫をノートで管理している協同組合向けに、簡単な入力、日次レポート、在庫僅少の通知を提供します。')],
  ['aksara', 'aqil-safaat', 'Aksara OCR', 'ai', 'progress', ['Python', 'PyTorch', 'FastAPI'], ['clara'], L('Pengenalan teks untuk dokumen cetak berbahasa Indonesia dan Jepang.', 'Text recognition for printed Indonesian and Japanese documents.', 'インドネシア語と日本語の印刷文書向け文字認識。'), L('Aksara membaca hasil pindaian formulir dan mengembalikan teks terstruktur melalui API. Saat ini akurasi tabel masih ditingkatkan.', 'Aksara reads scanned forms and returns structured text through an API. Table accuracy is still being improved.', 'スキャンした帳票を読み取り、構造化テキストをAPIで返します。表の認識精度は改善中です。')],
  ['jejak', 'mizan-nurhakim', 'Jejak', 'devtool', 'live', ['Go', 'Redis', 'PostgreSQL'], ['kenji', 'andre'], L('Pelacak error ringan yang bisa dipasang sendiri.', 'A lightweight, self-hosted error tracker.', 'セルフホストできる軽量エラートラッカー。'), L('Satu biner, satu database. Jejak mengelompokkan error serupa dan mengirim ringkasan harian ke tim.', 'One binary, one database. Jejak groups similar errors and sends the team a daily digest.', 'バイナリ1つとDB1つ。類似エラーをまとめ、チームに日次ダイジェストを送ります。')],
  ['posyandu', 'muhamad-fadil-furqon-al-qudsi', 'Posyandu Pintar', 'mobile', 'live', ['Flutter', 'Firebase', 'Dart'], ['intan'], L('Catatan tumbuh kembang anak yang tetap jalan tanpa internet.', 'Child growth records that keep working offline.', 'オフラインでも使える子どもの成長記録。'), L('Kader posyandu mencatat berat dan tinggi badan di lapangan. Data tersimpan di perangkat dan disinkronkan saat ada sinyal.', 'Community health volunteers record weight and height in the field. Data stays on the device and syncs when there is signal.', '地域の保健ボランティアが現場で体重と身長を記録し、電波がある時に同期します。')],
  ['tandur', 'rendy-muhamad-dezan', 'Tandur UI', 'design', 'live', ['Figma', 'CSS', 'Design Systems'], ['yui', 'rizki-mustofa'], L('Sistem desain terbuka dengan fokus keterbacaan.', 'An open design system focused on legibility.', '可読性を重視したオープンなデザインシステム。'), L('Token warna, tipografi, dan komponen yang diuji kontrasnya, lengkap dengan panduan pemakaian.', 'Color tokens, type and components with checked contrast and usage notes.', 'コントラストを検証した色トークン、書体、コンポーネントと利用ガイド。')],
  ['rilis', 'zidan-gunawan', 'Rilis CLI', 'infra', 'progress', ['Rust', 'GitHub Actions', 'Docker'], ['andre'], L('Alat baris perintah untuk catatan rilis dan versi otomatis.', 'A CLI for automated versioning and release notes.', 'バージョン管理とリリースノートを自動化するCLI。'), L('Rilis membaca riwayat commit, menentukan versi berikutnya, lalu menulis catatan rilis yang bisa disunting.', 'Rilis reads commit history, picks the next version and drafts editable release notes.', 'コミット履歴から次のバージョンを決め、編集可能なリリースノートを生成します。')],
  ['antre', 'amelia-pujaniarsih', 'Antre', 'web', 'live', ['Next.js', 'Prisma', 'TypeScript'], ['gilang'], L('Antrean daring untuk klinik kecil.', 'Online queueing for small clinics.', '小さなクリニック向けのオンライン順番待ち。'), L('Pasien mengambil nomor dari ponsel dan melihat perkiraan waktu tunggu. Petugas mengatur antrean dari satu layar.', 'Patients take a number on their phone and see the estimated wait. Staff manage the queue from one screen.', '患者はスマホで番号を取り、待ち時間を確認。スタッフは1画面で管理します。')],
  ['pagar', 'rina-rahmawijaya', 'Pagar', 'devtool', 'progress', ['Python', 'OWASP', 'GitHub Actions'], ['reza'], L('Pemeriksa konfigurasi keamanan dasar untuk repository.', 'A basic security configuration checker for repositories.', 'リポジトリの基本セキュリティ設定チェッカー。'), L('Pagar memeriksa rahasia yang ikut ter-commit, dependency usang, dan header yang hilang.', 'Pagar checks for committed secrets, stale dependencies and missing headers.', 'コミットされた秘密情報、古い依存関係、不足ヘッダーを確認します。')],
  ['kelas', 'rizki-mustofa', 'Kelas Terbuka', 'web', 'live', ['React', 'TypeScript', 'Accessibility'], ['salsa', 'salman-alfarizi'], L('Materi belajar pemrograman yang ramah pembaca layar.', 'Programming lessons that work well with screen readers.', 'スクリーンリーダーで学びやすいプログラミング教材。'), L('Pelajaran pendek dengan contoh kode yang dapat dijalankan dan navigasi keyboard penuh.', 'Short lessons with runnable examples and full keyboard navigation.', '実行できるコード例と完全なキーボード操作に対応した短いレッスン。')],
  ['warung', 'arif', 'Warung Kas', 'mobile', 'progress', ['React Native', 'SQLite', 'TypeScript'], ['lina'], L('Buku kas harian untuk pemilik warung.', 'A daily cash book for small shop owners.', '個人商店向けの現金出納帳。'), L('Catat pemasukan dan pengeluaran dalam dua ketukan, lalu lihat rekap mingguan.', 'Log income and expenses in two taps and review a weekly summary.', '2タップで収支を記録し、週次集計を確認できます。')],
  ['cuaca', 'clara', 'Cuaca Tani', 'ai', 'idea', ['Python', 'scikit-learn', 'Pandas'], [], L('Perkiraan waktu tanam dari data cuaca lokal.', 'Planting-time estimates from local weather data.', '地域の気象データから作付け時期を推定。'), L('Masih tahap eksplorasi. Kami mencari data historis dan petani yang mau memberi masukan.', 'Still exploratory. We are looking for historical data and farmers willing to give feedback.', 'まだ検証段階です。過去データと意見をくれる農家を探しています。')],
  ['draftraka', 'arman-hardiansyah', 'Catatan Rapat', 'web', 'idea', ['TypeScript', 'SQLite'], [], L('Draf: notulen rapat yang bisa dicari.', 'Draft: searchable meeting notes.', '下書き：検索できる議事録。'), L('Proyek draf ini hanya terlihat oleh pemiliknya.', 'This draft is visible only to its owner.', 'この下書きは所有者のみ閲覧できます。')],
];

const README = (title) => L(
  `## Mulai\nSalin repository, pasang dependency, lalu jalankan server pengembangan.\n\n## Kontribusi\n- Buka isu sebelum perubahan besar.\n- Sertakan langkah uji pada setiap pull request.\n\n## Lisensi\n${title} dibagikan sebagai contoh demo.`,
  `## Getting started\nClone the repository, install dependencies and start the dev server.\n\n## Contributing\n- Open an issue before large changes.\n- Include test steps in every pull request.\n\n## License\n${title} is shared as demo content.`,
  `## はじめに\nリポジトリを複製し、依存関係を入れて開発サーバーを起動します。\n\n## 貢献\n- 大きな変更の前にIssueを作成してください。\n- プルリクエストには確認手順を記載してください。\n\n## ライセンス\n${title}はデモ用コンテンツです。`);

function project([id, ownerId, title, category, status, stack, contributors, summary, description], i) {
  return {
    id, ownerId, title, category, status, stack, contributors, summary, description, readme: README(title), cover: '',
    visibility: id === 'draftraka' ? 'draft' : 'published', hidden: false,
    repo: `https://example.com/repo/${id}`, demo: status === 'idea' ? '' : `https://example.com/demo/${id}`,
    createdAt: ago(200 - i * 13), updatedAt: ago(i * 2 + 1),
    updates: status === 'idea' ? [] : [
      { id: `${id}-u2`, at: ago(i * 2 + 1), text: L('Perbaikan tampilan di layar kecil dan pembaruan dokumentasi.', 'Small-screen layout fixes and updated docs.', '小さい画面の表示を修正し、ドキュメントを更新しました。') },
      { id: `${id}-u1`, at: ago(i * 5 + 30), text: L('Versi awal dibagikan ke komunitas untuk masukan.', 'First version shared with the community for feedback.', '初版をコミュニティに公開し、意見を募りました。') },
    ],
  };
}

const cm = (id, authorId, hours, text) => ({ id, authorId, at: ago(0, hours), text });

export function createSeed() {
  const members = PEOPLE.map(member);
  members[0].following = ['rizki-mustofa', 'rendy-muhamad-dezan', 'mizan-nurhakim', 'aqil-safaat'];
  // Client accounts can only find developers and request work.
  members.push({
    id: 'dewi', name: 'Dewi Anggraini', appRole: 'client', company: 'Toko Sumber Rejeki', spec: 'fullstack', role: '', bio: '', years: 0, availability: 'busy',
    skills: [], following: [], experience: [], portfolio: [], visibility: 'private', portfolioVisible: false, avatar: '', cover: '', suspended: false,
    joinedAt: ago(20), lastActive: ago(1), contacts: { email: 'dewi@example.com', github: '', linkedin: '', website: '' }, publish: { email: false, github: false, linkedin: false, website: false },
  });
  const projects = PROJECTS.map(project);

  const posts = [
    ['p1', 'rizki-mustofa', 3, 'tips', ['CSS', 'Accessibility'], L('Gunakan :focus-visible agar pengguna keyboard tetap punya penanda fokus tanpa mengganggu pengguna mouse.', 'Use :focus-visible so keyboard users keep a focus ring without bothering mouse users.', ':focus-visibleを使うと、マウス利用者の邪魔をせず、キーボード利用者にフォーカスを示せます。'), { lang: 'css', text: '.btn:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 2px;\n}' }],
    ['p2', 'mizan-nurhakim', 8, 'showcase', ['Go', 'Redis'], L('Jejak sekarang mengelompokkan error berdasarkan stack trace. Jumlah notifikasi di tim kami turun jauh. Masukan sangat diterima.', 'Jejak now groups errors by stack trace. Our team gets far fewer alerts. Feedback welcome.', 'Jejakがスタックトレースでエラーをまとめるようになりました。通知がかなり減りました。ご意見歓迎です。'), null],
    ['p3', 'salsa', 15, 'question', ['JavaScript'], L('Kapan sebaiknya memakai Promise.allSettled dibanding Promise.all? Contoh saya di bawah gagal total kalau satu permintaan error.', 'When should I use Promise.allSettled over Promise.all? My example below fails entirely if one request errors.', 'Promise.allはどんな時にPromise.allSettledへ置き換えるべきですか？下の例は1件失敗すると全体が失敗します。'), { lang: 'js', text: 'const [user, posts] = await Promise.all([\n  getUser(id),\n  getPosts(id),\n]);' }],
    ['p4', 'rendy-muhamad-dezan', 26, 'showcase', ['Figma', 'Design Systems'], L('Tandur UI mendapat token warna baru untuk mode terang. Semua pasangan teks dan latar sudah dicek kontrasnya.', 'Tandur UI has new light-mode color tokens. Every text and background pair has been contrast-checked.', 'Tandur UIにライトモードの新しい色トークンを追加しました。全ての組み合わせのコントラストを確認済みです。'), null],
    ['p5', 'zidan-gunawan', 40, 'tips', ['GitHub Actions', 'Docker'], L('Cache layer Docker di CI memangkas waktu build kami dari sembilan menit menjadi tiga.', 'Caching Docker layers in CI cut our build from nine minutes to three.', 'CIでDockerレイヤーをキャッシュしたら、ビルドが9分から3分になりました。'), { lang: 'yaml', text: '- uses: docker/build-push-action@v6\n  with:\n    cache-from: type=gha\n    cache-to: type=gha,mode=max' }],
    ['p6', 'muhamad-fadil-furqon-al-qudsi', 52, 'news', ['Flutter'], L('Posyandu Pintar sudah diuji kader di dua desa. Pelajaran terbesar: tombol harus jauh lebih besar dari yang saya kira.', 'Volunteers in two villages tested Posyandu Pintar. Biggest lesson: buttons must be much larger than I assumed.', '2つの村でPosyandu Pintarを試してもらいました。一番の学びは、ボタンは想像よりずっと大きく必要ということです。'), null],
    ['p7', 'aqil-safaat', 70, 'discussion', ['Python', 'NLP'], L('Siapa yang punya pengalaman memberi label data teks bahasa daerah? Saya ingin bertukar cara menjaga konsistensi.', 'Anyone experienced in labelling regional-language text? I’d like to compare ways of keeping it consistent.', '地方言語のテキストにラベル付けした経験のある方はいますか？一貫性を保つ方法を共有したいです。'), null],
    ['p8', 'rina-rahmawijaya', 95, 'tips', ['OWASP'], L('Pengingat: jangan simpan token sesi di localStorage untuk aplikasi sungguhan. Pakai cookie HttpOnly.', 'Reminder: don’t keep session tokens in localStorage in real apps. Use HttpOnly cookies.', '注意：実際のアプリではセッショントークンをlocalStorageに保存せず、HttpOnly Cookieを使いましょう。'), null],
    ['p9', 'amelia-pujaniarsih', 120, 'showcase', ['Next.js'], L('Antre dipakai satu klinik selama sebulan. Waktu tunggu di ruang depan terasa jauh lebih tertib.', 'One clinic has used Antre for a month. The waiting room is much calmer.', 'あるクリニックでAntreを1か月利用中。待合室がずっと落ち着きました。'), null],
    ['p10', 'salman-alfarizi', 150, 'question', ['Vue', 'Vite'], L('Ada rekomendasi cara membagi komponen form yang panjang tanpa membuat terlalu banyak props?', 'Any advice on splitting a long form component without ending up with too many props?', '長いフォームコンポーネントを、propsを増やしすぎずに分割する方法はありますか？'), null],
  ].map(([id, authorId, hours, category, tags, content, code], i) => ({
    id, authorId, category, tags, content, code, image: '', createdAt: ago(0, hours), hidden: false,
    likes: members.slice(i % 5 + 1, i % 5 + 2 + ((11 - i) * 3) % 13).map((m) => m.id),
    bookmarks: i === 4 ? ['arman-hardiansyah'] : [],
    comments: [],
  }));
  posts[0].comments = [cm('c1', 'salman-alfarizi', 2, L('Baru tahu, langsung saya pasang.', 'Didn’t know this. Adding it now.', '知りませんでした。早速入れます。')), cm('c2', 'intan', 1, L('Pastikan juga kontras garis fokusnya cukup.', 'Also make sure the ring has enough contrast.', 'フォーカス線のコントラストも確認しましょう。'))];
  posts[2].comments = [cm('c3', 'arman-hardiansyah', 12, L('Pakai allSettled kalau tiap hasil masih berguna walau yang lain gagal.', 'Use allSettled when each result is still useful even if others fail.', '一部が失敗しても他の結果が使える場合はallSettledが向いています。'))];
  posts[1].comments = [cm('c4', 'kenji', 6, L('Pengelompokannya sangat membantu saat on-call.', 'The grouping helps a lot during on-call.', 'オンコール中にとても助かります。'))];

  const rp = (id, authorId, hours, text, votes = []) => ({ id, authorId, at: ago(0, hours), text, votes });
  const discussions = [
    ['d1', 'salsa', 5, 'frontend', ['React', 'CSS'], L('Bagaimana menata state filter agar bisa dibagikan lewat URL?', 'How do I keep filter state shareable through the URL?', 'フィルター状態をURLで共有できるようにするには？'), L('Daftar produk saya punya empat filter. Saat halaman dimuat ulang semuanya hilang. Pendekatan apa yang rapi?', 'My product list has four filters and they all vanish on reload. What is a clean approach?', '商品一覧に4つのフィルターがあり、再読み込みで消えます。きれいな方法はありますか？'), [rp('r1', 'rizki-mustofa', 4, L('Jadikan URL sumber kebenaran: baca parameter saat render, tulis saat filter berubah.', 'Make the URL the source of truth: read params on render, write them on change.', 'URLを唯一の情報源にします。描画時にパラメータを読み、変更時に書き込みます。'), ['salsa', 'arman-hardiansyah', 'salman-alfarizi'])], 'r1'],
    ['d2', 'fajar', 20, 'backend', ['PostgreSQL'], L('Kapan indeks komposit lebih baik daripada dua indeks terpisah?', 'When is a composite index better than two separate ones?', '複合インデックスが2つの単独インデックスより良いのはいつ？'), L('Query saya selalu menyaring berdasarkan tenant lalu tanggal.', 'My query always filters by tenant and then date.', '常にテナント、次に日付で絞り込むクエリがあります。'), [rp('r2', 'mizan-nurhakim', 18, L('Untuk pola itu, buat (tenant_id, created_at). Cek hasilnya dengan EXPLAIN ANALYZE.', 'For that pattern, index (tenant_id, created_at) and verify with EXPLAIN ANALYZE.', 'そのパターンなら(tenant_id, created_at)を作り、EXPLAIN ANALYZEで確認してください。'), ['fajar', 'andre'])], 'r2'],
    ['d3', 'salman-alfarizi', 30, 'help', ['Vite'], L('Build produksi kosong di hosting subfolder', 'Production build is blank when hosted in a subfolder', 'サブフォルダに配置すると本番ビルドが真っ白になる'), L('Di lokal normal, tapi setelah diunggah hanya layar putih.', 'Fine locally, but after upload there is only a white screen.', 'ローカルでは正常ですが、アップロードすると白い画面だけです。'), [rp('r3', 'arman-hardiansyah', 28, L('Periksa opsi base di konfigurasi, harus sesuai nama subfolder.', 'Check the base option in your config. It must match the subfolder.', '設定のbaseオプションがサブフォルダ名と一致しているか確認してください。'), ['salman-alfarizi'])], null],
    ['d4', 'clara', 48, 'ai', ['Python'], L('Cara jujur mengevaluasi model dengan data yang sedikit', 'Evaluating a model honestly with little data', '少ないデータでモデルを正しく評価する方法'), L('Saya hanya punya sekitar 800 sampel berlabel.', 'I only have about 800 labelled samples.', 'ラベル付きサンプルが約800件しかありません。'), [rp('r4', 'aqil-safaat', 44, L('Gunakan cross-validation bertingkat dan laporkan rentangnya, bukan satu angka.', 'Use stratified cross-validation and report the range, not one number.', '層化交差検証を使い、1つの数値ではなく幅を報告しましょう。'), ['clara'])], null],
    ['d5', 'arif', 66, 'mobile', ['React Native', 'SQLite'], L('Strategi sinkronisasi data offline yang tidak rumit', 'A simple offline sync strategy', 'シンプルなオフライン同期の方法'), L('Bagaimana menangani dua perubahan pada baris yang sama?', 'How do you handle two edits to the same row?', '同じ行への2つの変更はどう扱いますか？'), [], null],
    ['d6', 'intan', 90, 'uiux', ['Accessibility'], L('Apakah placeholder boleh menggantikan label?', 'Can a placeholder replace a label?', 'プレースホルダーはラベルの代わりになりますか？'), L('Tim ingin form yang lebih ringkas.', 'The team wants a more compact form.', 'チームはフォームをコンパクトにしたがっています。'), [rp('r5', 'rizki-mustofa', 80, L('Tidak. Placeholder hilang saat mengetik dan sering kontrasnya rendah.', 'No. It disappears while typing and is usually low contrast.', 'いいえ。入力中に消え、コントラストも低いことが多いです。'), ['intan', 'rendy-muhamad-dezan', 'yui', 'arman-hardiansyah'])], 'r5'],
    ['d7', 'reza', 130, 'security', ['Linux'], L('Daftar periksa mengamankan VPS baru', 'Checklist for securing a new VPS', '新しいVPSを守るチェックリスト'), L('Apa saja yang kalian lakukan di sepuluh menit pertama?', 'What do you do in the first ten minutes?', '最初の10分で何をしますか？'), [rp('r6', 'kenji', 100, L('Nonaktifkan login password SSH, aktifkan firewall, dan pasang pembaruan otomatis.', 'Disable SSH password login, enable the firewall and turn on automatic updates.', 'SSHのパスワードログイン無効化、ファイアウォール有効化、自動更新の設定です。'), ['reza'])], null],
    ['d8', 'gilang', 170, 'devops', ['Docker'], L('Ukuran image Node.js masih lebih dari 1 GB', 'My Node.js image is still over 1 GB', 'Node.jsのイメージが1GBを超える'), L('Sudah pakai .dockerignore tapi tetap besar.', 'I already use .dockerignore but it is still huge.', '.dockerignoreを使っても大きいままです。'), [], null],
  ].map(([id, authorId, hours, category, tags, title, body, replies, acceptedId], i) => ({
    id, authorId, category, tags, title, body, replies, acceptedId, solved: Boolean(acceptedId), createdAt: ago(0, hours), hidden: false,
    votes: members.slice(2, 3 + (i * 5) % 11).map((m) => m.id),
  }));

  const events = [
    ['e1', 'meetup', ahead(6), 2, 'arman-hardiansyah', L('Temu Bulanan: Demo Proyek', 'Monthly Meetup: Project Demos', '月例会：プロジェクトデモ'), L('Lima menit per orang untuk menunjukkan apa yang dikerjakan bulan ini, termasuk yang belum selesai.', 'Five minutes each to show this month’s work, unfinished things included.', '今月の取り組みを1人5分で紹介します。未完成でも歓迎です。'), 'online', 30],
    ['e2', 'workshop', ahead(13, 10), 3, 'rizki-mustofa', L('Lokakarya Aksesibilitas Web', 'Web Accessibility Workshop', 'Webアクセシビリティ講座'), L('Praktik memeriksa halaman sendiri dengan keyboard dan pembaca layar.', 'Hands-on checks of your own pages with a keyboard and screen reader.', '自分のページをキーボードとスクリーンリーダーで確認します。'), 'Bandung', 20],
    ['e3', 'talk', ahead(20), 1, 'mizan-nurhakim', L('Sharing: Mendesain API yang Tahan Lama', 'Talk: Designing APIs That Last', 'トーク：長く使えるAPI設計'), L('Versi, kompatibilitas, dan pesan error yang membantu.', 'Versioning, compatibility and helpful error messages.', 'バージョン管理、互換性、役立つエラーメッセージについて。'), 'online', 30],
    ['e4', 'hackathon', ahead(41, 9), 10, 'rendy-muhamad-dezan', L('Hackathon Alat untuk Warga', 'Civic Tools Hackathon', '地域ツールハッカソン'), L('Satu hari membangun prototipe untuk masalah di sekitar kita.', 'One day building prototypes for problems around us.', '身近な課題の試作品を1日で作ります。'), 'Yogyakarta', 24],
    ['e5', 'workshop', ago(18), 2, 'zidan-gunawan', L('Pengantar CI/CD', 'Introduction to CI/CD', 'CI/CD入門'), L('Dari commit sampai deploy dengan GitHub Actions.', 'From commit to deploy with GitHub Actions.', 'GitHub Actionsでコミットからデプロイまで。'), 'online', 30],
    ['e6', 'meetup', ago(34), 2, 'arman-hardiansyah', L('Temu Perdana CFD', 'First CFD Meetup', 'CFD初回ミートアップ'), L('Perkenalan anggota dan penentuan agenda.', 'Introductions and agenda setting.', '自己紹介と活動計画の決定。'), 'Jakarta', 30],
  ].map(([id, category, start, hrs, organizerId, title, description, location, capacity], i) => ({
    id, category, start, end: new Date(new Date(start).getTime() + hrs * 36e5).toISOString(), organizerId, title, description, location, capacity,
    participants: members.slice(1 + i, 8 + i * 2).map((m) => m.id),
  }));

  const pkg = (name, price, desc) => ({ name, price, desc });
  const services = [
    ['s1', 'arman-hardiansyah', 'fullstack', L('Pembuatan aplikasi web', 'Web application development', 'Webアプリ開発'), L('Dari pemetaan kebutuhan sampai rilis, termasuk dasbor dan integrasi data.', 'From requirements to release, including dashboards and data integration.', '要件整理からリリースまで。ダッシュボードやデータ連携も対応します。'), ['React', 'Node.js', 'PostgreSQL'], ['lumbung'], [pkg('Starter', 7500000, L('Satu alur utama, 3 minggu', 'One core flow, 3 weeks', '主要フロー1つ、3週間')), pkg('Product', 22000000, L('Beberapa peran pengguna, 8 minggu', 'Multiple user roles, 8 weeks', '複数の利用者権限、8週間'))], true],
    ['s2', 'rizki-mustofa', 'frontend', L('Audit aksesibilitas', 'Accessibility audit', 'アクセシビリティ監査'), L('Pemeriksaan halaman penting dan daftar perbaikan berprioritas.', 'A review of key pages with a prioritised fix list.', '主要ページを確認し、優先度付きの改善一覧を作成します。'), ['Accessibility', 'CSS'], ['kelas'], [pkg('Audit', 3500000, L('Sampai 8 halaman', 'Up to 8 pages', '最大8ページ'))], false],
    ['s3', 'rendy-muhamad-dezan', 'design', L('Desain produk dan sistem desain', 'Product design and design systems', 'プロダクトデザインとデザインシステム'), L('Riset singkat, prototipe, dan komponen yang siap dipakai tim developer.', 'Short research, prototypes and developer-ready components.', '簡易調査、プロトタイプ、開発に使えるコンポーネントを提供します。'), ['Figma', 'Design Systems'], ['tandur'], [pkg('Prototype', 6000000, L('Prototipe yang bisa diuji', 'A testable prototype', 'テスト可能な試作'))], true],
    ['s4', 'muhamad-fadil-furqon-al-qudsi', 'mobile', L('Aplikasi mobile offline-first', 'Offline-first mobile apps', 'オフライン対応モバイルアプリ'), L('Aplikasi Android dan iOS untuk kerja lapangan.', 'Android and iOS apps for field work.', '現場作業向けのAndroid・iOSアプリです。'), ['Flutter', 'Firebase'], ['posyandu'], [], false],
    ['s5', 'zidan-gunawan', 'devops', L('Penyiapan CI/CD dan deploy', 'CI/CD and deployment setup', 'CI/CDとデプロイ構築'), L('Pipeline otomatis, lingkungan staging, dan dokumentasi.', 'Automated pipeline, staging environment and docs.', '自動パイプライン、ステージング環境、手順書を整備します。'), ['Docker', 'GitHub Actions'], ['rilis'], [pkg('Setup', 4500000, L('Satu repository', 'One repository', 'リポジトリ1件'))], false],
    ['s6', 'rina-rahmawijaya', 'security', L('Uji keamanan aplikasi web', 'Web application security testing', 'Webアプリ脆弱性診断'), L('Pengujian berizin dengan laporan yang bisa ditindaklanjuti.', 'Authorised testing with an actionable report.', '許可を得た診断と、対応しやすい報告書を提供します。'), ['OWASP', 'Burp Suite'], ['pagar'], [], false],
  ].map(([id, memberId, spec, title, desc, stack, projectIds, packages, team]) => ({ id, memberId, spec, title, desc, stack, projectIds, packages, team }));

  const collabs = [
    ['k1', 'aqil-safaat', 'open', 2, L('Aksara OCR butuh antarmuka peninjau', 'Aksara OCR needs a review interface', 'Aksara OCRの確認画面を作る人を募集'), L('Frontend Developer', 'Frontend Developer', 'フロントエンド開発者'), ['React', 'TypeScript'], L('Layar untuk membandingkan hasil pindaian dengan teks, lalu memperbaikinya. Sekitar 4 jam per minggu.', 'A screen to compare scans with recognised text and correct it. About 4 hours a week.', 'スキャン画像と認識結果を並べて修正する画面です。週4時間ほど。')],
    ['k2', 'clara', 'open', 5, L('Cuaca Tani mencari rekan backend', 'Cuaca Tani is looking for a backend partner', 'Cuaca Taniのバックエンド担当を募集'), L('Backend Developer', 'Backend Developer', 'バックエンド開発者'), ['Python', 'PostgreSQL'], L('Mengumpulkan data cuaca harian dan menyajikannya lewat API.', 'Collect daily weather data and serve it through an API.', '日次の気象データを収集し、APIで提供します。')],
    ['k3', 'arman-hardiansyah', 'open', 9, L('Desain ulang laporan Lumbung', 'Redesign Lumbung reports', 'Lumbungのレポート画面を再設計'), L('Product Designer', 'Product Designer', 'プロダクトデザイナー'), ['Figma', 'User Research'], L('Laporan harian perlu lebih mudah dibaca di ponsel.', 'Daily reports need to be easier to read on phones.', '日次レポートをスマホで読みやすくしたいです。')],
    ['k4', 'muhamad-fadil-furqon-al-qudsi', 'closed', 30, L('Penguji lapangan Posyandu Pintar', 'Field tester for Posyandu Pintar', 'Posyandu Pintarの現地テスター'), L('QA Tester', 'QA Tester', 'QAテスター'), ['Android'], L('Posisi sudah terisi.', 'This position has been filled.', 'この募集は終了しました。')],
  ].map(([id, ownerId, status, days, title, position, skills, description]) => ({ id, ownerId, status, title, position, skills, description, createdAt: ago(days), requests: [] }));
  collabs[2].requests = [{ id: 'q1', userId: 'intan', status: 'pending', at: ago(1), message: L('Saya bisa bantu riset dan kata-kata di laporan.', 'I can help with research and report wording.', '調査とレポートの文言をお手伝いできます。') }];

  const nt = (id, type, actorId, key, link, hours, read = false) => ({ id, userId: 'arman-hardiansyah', type, actorId, key, link, at: ago(0, hours), read });
  const notifications = [
    nt('n1', 'projects', 'intan', 'notif.joinRequest', '/app/collaboration/k3', 3),
    nt('n2', 'mentions', 'salsa', 'notif.mention', '/app/community/p3', 6),
    nt('n3', 'community', 'rizki-mustofa', 'notif.like', '/app/community/p5', 11),
    nt('n4', 'events', 'rizki-mustofa', 'notif.event', '/app/events/e2', 28),
    nt('n5', 'community', 'salman-alfarizi', 'notif.reply', '/app/discussions/d3', 30, true),
    nt('n6', 'projects', 'rendy-muhamad-dezan', 'notif.projectUpdate', '/projects/tandur', 75, true),
  ];

  return {
    version: 2, members, projects, posts, discussions, events, services, collabs, notifications,
    inquiries: [
      { id: 'i1', type: 'website', targetId: 'arman-hardiansyah', serviceId: 's1', fromId: 'dewi', name: 'Dewi Anggraini', kind: 'shop', budget: 'mid', deadline: '', status: 'reviewing', at: ago(2),
        subject: L('Website katalog dan kasir toko', 'Shop catalogue and point-of-sale site', '店舗のカタログ兼レジサイト'),
        brief: L('Kami butuh katalog produk online dan pencatatan penjualan harian yang bisa dibuka dari ponsel.', 'We need an online product catalogue and daily sales records that work on a phone.', 'オンラインの商品カタログと、スマホで使える日次の売上記録が必要です。'),
        messages: [{ id: 'im1', authorId: 'arman-hardiansyah', at: ago(1), text: L('Halo Bu Dewi, berapa jumlah produk yang perlu ditampilkan?', 'Hi Dewi, how many products need to be listed?', 'Dewiさん、掲載する商品は何点ほどですか？') }] },
    ],
    reports: [
      { id: 'rp1', type: 'post', targetId: 'p10', reporterId: 'gilang', reason: 'offtopic', status: 'open', at: ago(1) },
      { id: 'rp2', type: 'discussion', targetId: 'd8', reporterId: 'zidan-gunawan', reason: 'duplicate', status: 'open', at: ago(3) },
    ],
    announcements: [{ id: 'a1', authorId: 'arman-hardiansyah', at: ago(2), title: L('Demo proyek bulan ini dibuka', 'Project demo sign-ups are open', '今月のデモ発表者を募集中'), body: L('Daftar di halaman Acara. Proyek yang belum selesai juga boleh.', 'Register on the Events page. Unfinished projects are welcome.', 'イベントページから登録してください。未完成でも大丈夫です。') }],
    log: [{ id: 'l1', at: ago(2), actorId: 'arman-hardiansyah', key: 'log.announce', detail: '' }],
  };
}
