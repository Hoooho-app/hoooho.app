import { useRef, type MouseEvent, type ReactNode } from "react";

// Keep the public site's existing email contact. Opening a draft does not enroll anyone.
const contact = "hoooho.app@gmail.com";
const waitlist = "mailto:" + contact + "?subject=" + encodeURIComponent("申请加入接手包等待名单")
  + "&body=" + encodeURIComponent("你好，我想预约体验接手包。开放体验时，请通过这个邮箱联系我。");

const architecture = [
  {
    icon: <path d="m3 10 8-6.3a1.6 1.6 0 0 1 2 0l8 6.3v9a2 2 0 0 1-2 2h-4v-5a3 3 0 0 0-6 0v5H5a2 2 0 0 1-2-2Z" />,
    question: "谁来接",
    title: "一个家庭空间",
    text: "孩子的档案放在私有家庭空间里。家人只能看到分享给自己的接手单，敏感信息需要单独授权。后续会根据试用反馈，逐步支持奶奶、外婆等照顾者参与。",
    keywords: "私有 · 家庭共享 · 按需授权",
  },
  {
    icon: (
      <>
        <circle cx="5" cy="18" r="2.25" />
        <circle cx="19" cy="6" r="2.25" />
        <path d="M7.25 18H15a3 3 0 1 0 0-6H9a3 3 0 1 1 0-6h7.75" />
      </>
    ),
    question: "现在需要什么",
    title: "一条0–3岁年龄线",
    text: "从备孕、孕期到孩子3岁，按阶段推荐接手单。刚出生时要准备的东西，和学走路时不一样。孩子长大，接手单也跟着变。",
    keywords: "备孕到3岁 · 按阶段推荐 · 跟着孩子长大",
  },
  {
    icon: (
      <>
        <rect x="8" y="2.5" width="8" height="4" rx="1.5" />
        <path d="M8 4.5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-13a2 2 0 0 0-2-2h-2M8.5 14l2.5 2.5 4.5-5" />
      </>
    ),
    question: "拿到手怎么做",
    title: "一套接手单",
    text: "每个场景一张单，写清步骤、东西在哪、要留意什么、什么情况叫妈妈。从“待接单”到“已完成”，两个人都知道事情到了哪一步。",
    keywords: "一场景一单 · 步骤可执行 · 状态可见",
  },
  {
    icon: <path d="M3 4.5h4V20H3zM7 4.5h4V20H7zM3 9h4m0 7h4m2-10.4 4.15-1.1L21 18.9 16.85 20zM15.8 16l4.15-1.1" />,
    question: "下次怎么省事",
    title: "一个持续更新的模板库",
    text: "官方模板按年龄和场景持续更新。妈妈可以把“我家的做法”存成模板，下次直接用。先服务0–3岁家庭，未来也能沿用这套结构照顾老人或宠物。",
    keywords: "官方模板 · 我家模板 · 可扩展",
  },
];

const scenes = [
  {
    cue: "今晚，妈妈需要休息",
    title: "生病夜接手单",
    text: "妈妈生病、加班，或只是想歇一晚。爸爸按孩子这个阶段的作息，看看几点哄睡、睡袋放在哪儿、什么情况需要叫妈妈。",
  },
  {
    id: "family-dates",
    cue: "后续规划 · 首版暂不提供",
    title: "证件查验接手单",
    text: "未来，孩子的出行证件可以集中在一处。出发前，爸爸能逐项核对妈妈分享的证件，看看还缺哪份、哪份快到期。",
  },
  {
    cue: "每天重复的小事",
    title: "出门与睡前接手单",
    text: "给孩子洗澡前，先拿好浴巾和睡衣。睡前的单子写清物品位置和先后顺序。要出门时，换一张单核对出门包。",
  },
];

