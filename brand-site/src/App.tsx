import { useEffect, useRef, useState, type ReactNode } from "react";

import HandoffHome from "./HandoffHome";
import { WalletDates } from "./FamilyDates";
import { familyApps } from "./family-apps";

type IconName =
  | "arrow"
  | "arrow-down"
  | "wallet"
  | "heart"
  | "flower"
  | "shield"
  | "people"
  | "leaf"
  | "plus"
  | "close"
  | "menu"
  | "check"
  | "search"
  | "chevron";

function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="M4.8 18.9C8.6 15 14.8 9.4 19 5.3M8 5.3q5.6-.3 11 0 .2 5.2-.2 10.6" />,
    "arrow-down": <path d="M11.8 3.8q.4 7.5.2 15.4M5.8 13.4q3.2 3.5 6.2 6.3 3.1-2.8 6.1-6.5" />,
    wallet: (
      <>
        <path d="M4.1 8q-.2-2 2.2-2.6l10.9-2.1q1.9-.4 2 1.5l.2 2.7M4 8q2.9.3 14.2-.4 2.2-.1 2.4 1.9l.3 8.4q.1 2.1-2.1 2.2l-12.2.4q-2.7 0-2.8-2.5L3.6 9q0-.7.5-1Z" />
        <path d="M20.7 11.2l-4.4.2q-1.4.1-1.3 2l.1 1.2q.1 1.2 1.5 1.3l4.2-.1" fill="#ffd0ae" />
        <circle cx="17.7" cy="13.6" r=".6" fill="currentColor" stroke="none" />
      </>
    ),
    heart: <path d="M12.1 20.4C9.2 18.4 3 13.6 3 8.7c0-5 5.5-6.4 8.8-1.5 2.6-5.6 9.2-4.5 9.3.8.1 4-4.2 9-9 12.4Z" />,
    flower: (
      <>
        <path d="M9.3 7.8c-.6-6.4 7.7-6.3 7-.2 5.4-2.5 8.1 5.4 1.5 7 3.3 5.7-4.4 9-7.1 3-4 5-10-1.2-4.6-5.1C.7 9.1 4.8 4.1 9.3 7.8Z" />
        <circle cx="12.3" cy="12.2" r="2.2" fill="#f5a36e" />
      </>
    ),
    shield: (
      <>
        <path d="M12.3 2.9c2.7 2 5.2 3 8 3.8.3 7-1.2 10.6-8.1 14.4-5.4-2.7-8.4-6.6-8.5-13.8 3.3-.8 6.1-2.3 8.6-4.4Z" />
        <path d="m8 12.1 2.9 2.8q2.7-2.6 5.2-5.8" stroke="#c65b32" />
      </>
    ),
    people: (
      <>
        <path d="M3.2 20q-.5-3.6-.2-8.1c.3-5.5 2.7-8.2 6.1-7.9 3.6.3 5 3.6 4.9 7.6M11.9 20c-.2-2.7-.3-4.1.1-6.7.6-3.3 2.2-5.1 4.7-5 3.2.3 4.4 3.3 4.2 7.4L21 19.5" />
        <path d="M6.9 10h.08m3.1-.2h.08m4.7 4.1h.08m2.6 0h.08" strokeWidth="1.7" />
      </>
    ),
    leaf: (
      <>
        <path d="M20.4 3.3C11.7 2.6 3.6 6 3.6 12.4c0 3.6 2.9 6 6.4 5.7 6.7-.4 10.3-8.4 10.4-14.8Z" />
        <path d="M3.5 21.2c1.8-3.9 6-9.4 11.2-12.6" />
      </>
    ),
    plus: <path d="M11.8 4.9q.5 6.7.2 14.1M5 12.2q6.4-.5 14 .1" />,
    close: <path d="M5.8 6q5.7 5.5 12.2 12M5.9 18.2Q12 11 18.1 5.9" />,
    menu: <path d="M4 6.5q7.2-.5 16 .1M4 12q8.3.4 15.1-.3M4.2 17.7q7.6-.4 15.7.1" />,
    check: <path d="M4.6 12.5q2.5 2.9 4.7 4.5 5.3-5.7 10.1-10.5" />,
    search: (
      <>
        <path d="M16.8 10.1c.3 3.8-2.1 6.9-5.9 7.2-3.8.2-6.8-2.3-7-6.1-.4-3.5 1.8-6.7 5.8-7.1 3.9-.4 6.9 2.1 7.1 6Z" />
        <path d="M15.5 16q2.3 2.4 5.4 4.9" />
      </>
    ),
    chevron: <path d="M8.6 4.9q3.7 3.5 7.1 7.2-3 3.3-6.9 7" />,
  };
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20 8C10-6-6 10 8 20C-6 30 10 46 20 32C30 46 46 30 32 20C46 10 30-6 20 8Z"
        fill="currentColor"
      />
      <path d="M16 20h8m-4-4v8" stroke="var(--paper)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function CardBrand() {
  return (
    <a className="brand" href="/id-cards" aria-label="护护证件卡包产品首页">
      <BrandMark />
      <span className="brand-word">
        hoooho<span className="brand-period">.</span>
      </span>
      <span className="brand-chinese">证件卡包</span>
    </a>
  );
}

