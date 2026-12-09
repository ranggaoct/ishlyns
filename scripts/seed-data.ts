import type { Block } from "../src/lib/content/doc";
import type {
  FaqItem,
  FeatureItem,
  I18nText,
  Testimonial,
} from "../src/lib/db/schema";

export const seedCategories = [
  {
    slug: "penjualan",
    nameId: "Penjualan & kasir",
    nameEn: "Sales & checkout",
    descriptionId: "Mencatat transaksi, mengelola kasir dan stok toko.",
    descriptionEn: "Recording sales, running a till and managing stock.",
  },
  {
    slug: "keuangan",
    nameId: "Keuangan usaha",
    nameEn: "Business finance",
    descriptionId: "Arus kas, HPP dan laporan keuangan sederhana.",
    descriptionEn: "Cash flow, cost of goods and simple financial reports.",
  },
  {
    slug: "alat-digital",
    nameId: "Alat digital",
    nameEn: "Digital tools",
    descriptionId: "Ulasan dan panduan memilih aplikasi untuk usaha.",
    descriptionEn: "Reviews and guides to choosing software for your business.",
  },
] as const;

type SeedArticle = {
  category: (typeof seedCategories)[number]["slug"];
  slugId: string;
  slugEn: string;
  titleId: string;
  titleEn: string;
  dekId: string;
  dekEn: string;
  tags: string[];
  daysAgo: number;
  related: ("template" | "app" | "ebook")[];
  id: Block[];
  en: Block[];
};