const steps = [
  ["妈妈交单", "选一个睡前模板，把“我家的做法”填一次。比如，睡衣在衣柜第二层，洗完澡再读一本绘本。"],
  ["爸爸接单", "在待接单里看到“今晚你来”，点“我来接单”。这会儿谁负责，两个人都知道。"],
  ["照着单子做", "拿好睡衣，洗澡，读绘本。做完一项勾一项。东西找不到就标记，拿不准时可以点“叫妈妈”。"],
  ["做完回执", "爸爸选“已完成”“部分完成”或“需要补充”，提交回执。妈妈收到通知，有需要再补一句。"],
];

const firstVersion = "首版将提供家庭空间、孩子档案、3–5张官方接手单、交单、接单、回执和基础提醒。";
const later = "证件查验、更多照顾者参与等，会根据家庭试用反馈逐步加入。";
const faqs = [
  ["这是给妈妈用的还是给爸爸用的？", "两个人都能用。妈妈用来“交出去”，爸爸用来“接得住”。"],
  ["它和家庭记录 App 有什么不同？", "记录是事后，接手是当下。接手单让两个人知道，这件事现在谁来做、怎么做。"],
  ["适合多大的孩子？", "第一版先从0–3岁家庭最常遇到的几个场景开始，比如出门和哄睡。后续会按阶段逐步补充，覆盖从备孕、孕期到孩子3岁的不同需要。"],
  ["以后会有老人、宠物等场景吗？", "先把0–3岁家庭的日常接手做好。未来，同样的接手单也可以用于照顾老人或宠物。"],
  ["第一版会有什么？", firstVersion + later],
  ["会替代医生或育儿专家吗？", "不会。接手包只帮助家庭协作和日常执行，不做医疗诊断。"],
];

function LineIcon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function Architecture() {
  return (
    <section className="handoff-architecture" id="ecosystem" aria-labelledby="architecture-title">
      <div className="container handoff-block">
        <p className="handoff-caption">产品规划</p>
        <h2 id="architecture-title">接手包是怎么搭起来的</h2>
        <p className="handoff-intro">四个部分都围绕一张接手单。你不用先学会所有功能，从眼前的一件事开始就好。</p>
        <div className="architecture-grid">
          {architecture.map(({ icon, question, title, text, keywords }) => (
            <article key={title}>
              <p className="handoff-caption"><LineIcon>{icon}</LineIcon>{question}</p>
              <h3>{title}</h3>
              <p>{text}</p>
              <p className="architecture-keywords">{keywords}</p>
            </article>
          ))}
        </div>
        <p className="architecture-summary">家庭空间把人连在一起，年龄线帮你找到当下的需要。接手单写清怎么做，模板库留住我家的做法。</p>
        <dl className="architecture-notes">
          <div><dt>App 入口</dt><dd>接手、接手单、模板库、我的</dd></div>
          <div><dt>第一版</dt><dd>{firstVersion}</dd></div>
          <div><dt>后续规划</dt><dd>{later}老人、宠物照顾是更远的方向。</dd></div>
        </dl>
      </div>
    </section>
  );
}