const walletAssets = "/family-site/card-assets";

function WalletArt() {
  return (
    <div className="wallet-screen-art">
      <div className="wallet-screen-frame">
        <img src={`${walletAssets}/feature-family.webp`} width="320" height="695"
          alt="卡包的家庭成员视图：按人切换，在出行分类下查看护照和通行证。" />
      </div>
    </div>
  );
}

function CardHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navLinks = [["产品介绍", "/id-cards"], ["技术支持", "/id-cards/support"], ["隐私政策", "/id-cards/privacy"]];
  const header = useRef<HTMLElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    if (window.matchMedia("(max-width: 580px)").matches && document.activeElement === toggle.current) {
      navigation.current?.querySelector("a")?.focus();
    }
    const clickAway = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); toggle.current?.focus(); }
    };
    document.addEventListener("pointerdown", clickAway);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", clickAway);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);
  useEffect(() => {
    const close = () => setMenuOpen(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, []);
  return (
    <header className="site-header" ref={header}>
      <div className="header-inner container">
        <CardBrand />
        <nav ref={navigation} className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="卡包导航">
          {navLinks.map(([name, href], index) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}
              className={index === 0 ? "nav-featured" : undefined}
              aria-current={index === 0 ? "page" : undefined}>
              {name}{index === 0 && <span className="nav-dot" />}
            </a>
          ))}
        </nav>
        <a className="header-cta" href="/">
          护护品牌首页
          <Icon name="arrow" size={15} />
        </a>
        <button
          ref={toggle}
          className="mobile-menu icon-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "关闭导航" : "打开导航"}
          aria-expanded={menuOpen}
        >
          <Icon name={menuOpen ? "close" : "menu"} size={24} />
        </button>
      </div>
      {menuOpen && <nav className="header-shortcuts" aria-label="更多入口" onClick={() => setMenuOpen(false)}>
        <a href="#product-faq">卡包常见问题</a>
        <a href="/">护护品牌首页</a>
      </nav>}
    </header>
  );
}