export const seedArticles: SeedArticle[] = [
  {
    category: "penjualan",
    slugId: "cara-mencatat-penjualan-harian",
    slugEn: "how-to-record-daily-sales",
    titleId: "Cara mencatat penjualan harian untuk usaha kecil",
    titleEn: "How to record daily sales for a small business",
    dekId:
      "Catatan penjualan yang rapi adalah dasar dari semua keputusan usaha. Ini cara memulainya dalam 15 menit sehari.",
    dekEn:
      "Tidy sales records are the basis of every business decision. Here is how to start in 15 minutes a day.",
    tags: ["pencatatan", "kasir", "umkm"],
    daysAgo: 2,
    related: ["template", "app"],
    id: [
      [
        "p",
        "Banyak pemilik usaha kecil tahu tokonya ramai, tetapi tidak tahu berapa sebenarnya yang mereka jual setiap hari. Tanpa catatan, sulit menjawab pertanyaan sederhana: produk mana yang paling laku, hari apa paling sepi, dan apakah bulan ini lebih baik dari bulan lalu.",
      ],
      [
        "p",
        "Kabar baiknya, mencatat penjualan tidak harus rumit. Yang penting adalah konsisten dan memakai format yang sama setiap hari.",
      ],
      ["h2", "Apa saja yang perlu dicatat"],
      [
        "p",
        "Untuk setiap transaksi, cukup catat lima hal berikut. Lebih dari itu biasanya justru membuat pencatatan berhenti di minggu kedua.",
      ],
      [
        "ul",
        [
          "Tanggal dan jam transaksi",
          "Nama produk dan jumlah yang terjual",
          "Harga per unit dan total",
          "Metode pembayaran: tunai, transfer atau QRIS",
          "Catatan singkat bila ada diskon atau retur",
        ],
      ],
      ["h2", "Pilih satu tempat mencatat"],
      [
        "p",
        "Buku tulis, spreadsheet atau aplikasi kasir semuanya bisa dipakai. Masalah muncul ketika catatan tersebar di beberapa tempat sekaligus, misalnya sebagian di buku dan sebagian di chat WhatsApp. Pilih satu tempat dan gunakan terus.",
      ],
      ["h3", "Kapan beralih ke spreadsheet"],
      [
        "p",
        "Jika transaksi harian sudah lebih dari 20, spreadsheet akan menghemat banyak waktu karena total dan rekap bisa dihitung otomatis. Kamu juga bisa membuat grafik penjualan mingguan tanpa menghitung ulang.",
      ],
      ["h2", "Tutup buku setiap hari"],
      [
        "p",
        "Luangkan 10 sampai 15 menit di akhir hari untuk mencocokkan catatan dengan uang di laci dan saldo rekening. Selisih kecil yang dicek setiap hari jauh lebih mudah dilacak daripada selisih besar di akhir bulan.",
      ],
      [
        "ol",
        [
          "Hitung uang tunai di laci",
          "Cek mutasi transfer dan QRIS",
          "Bandingkan dengan total catatan",
          "Tulis penyebab jika ada selisih",
        ],
      ],
      ["h2", "Gunakan datanya"],
      [
        "p",
        "Catatan baru bernilai jika dibaca. Setiap akhir minggu, lihat tiga produk terlaris dan tiga yang paling lambat. Dari situ kamu bisa memutuskan apa yang perlu distok lebih banyak dan apa yang perlu dipromosikan.",
      ],
    ],
    en: [
      [
        "p",
        "Many small business owners know their shop is busy, but not how much they actually sell each day. Without records it is hard to answer simple questions: which products sell best, which day is the quietest, and whether this month is better than last.",
      ],
      [
        "p",
        "The good news is that recording sales does not have to be complicated. What matters is being consistent and using the same format every day.",
      ],
      ["h2", "What to record"],
      [
        "p",
        "For each transaction, these five things are enough. Recording more than this usually makes people give up by the second week.",
      ],
      [
        "ul",
        [
          "Date and time of the sale",
          "Product name and quantity sold",
          "Unit price and total",
          "Payment method: cash, bank transfer or QRIS",
          "A short note for discounts or returns",
        ],
      ],
      ["h2", "Pick one place to record"],
      [
        "p",
        "A notebook, a spreadsheet or a point-of-sale app all work. Problems start when records are scattered, for example some in a notebook and some in WhatsApp chats. Choose one place and stick to it.",
      ],
      ["h3", "When to move to a spreadsheet"],
      [
        "p",
        "Once you have more than 20 transactions a day, a spreadsheet saves a lot of time because totals and summaries are calculated automatically. You can also chart weekly sales without adding things up again.",
      ],
      ["h2", "Close the books every day"],
      [
        "p",
        "Spend 10 to 15 minutes at the end of the day matching your records against the cash drawer and your bank balance. A small difference checked daily is far easier to trace than a large one at the end of the month.",
      ],
      [
        "ol",
        [
          "Count the cash in the drawer",
          "Check incoming transfers and QRIS payments",
          "Compare with your recorded total",
          "Write down the cause of any difference",
        ],
      ],
      ["h2", "Use the data"],
      [
        "p",
        "Records only have value when you read them. At the end of each week, look at your three best sellers and your three slowest products. That tells you what to stock more of and what needs promoting.",
      ],
    ],
  },
  {
    category: "keuangan",
    slugId: "cara-menghitung-hpp",
    slugEn: "how-to-calculate-cost-of-goods-sold",
    titleId: "Cara menghitung HPP agar harga jual tidak merugi",
    titleEn: "How to calculate cost of goods sold so your prices make a profit",
    dekId:
      "Harga pokok penjualan menentukan apakah setiap produk benar-benar menghasilkan untung. Ini rumus dan contohnya.",
    dekEn:
      "Cost of goods sold tells you whether each product really makes money. Here is the formula with a worked example.",
    tags: ["hpp", "harga", "keuangan"],
    daysAgo: 6,
    related: ["template"],
    id: [
      [
        "p",
        "Harga pokok penjualan atau HPP adalah total biaya yang dikeluarkan untuk menghasilkan satu produk yang terjual. Banyak usaha merasa ramai pembeli tetapi uangnya tidak bertambah, dan sering kali penyebabnya adalah HPP yang tidak pernah dihitung.",
      ],
      ["h2", "Rumus HPP sederhana"],
      [
        "p",
        "Untuk usaha dagang, rumus yang paling umum adalah persediaan awal ditambah pembelian, lalu dikurangi persediaan akhir. Hasilnya adalah biaya barang yang benar-benar terjual dalam periode itu.",
      ],
      [
        "p",
        "Untuk usaha produksi seperti makanan, hitung per unit: bahan baku, kemasan, tenaga kerja langsung dan bagian kecil dari biaya overhead seperti gas dan listrik.",
      ],
      ["h2", "Contoh perhitungan per porsi"],
      [
        "ul",
        [
          "Bahan baku: Rp6.500",
          "Kemasan: Rp1.500",
          "Tenaga kerja per porsi: Rp2.000",
          "Gas, listrik dan air per porsi: Rp800",
        ],
      ],
      [
        "p",
        "Total HPP per porsi adalah Rp10.800. Jika dijual Rp15.000, margin kotor per porsi sekitar Rp4.200 atau 28 persen.",
      ],
      ["h2", "Kesalahan yang sering terjadi"],
      [
        "ol",
        [
          "Tidak menghitung kemasan dan ongkos kirim bahan",
          "Lupa memasukkan gaji sendiri sebagai tenaga kerja",
          "Memakai harga bahan lama padahal harga pasar sudah naik",
          "Tidak memperhitungkan bahan yang terbuang",
        ],
      ],
      ["h2", "Seberapa sering dihitung ulang"],
      [
        "p",
        "Hitung ulang HPP setiap kali harga bahan utama berubah lebih dari lima persen, atau minimal sekali dalam tiga bulan. Simpan perhitungan di spreadsheet agar mudah diperbarui.",
      ],
    ],
    en: [
      [
        "p",
        "Cost of goods sold, or COGS, is the total cost of producing one product that you sell. Many businesses feel busy yet their bank balance never grows, and often the reason is that COGS was never calculated.",
      ],
      ["h2", "A simple COGS formula"],
      [
        "p",
        "For a trading business, the usual formula is opening stock plus purchases, minus closing stock. The result is the cost of the goods you actually sold in that period.",
      ],
      [
        "p",
        "For a production business such as food, calculate per unit: raw materials, packaging, direct labour and a small share of overheads like gas and electricity.",
      ],
      ["h2", "A worked example per portion"],
      [
        "ul",
        [
          "Raw materials: Rp6,500",
          "Packaging: Rp1,500",
          "Labour per portion: Rp2,000",
          "Gas, electricity and water per portion: Rp800",
        ],
      ],
      [
        "p",
        "Total COGS per portion is Rp10,800. Sold at Rp15,000, the gross margin is about Rp4,200 per portion, or 28 percent.",
      ],
      ["h2", "Common mistakes"],
      [
        "ol",
        [
          "Leaving out packaging and delivery costs for ingredients",
          "Forgetting to count your own time as labour",
          "Using old ingredient prices after market prices have risen",
          "Ignoring waste",
        ],
      ],
      ["h2", "How often to recalculate"],
      [
        "p",
        "Recalculate COGS whenever the price of a main ingredient changes by more than five percent, or at least every three months. Keep the calculation in a spreadsheet so it is easy to update.",
      ],
    ],
  },
  {
    category: "penjualan",
    slugId: "mengelola-stok-dengan-spreadsheet",
    slugEn: "managing-stock-with-a-spreadsheet",
    titleId: "Mengelola stok barang dengan spreadsheet",
    titleEn: "Managing stock with a spreadsheet",
    dekId:
      "Stok yang tercatat rapi mencegah barang habis saat ramai dan uang tertahan di barang yang tidak laku.",
    dekEn:
      "Well-kept stock records stop you running out on busy days and tying up cash in products that do not sell.",
    tags: ["stok", "spreadsheet", "umkm"],
    daysAgo: 11,
    related: ["template"],
    id: [
      [
        "p",
        "Stok adalah uang dalam bentuk barang. Terlalu sedikit, kamu kehilangan penjualan. Terlalu banyak, uang tertahan dan barang bisa rusak atau kedaluwarsa.",
      ],
      ["h2", "Kolom dasar lembar stok"],
      [
        "ul",
        [
          "Kode dan nama barang",
          "Stok awal",
          "Barang masuk",
          "Barang keluar",
          "Stok akhir",
          "Batas minimum stok",
        ],
      ],
      [
        "p",
        "Stok akhir dihitung otomatis dari stok awal ditambah barang masuk dikurangi barang keluar. Dengan rumus ini kamu tidak perlu menghitung ulang secara manual.",
      ],
      ["h2", "Tentukan batas minimum"],
      [
        "p",
        "Batas minimum adalah jumlah stok yang memicu pemesanan ulang. Cara mudahnya: rata-rata penjualan harian dikali lama waktu pengiriman dari pemasok, ditambah sedikit cadangan.",
      ],
      ["h2", "Lakukan stock opname rutin"],
      [
        "p",
        "Hitung fisik barang setidaknya sebulan sekali dan bandingkan dengan catatan. Selisih bisa berasal dari salah catat, barang rusak atau kehilangan. Catat penyebabnya agar tidak terulang.",
      ],
      ["h2", "Tanda kamu perlu sistem yang lebih baik"],
      [
        "p",
        "Jika jumlah barang sudah ratusan, atau stok dipakai bersama oleh beberapa kasir, pertimbangkan aplikasi kasir yang mengurangi stok otomatis setiap ada penjualan.",
      ],
    ],
    en: [
      [
        "p",
        "Stock is money in the form of goods. Too little and you lose sales. Too much and your cash is tied up while products spoil or expire.",
      ],
      ["h2", "Basic columns for a stock sheet"],
      [
        "ul",
        [
          "Item code and name",
          "Opening stock",
          "Stock in",
          "Stock out",
          "Closing stock",
          "Minimum stock level",
        ],
      ],
      [
        "p",
        "Closing stock is calculated automatically as opening stock plus stock in minus stock out. With this formula you never have to recount by hand.",
      ],
      ["h2", "Set a minimum level"],
      [
        "p",
        "The minimum level is the quantity that triggers a reorder. A simple rule: average daily sales multiplied by your supplier's delivery time, plus a small buffer.",
      ],
      ["h2", "Count stock regularly"],
      [
        "p",
        "Do a physical count at least once a month and compare it with your records. Differences come from recording errors, damage or loss. Note the cause so it does not happen again.",
      ],
      ["h2", "Signs you need a better system"],
      [
        "p",
        "If you carry hundreds of items, or several cashiers share the same stock, consider a point-of-sale app that reduces stock automatically with every sale.",
      ],
    ],
  },
  {
    category: "keuangan",
    slugId: "memisahkan-uang-pribadi-dan-usaha",
    slugEn: "separating-personal-and-business-money",
    titleId: "Memisahkan uang pribadi dan uang usaha",
    titleEn: "Separating personal and business money",
    dekId:
      "Mencampur keuangan pribadi dan usaha membuat untung sulit diukur. Ini langkah praktis untuk memisahkannya.",
    dekEn:
      "Mixing personal and business money makes profit impossible to measure. Here are practical steps to separate them.",
    tags: ["arus kas", "keuangan", "umkm"],
    daysAgo: 17,
    related: ["ebook"],
    id: [
      [
        "p",
        "Salah satu kebiasaan paling umum di usaha kecil adalah memakai satu dompet atau satu rekening untuk semuanya. Akibatnya, pemilik tidak tahu apakah usahanya benar-benar untung atau hanya terlihat ramai.",
      ],
      ["h2", "Buka rekening khusus usaha"],
      [
        "p",
        "Langkah pertama yang paling berdampak adalah memiliki rekening terpisah untuk usaha. Semua pemasukan dari pelanggan masuk ke sini, dan semua belanja usaha dibayar dari sini.",
      ],
      ["h2", "Bayar dirimu dengan gaji tetap"],
      [
        "p",
        "Tentukan gaji bulanan untuk dirimu sendiri dan transfer dari rekening usaha ke rekening pribadi di tanggal yang sama setiap bulan. Hindari mengambil uang usaha di luar jadwal itu.",
      ],
      ["h2", "Catat setiap pengambilan"],
      [
        "p",
        "Jika terpaksa mengambil uang usaha untuk keperluan pribadi, catat sebagai prive atau pengambilan pemilik. Dengan begitu laporan laba tetap akurat.",
      ],
      ["h2", "Tinjau setiap bulan"],
      [
        "p",
        "Di akhir bulan, bandingkan pemasukan dan pengeluaran usaha. Angka inilah yang menunjukkan kesehatan usaha yang sebenarnya, bukan saldo dompet.",
      ],
    ],
    en: [
      [
        "p",
        "One of the most common habits in small businesses is using one wallet or one bank account for everything. As a result the owner cannot tell whether the business is truly profitable or only looks busy.",
      ],
      ["h2", "Open a business-only account"],
      [
        "p",
        "The single most effective step is a separate bank account for the business. All customer payments go in here, and all business expenses are paid from here.",
      ],
      ["h2", "Pay yourself a fixed salary"],
      [
        "p",
        "Decide on a monthly salary for yourself and transfer it from the business account to your personal account on the same date each month. Avoid taking business money outside that schedule.",
      ],
      ["h2", "Record every withdrawal"],
      [
        "p",
        "If you have to take business money for personal needs, record it as an owner's drawing. That keeps your profit report accurate.",
      ],
      ["h2", "Review every month"],
      [
        "p",
        "At the end of the month, compare business income with business expenses. That figure shows the real health of the business, not your wallet balance.",
      ],
    ],
  },
  {
    category: "alat-digital",
    slugId: "memilih-aplikasi-kasir",
    slugEn: "choosing-a-point-of-sale-app",
    titleId: "Memilih aplikasi kasir untuk toko kecil",
    titleEn: "Choosing a point-of-sale app for a small shop",
    dekId:
      "Aplikasi kasir yang tepat menghemat waktu setiap hari. Ini hal yang perlu dicek sebelum berlangganan.",
    dekEn:
      "The right point-of-sale app saves time every day. Here is what to check before you subscribe.",
    tags: ["aplikasi kasir", "ulasan", "pos"],
    daysAgo: 24,
    related: ["app"],
    id: [
      [
        "p",
        "Aplikasi kasir bukan hanya untuk mencetak struk. Aplikasi yang baik mencatat penjualan, mengurangi stok dan membuat laporan otomatis, sehingga kamu punya lebih banyak waktu untuk melayani pelanggan.",
      ],
      ["h2", "Fitur yang benar-benar dibutuhkan"],
      [
        "ul",
        [
          "Pencatatan transaksi yang cepat, termasuk QRIS",
          "Stok berkurang otomatis setiap penjualan",
          "Laporan harian dan bulanan yang bisa diekspor",
          "Bisa dipakai saat internet putus",
          "Akses untuk lebih dari satu kasir",
        ],
      ],
      ["h2", "Perhatikan biaya total"],
      [
        "p",
        "Bandingkan biaya langganan bulanan dengan biaya perangkat tambahan seperti printer struk dan laci uang. Hitung juga biaya jika ingin menambah cabang di kemudian hari.",
      ],
      ["h2", "Coba dulu sebelum membeli"],
      [
        "p",
        "Gunakan masa uji coba untuk mencatat transaksi sungguhan selama minimal satu minggu. Perhatikan apakah kasir merasa terbantu atau justru lebih lambat.",
      ],
      ["h2", "Pastikan datamu bisa dibawa"],
      [
        "p",
        "Pilih aplikasi yang mengizinkan ekspor data ke spreadsheet. Jika suatu hari kamu pindah aplikasi, riwayat penjualan tidak hilang.",
      ],
    ],
    en: [
      [
        "p",
        "A point-of-sale app is not just for printing receipts. A good one records sales, reduces stock and builds reports automatically, so you have more time to serve customers.",
      ],
      ["h2", "Features you actually need"],
      [
        "ul",
        [
          "Fast checkout, including QRIS payments",
          "Stock that updates automatically with every sale",
          "Daily and monthly reports you can export",
          "Works when the internet drops",
          "Access for more than one cashier",
        ],
      ],
      ["h2", "Look at the total cost"],
      [
        "p",
        "Compare the monthly subscription with the cost of extra hardware such as a receipt printer and cash drawer. Also check the cost of adding another branch later.",
      ],
      ["h2", "Try before you buy"],
      [
        "p",
        "Use the free trial to record real transactions for at least a week. Watch whether your cashiers feel helped or slowed down.",
      ],
      ["h2", "Make sure your data can leave"],
      [
        "p",
        "Choose an app that lets you export data to a spreadsheet. If you ever switch apps, your sales history is not lost.",
      ],
    ],
  },
];