function Scenarios() {
  return (
    <section className="container handoff-block" id="apps" aria-labelledby="scenes-title">
      <h2 id="scenes-title"><span>一个场景，</span><wbr /><span>一张接手单。</span></h2>
      <p className="handoff-intro">从这三个场景，看看一张接手单能说清哪些事。</p>
      <div className="scene-grid">
        {scenes.map(({ id, cue, title, text }) => (
          <article key={title} id={id}>
            <p className="handoff-caption">{cue}</p>
            <h3>{title}</h3>
            <p>{text}</p>
            <p className="scene-signature">妈妈交单，爸爸接单。</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Walkthrough() {
  return (
    <section id="how-it-works" className="container handoff-block handoff-split handoff-flow" aria-labelledby="flow-title">
      <div id="family-agenda">
        <h2 id="flow-title">一张接手单，<br />从交单到回执。</h2>
        <p className="handoff-intro">以今晚的睡前接手单为例。</p>
      </div>
      <ol>
        {steps.map(([title, text]) => (
          <li key={title}><h3>{title}</h3><p>{text}</p></li>
        ))}
      </ol>
      <p className="handoff-conclusion">谁来做、怎么做，不用再翻聊天记录。</p>
    </section>
  );
}

function Questions() {
  return (
    <section className="container handoff-block handoff-split handoff-faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">常见问题</h2>
      <div>
        {faqs.map(([question, answer], index) => (
          <details key={question} className="faq-item" open={index === 0}>
            <summary>
              {question}
              <LineIcon><path d="M5 12h14" /><path className="faq-stem" d="M12 5v14" /></LineIcon>
            </summary>
            <p className="faq-answer">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function HandoffHome({ mark, copyright }: { mark: ReactNode; copyright: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  function showContact(event: MouseEvent<HTMLAnchorElement>) {
    if (!dialog.current?.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.current.showModal();
  }
  const waitlistLink = {
    href: waitlist, onClick: showContact, "aria-haspopup": "dialog", "aria-controls": "waitlist-dialog",
  } as const;

  return (
    <div className="handoff">
      <main id="main-content">
        <section className="handoff-hero" aria-labelledby="hero-title">
          <div className="container">
            <p className="brand handoff-brand">{mark}<strong>接手包</strong><span>家庭接手工具</span></p>
            <h1 id="hero-title">妈妈交出去，<br /><span>爸爸<em>接得住</em>。</span></h1>
            <p className="handoff-description">睡前先做什么？睡衣放在哪儿？<span>爸爸拿到接手单，就能照着做。</span><span>为有0–3岁孩子的家庭准备。</span></p>
            <div className="handoff-actions">
              <a className="button button-primary" {...waitlistLink}>加入等待名单</a>
              <a className="button handoff-secondary" href="#how-it-works">看看接手单怎么工作</a>
            </div>
          </div>
        </section>

        <section className="container handoff-block handoff-split handoff-problem" aria-labelledby="problem-title">
          <h2 id="problem-title">很多爸爸不是不想帮，<br />是不知道从哪下手。</h2>
          <ul>
            <li>孩子哭了，妈妈熟悉他的习惯，知道他可能是饿了、困了，还是不舒服。爸爸常常只能问一句“怎么了？”</li>
            <li>出门包里带什么、洗澡前备好什么、睡前先做什么，完整的顺序都在妈妈脑子里。</li>
            <li>爸爸想接手，又怕做错、怕添乱。来回问了几遍，最后还是妈妈自己来。</li>
            <li>妈妈盼着有一次，能放心地说“这件事，我可以交出去了”。</li>
          </ul>
          <p className="handoff-conclusion">分担的难点，常常在于“怎么接”。</p>
        </section>

        <section id="about" className="handoff-why" aria-labelledby="why-title">
          <div className="container handoff-block">
            <h2 id="why-title">为什么做接手包</h2>
            <p>很多家庭都想一起分担。可有些事天天在做，家里却只有一个人知道怎么做。</p>
            <p>接手包把这些经验变成爸爸能照着做的接手单。妈妈不用再讲一遍，爸爸也知道从哪一步开始。</p>
            <p>这件事说清楚了，分担才会真的发生。</p>
            <blockquote>我们相信，家不是一个人扛出来的，而是在同一个屋檐下，携手与协作，把日子一件件接过来。</blockquote>
          </div>
        </section>

        <section className="container handoff-block handoff-definition" aria-labelledby="definition-title">
          <h2 id="definition-title"><span>它不教你育儿，</span><wbr /><span>它帮你接手。</span></h2>
          <p className="handoff-intro">接手包里，一个场景一张接手单。妈妈交单，爸爸接单。</p>
          <div className="handoff-pair">
            <div>
              <h3>是什么</h3>
              <ul>
                <li>一套爸爸能直接照着做的接手单。</li>
                <li>一个家庭接手工具，帮妈妈把熟悉的步骤、物品位置和注意点写清楚。</li>
                <li>让“今晚我来”真正落到行动上的第一步。</li>
              </ul>
            </div>
            <div>
              <h3>不是什么</h3>
              <ul>
                <li>不是育儿百科。</li>
                <li>不是成长记录工具。</li>
                <li>不包办全家的管理事务。</li>
                <li>不替代医生，也不做医疗判断。</li>
              </ul>
            </div>
          </div>
        </section>

        <Architecture />
        <Scenarios />
        <Walkthrough />

        <section id="family-rhythm" className="handoff-perspectives" aria-label="爸爸和妈妈的视角">
          <div className="container handoff-block handoff-pair">
            <div>
              <h2>给爸爸的</h2>
              <p>你不用突然变成“完美爸爸”。妈妈需要休息的时候，你知道下一步做什么，就能接过来。</p>
              <blockquote>“这次，我真的帮上了。”</blockquote>
            </div>
            <div>
              <h2>给妈妈的</h2>
              <p>你不用每次都从头教一遍。把家里的做法写进一张接手单，下次就可以直接交出去。</p>
              <blockquote>“这件事，终于可以交出去了。”</blockquote>
            </div>
          </div>
        </section>

        <section className="container handoff-block handoff-boundary" aria-labelledby="boundary-title">
          <h2 id="boundary-title"><span>我们只做“接手”，</span><wbr /><span>不做“诊断”。</span></h2>
          <p>接手包帮助家人分工，把日常小事交代清楚。<span>它不提供医疗诊断，不替代医生建议。</span><span>遇到健康问题，请咨询专业医生。</span></p>
        </section>

        <section id="family-membership" className="handoff-invite" aria-labelledby="invite-title">
          <div className="container handoff-block">
            <h2 id="invite-title"><span>先让一件小事，</span><wbr /><span>真正交出去。</span></h2>
            <p>加入等待名单，第一时间体验“爸爸拿到接手单就能接手”的家庭协作方式。</p>
            <a className="button button-primary" {...waitlistLink}>加入等待名单</a>
            <p className="handoff-note">不需要改变谁，只需要把“怎么接”说清楚。</p>
          </div>
        </section>

        <Questions />
      </main>
      <footer className="site-footer">
        <div className="container">
          <a className="handoff-signature" href="#ecosystem" aria-describedby="architecture-title">{mark}<span><strong>接手包</strong> · 让同一个屋檐下的携手与协作，从一张接手单开始。</span></a>
          <nav className="handoff-links" aria-label="页脚导航">
            <a href="#apps">接手单</a>
            <a href="#ecosystem">接手包的架构</a>
            <a href="#how-it-works">怎么工作</a>
            <a href="#about">为什么做接手包</a>
            <a {...waitlistLink}>加入等待名单</a>
          </nav>
          <nav className="handoff-links handoff-services" aria-label="已有服务">
            <a href="/id-cards">证件卡包</a>
            <a href="/id-cards/support">卡包技术支持</a>
            <a href="/id-cards/privacy">卡包隐私政策</a>
            <a href="#faq">常见问题</a>
            <a href="#main-content">回到顶部</a>
          </nav>
          {copyright}
        </div>
      </footer>
      <dialog className="handoff-dialog" ref={dialog} id="waitlist-dialog" aria-labelledby="waitlist-title" aria-describedby="waitlist-note">
        <form method="dialog"><button aria-label="关闭预约说明"><LineIcon><path d="m6 6 12 12M6 18 18 6" /></LineIcon></button></form>
        <h2 id="waitlist-title">用邮件预约体验</h2>
        <p id="waitlist-note">请发送主题为“申请加入接手包等待名单”的邮件。只打开草稿不会提交申请。</p>
        <a className="button button-primary" href={waitlist}>写预约邮件</a>
        <p className="handoff-note">也可以直接发邮件至<br /><strong>{contact}</strong></p>
      </dialog>
    </div>
  );
}