function CardFAQ() {
  const [open, setOpen] = useState<number | null>(0);
  const items = [
    {
      question: "可以整理哪些类型的证件？",
      answer:
        "可以按家人整理身份证、银行卡和护照等常用资料。展开「试用证件查找」，可以切换家人、筛选证件和搜索尾号。",
    },
    {
      question: "这里的证件资料是真实的吗？",
      answer:
        "页面展示卡包的 iPhone 运行界面。查找示例中的姓名和号码为虚构资料，你输入的搜索内容仅用于本页筛选。",
    },
    {
      question: "在哪里下载证件卡包？",
      answer:
        "当前网站提供产品介绍与交互演示，下载入口仍在准备中。正式开放后，我们会在本页更新经过确认的官方渠道。",
    },
  ];
  return (
    <section
      className="faq-section container"
      id="product-faq"
      aria-labelledby="faq-title"
    >
      <div className="faq-heading">
        <div className="eyebrow">A FEW LITTLE ANSWERS</div>
        <h2 id="faq-title">你也许想知道。</h2>
        <p>关于证件卡包，再多聊一点。</p>
        <span className="faq-decoration">
          <Icon name="heart" size={56} />
        </span>
      </div>
      <div className="faq-list">
        {items.map((item, index) => (
          <div className={`faq-item ${open === index ? "is-open" : ""}`} key={item.question}>
            <h3>
              <button
                onClick={() => setOpen(open === index ? null : index)}
                aria-expanded={open === index}
                aria-controls={`faq-answer-${index}`}
              >
                <span>{item.question}</span>
                <Icon name="plus" size={18} />
              </button>
            </h3>
            <div className="faq-answer" id={`faq-answer-${index}`} hidden={open !== index}>
              <p>{item.answer}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Copyright() {
  return (
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} Hoooho 护护</span>
      <span>
        Made with care, for everyday life.
        <span className="small-dot" />
      </span>
    </div>
  );
}

function CardFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div>
            <CardBrand />
            <p>好好生活，慢慢护护。</p>
          </div>
          <nav className="footer-navigation" aria-label="卡包页脚导航">
            <div>
              <span>证件卡包</span>
              <a href="/id-cards">产品介绍</a>
              <a href="#product-faq">常见问题</a>
            </div>
            <div>
              <span>卡包服务</span>
              <a href="/id-cards/support">技术支持</a>
              <a href="/id-cards/privacy">隐私政策</a>
            </div>
          </nav>
          <a className="back-top" href="#main-content" aria-label="回到顶部">
            <Icon name="arrow-down" size={20} />
          </a>
        </div>
        <Copyright />
      </div>
    </footer>
  );
}

const family = [
  {
    name: "林悦",
    short: "悦",
    role: "我自己",
    color: "member-orange",
    numbers: { 身份证: "DEMO-ID-0826", 银行卡: "DEMO-CARD-3105", 护照: "DEMO-PASS-3816" },
  },
  {
    name: "陈川",
    short: "川",
    role: "家人",
    color: "member-sage",
    numbers: { 身份证: "DEMO-ID-0618", 银行卡: "DEMO-CARD-6672", 护照: "DEMO-PASS-1208" },
  },
  {
    name: "小满",
    short: "满",
    role: "孩子",
    color: "member-yellow",
    numbers: { 身份证: "DEMO-ID-0521", 银行卡: "DEMO-CARD-4082", 护照: "DEMO-PASS-2137" },
  },
];

const walletScreens = [
  {
    tab: "证件",
    file: "feature-family.webp",
    alt: "证件页的出行分类中，护照和港澳通行证按两列排列，仅显示号码尾号。",
  },
  {
    tab: "取用",
    file: "feature-folder.webp",
    alt: "取用页的「我的证件夹」中，家庭出游文件夹收有两份证件。",
  },
];

function WalletScreenGallery() {
  const [active, setActive] = useState(0);
  const screen = walletScreens[active];
  return (
    <figure className="wallet-gallery">
      <div className="wallet-gallery-switch" role="group" aria-label="选择卡包实机界面">
        {walletScreens.map((item, index) => (
          <button key={item.tab} type="button" aria-pressed={active === index}
            onClick={() => setActive(index)}>{item.tab}</button>
        ))}
      </div>
      <div className="wallet-gallery-device">
        <img src={`${walletAssets}/${screen.file}`} width="320" height="695" alt={screen.alt} />
      </div>
      <figcaption aria-live="polite">iPhone 实机界面 · {screen.tab}</figcaption>
    </figure>
  );
}

function WalletSearchSample() {
  const [member, setMember] = useState(0);
  const [category, setCategory] = useState<keyof typeof family[number]["numbers"]>("身份证");
  const [revealed, setRevealed] = useState(false);
  const [search, setSearch] = useState("");
  const person = family[member];
  const number = person.numbers[category];
  const matches = `${person.name} ${person.role} ${category} ${number.slice(-4)}`.includes(search.trim());

  return (
    <details className="wallet-sample">
      <summary>试用证件查找<Icon name="plus" size={17} /></summary>
      <div className="wallet-sample-body">
        <div className="family-tabs" role="group" aria-label="选择家人">
          {family.map((item, index) => (
            <button key={item.name} type="button" aria-pressed={member === index}
              className={member === index ? "selected" : ""}
              onClick={() => { setMember(index); setRevealed(false); }}>
              {item.name}
            </button>
          ))}
        </div>
        <label className="demo-search">
          <Icon name="search" size={16} />
          <input value={search} placeholder="搜索姓名、证件或尾号" aria-label="搜索演示证件"
            onChange={event => { setSearch(event.target.value); setRevealed(false); }} />
        </label>
        <div className="document-tabs" role="group" aria-label="证件类型">
          {(["身份证", "银行卡", "护照"] as const).map(tab => (
            <button type="button" key={tab} aria-pressed={category === tab}
              className={category === tab ? "selected" : ""}
              onClick={() => { setCategory(tab); setRevealed(false); }}>{tab}</button>
          ))}
        </div>
        {matches ? (
          <div className="wallet-sample-card">
            <strong><Icon name={category === "银行卡" ? "wallet" : "shield"} size={19} />{category}</strong>
            <div className="wallet-sample-card-number">
              <span className="sample-number" aria-live="polite">{revealed ? number : `•••• ${number.slice(-4)}`}</span>
              <button type="button" className="number-toggle" aria-pressed={revealed}
                onClick={() => setRevealed(!revealed)}>{revealed ? "遮挡号码" : "查看号码"}</button>
            </div>
          </div>
        ) : (
          <div className="demo-empty">
            <strong>暂时没有找到这张证件</strong>
            <button type="button" onClick={() => setSearch("")}>清空搜索</button>
          </div>
        )}
        <p className="wallet-sample-note">示例中的姓名和号码均为虚构。</p>
      </div>
    </details>
  );
}

function CardDemo() {
  return (
    <section className="demo-section container" id="card-demo" aria-labelledby="demo-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">A PLACE FOR EVERYTHING</div>
          <h2 id="demo-title">打开卡包，就能找到。</h2>
        </div>
        <p className="demo-intro">切换「证件」和「取用」，看看卡包在 iPhone 上的样子。</p>
      </div>
      <div className="demo-layout wallet-preview-layout">
        <WalletScreenGallery />
        <div className="wallet-preview-notes">
          <div className="demo-features">
            {[
              {
                title: "按家人找证件",
                text: "选中家人，再切换身份、金融或出行分类。列表里只露出证件号码的尾号。",
                icon: "people" as const,
              },
              {
                title: "把出行资料放在一起",
                text: "在「取用」的证件夹里，把这次出行要用的资料放在一起。",
                icon: "wallet" as const,
              },
              {
                title: "分享前，先核对副本",
                text: "导出前选好页面，核对遮挡范围和用途水印，再把副本发出去。",
                icon: "shield" as const,
              },
            ].map(item => (
              <div className="demo-feature" key={item.title}>
                <span className="demo-feature-icon"><Icon name={item.icon} size={23} /></span>
                <div><h3>{item.title}</h3><p>{item.text}</p></div>
              </div>
            ))}
          </div>
          <WalletSearchSample />
        </div>
      </div>
    </section>
  );
}

function ProductPage() {
  return (
    <main className="product-page">
      <section className="product-hero container">
        <a className="breadcrumb" href="/#apps">
          护护 App 家族
          <Icon name="chevron" size={12} />
          <span>证件卡包</span>
        </a>
        <div className="product-hero-grid">
          <div className="product-hero-copy">
            <div className="product-name">
              <span className="app-icon">
                <img className="product-icon-image" src={familyApps.cards.logo} width="40" height="40" alt="" />
              </span>
              <span>
                护护证件卡包<small>HOOOHO CARDS</small>
              </span>
            </div>
            <h1>
              全家的证件，
              <br />
              心里有<span>「数」</span>。
            </h1>
            <p>
              把一家人的身份证、护照和银行卡按人收好。
              <br />
              出发前查有效期，办事时按需导出副本。
            </p>
            <div className="product-hero-actions">
              <a className="button button-primary" href="#card-demo">
                查看卡包界面
                <Icon name="arrow" size={17} />
              </a>
              <a className="simple-link" href="#product-faq">
                使用小问答
                <Icon name="arrow-down" size={15} />
              </a>
            </div>
            <span className="product-note">
              <Icon name="shield" size={14} /> 敏感号码默认遮挡，查看原件时按提示验证。
            </span>
          </div>
          <div className="product-hero-art sage">
            <div className="product-art-caption">
              <span>
                HOOOHO CARDS
                <br />
                FAMILY WALLET
              </span>
              <BrandMark />
            </div>
            <WalletArt />
            <span className="product-art-bottom">卡包界面 · 家庭成员与证件分类</span>
          </div>
        </div>
      </section>
      <CardDemo />
      <WalletDates />
      <section className="product-quote container">
        <BrandMark />
        <h2>
          证件收好了，
          <br className="mobile-only" />
          生活就从容了一点。
        </h2>
        <p>从整理家人的第一张证件开始，把安心慢慢装满。</p>
        <a href="/#apps" className="simple-link">
          看看护护的其他 App
          <Icon name="arrow" size={15} />
        </a>
      </section>
      <CardFAQ />
    </main>
  );
}

export default function App({ page }: { page: "home" | "cards" }) {
  useEffect(() => {
    // Older shared demo URLs used a hash-based product route.
    const legacy = /^#\/apps\/cards(?:\/(card-demo|product-faq|main-content))?\/?$/.exec(location.hash);
    if (page === "home" && legacy) {
      location.replace("/id-cards" + (legacy[1] ? "#" + legacy[1] : ""));
    }
  }, [page]);
  return (
    <>
      <a
        href="#main-content"
        className="skip-link"
      >
        跳至主要内容
      </a>
      {page === "cards" ? (
        <>
          <CardHeader />
          <div id="main-content"><ProductPage /></div>
          <CardFooter />
        </>
      ) : (
        <HandoffHome mark={<span className="handoff-mark" aria-hidden="true" />} copyright={<Copyright />} />
      )}
    </>
  );
}