const t = (id: string, en: string): I18nText => ({ id, en });

type SeedProduct = {
  key: "template" | "app" | "ebook";
  slug: string;
  type: "template" | "app" | "ebook";
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  price: number;
  currency: "IDR" | "USD";
  platform: "lynk" | "gumroad" | "whop";
  checkoutUrl: string;
  status: "published" | "draft";
  daysAgo: number;
  includedItems: I18nText[];
  features: FeatureItem[];
  faq: FaqItem[];
  testimonials: Testimonial[];
};

// Checkout URLs are placeholders on example.com; replace them in the admin.
export const seedProducts: SeedProduct[] = [
  {
    key: "template",
    slug: "template-kasir-stok-laporan",
    type: "template",
    nameId: "Template Kasir, Stok & Laporan",
    nameEn: "Cashier, Stock & Report Template",
    descId:
      "Spreadsheet siap pakai untuk mencatat penjualan, stok dan laporan bulanan.",
    descEn: "A ready-to-use spreadsheet for sales, stock and monthly reports.",
    price: 79000,
    currency: "IDR",
    platform: "lynk",
    checkoutUrl: "https://example.com/checkout/template-kasir",
    status: "published",
    daysAgo: 20,
    includedItems: [
      t("File Google Sheets dan Excel", "Google Sheets and Excel files"),
      t("Lembar kasir harian", "Daily cashier sheet"),
      t("Lembar stok dengan batas minimum", "Stock sheet with reorder levels"),
      t("Dasbor laporan bulanan", "Monthly report dashboard"),
      t("Panduan penggunaan PDF", "PDF user guide"),
    ],
    features: [
      {
        title: t("Untuk toko dan warung", "For shops and stalls"),
        body: t(
          "Cocok untuk usaha dengan 20 sampai 300 transaksi per hari.",
          "Suits businesses with 20 to 300 sales a day.",
        ),
      },
      {
        title: t("Tanpa langganan", "No subscription"),
        body: t(
          "Bayar sekali, pakai selamanya di akunmu sendiri.",
          "Pay once and use it forever in your own account.",
        ),
      },
    ],
    faq: [
      {
        q: t("Apakah bisa dipakai di HP?", "Does it work on a phone?"),
        a: t(
          "Bisa, lewat aplikasi Google Sheets di Android dan iOS.",
          "Yes, through the Google Sheets app on Android and iOS.",
        ),
      },
      {
        q: t("Bagaimana cara menerima file?", "How do I get the files?"),
        a: t(
          "Tautan unduhan dikirim otomatis setelah pembayaran.",
          "A download link is sent automatically after payment.",
        ),
      },
    ],
    testimonials: [],
  },
  {
    key: "app",
    slug: "kasirku-desk",
    type: "app",
    nameId: "KasirKu Desk",
    nameEn: "KasirKu Desk",
    descId: "Aplikasi kasir desktop yang tetap jalan tanpa internet.",
    descEn: "A desktop point-of-sale app that keeps working offline.",
    price: 249000,
    currency: "IDR",
    platform: "lynk",
    checkoutUrl: "https://example.com/checkout/kasirku-desk",
    status: "published",
    daysAgo: 1,
    includedItems: [
      t("Lisensi untuk 1 perangkat", "Licence for 1 device"),
      t("Pembaruan gratis selama 1 tahun", "Free updates for 1 year"),
      t("Ekspor laporan ke Excel", "Report export to Excel"),
      t("Dukungan lewat email", "Email support"),
    ],
    features: [
      {
        title: t("Tetap jalan saat offline", "Works offline"),
        body: t(
          "Transaksi tersimpan di perangkat dan bisa dicadangkan kapan saja.",
          "Sales are stored on the device and can be backed up any time.",
        ),
      },
      {
        title: t("Stok otomatis", "Automatic stock"),
        body: t(
          "Stok berkurang setiap transaksi dan ada peringatan saat menipis.",
          "Stock drops with every sale, with alerts when it runs low.",
        ),
      },
    ],
    faq: [
      {
        q: t("Perangkat apa yang didukung?", "Which devices are supported?"),
        a: t(
          "Windows 10 ke atas dan macOS 13 ke atas.",
          "Windows 10 or later and macOS 13 or later.",
        ),
      },
    ],
    testimonials: [],
  },
  {
    key: "ebook",
    slug: "ebook-keuangan-usaha",
    type: "ebook",
    nameId: "Ebook keuangan usaha (judul sementara)",
    nameEn: "Business finance ebook (working title)",
    descId: "Judul dan isi akan diperbarui pemilik sebelum diterbitkan.",
    descEn: "The owner will update the title and content before publishing.",
    price: 59000,
    currency: "IDR",
    platform: "gumroad",
    checkoutUrl: "https://example.com/checkout/ebook-keuangan",
    status: "draft",
    daysAgo: 0,
    includedItems: [t("File PDF", "PDF file")],
    features: [],
    faq: [],
    testimonials: [],
  },
];

const draftBody = (id: string, en: string): [Block[], Block[]] => [
  [
    ["p", id],
    [
      "p",
      "Halaman ini adalah draf. Ganti teks ini di Admin → Pages sebelum menerbitkan.",
    ],
  ],
  [
    ["p", en],
    [
      "p",
      "This page is a draft. Replace this text in Admin → Pages before publishing.",
    ],
  ],
];

export const seedPages: {
  key: string;
  titleId: string;
  titleEn: string;
  body: [Block[], Block[]];
}[] = [
  {
    key: "about",
    titleId: "Tentang kami",
    titleEn: "About us",
    body: draftBody(
      "Ceritakan siapa kamu, untuk siapa situs ini dibuat, dan mengapa pembaca bisa mempercayai panduanmu.",
      "Tell readers who you are, who this site is for, and why they can trust your guides.",
    ),
  },
  {
    key: "contact",
    titleId: "Kontak",
    titleEn: "Contact",
    body: draftBody(
      "Cantumkan email bisnis dan perkiraan waktu balasan.",
      "List your business email and how quickly you usually reply.",
    ),
  },
  {
    key: "privacy",
    titleId: "Kebijakan privasi",
    titleEn: "Privacy policy",
    body: draftBody(
      "Jelaskan data apa yang dikumpulkan, termasuk cookie dari Google AdSense dan Google Analytics, serta cara pengunjung menolak iklan yang dipersonalisasi.",
      "Explain what data is collected, including cookies from Google AdSense and Google Analytics, and how visitors can opt out of personalised ads.",
    ),
  },
  {
    key: "terms",
    titleId: "Syarat penggunaan",
    titleEn: "Terms of use",
    body: draftBody(
      "Tuliskan aturan penggunaan situs dan produk digital, termasuk kebijakan pengembalian dana.",
      "Set out the rules for using the site and digital products, including the refund policy.",
    ),
  },
  {
    key: "disclaimer",
    titleId: "Penafian",
    titleEn: "Disclaimer",
    body: draftBody(
      "Nyatakan bahwa isi panduan bersifat informasi umum, bukan nasihat keuangan atau hukum.",
      "State that guides are general information, not financial or legal advice.",
    ),
  },
  {
    key: "affiliate-disclosure",
    titleId: "Pengungkapan afiliasi",
    titleEn: "Affiliate disclosure",
    body: draftBody(
      "Jelaskan bahwa beberapa tautan adalah tautan afiliasi dan kamu dapat menerima komisi.",
      "Explain that some links are affiliate links and that you may earn a commission.",
    ),
  },
];

/** Default ad slots (PRD section 7). Height in px drives the reserved space. */
export const seedAdSlots = [
  {
    pageType: "home",
    positionKey: "in_feed_after_guides",
    label: "In-feed after guides",
    reservedSize: "120px",
  },
  {
    pageType: "home",
    positionKey: "above_footer",
    label: "Above footer",
    reservedSize: "100px",
  },
  {
    pageType: "article",
    positionKey: "after_paragraph_2",
    label: "After paragraph 2",
    reservedSize: "336x280",
  },
  {
    pageType: "article",
    positionKey: "mid_article",
    label: "Mid-article (over 1,200 words)",
    reservedSize: "336x280",
  },
  {
    pageType: "article",
    positionKey: "end_of_article",
    label: "End of article",
    reservedSize: "250px",
  },
  {
    pageType: "article",
    positionKey: "sidebar",
    label: "Sidebar (desktop)",
    reservedSize: "300x600",
  },
  {
    pageType: "product",
    positionKey: "below_faq",
    label: "Below FAQ",
    reservedSize: "120px",
  },
  {
    pageType: "category",
    positionKey: "in_feed_after_6",
    label: "In-feed after item 6",
    reservedSize: "120px",
  },
] as const;
