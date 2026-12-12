import { useRef, type MouseEvent, type ReactNode } from "react";

// Keep the public site's existing email contact. Opening a draft does not enroll anyone.
const contact = "hoooho.app@gmail.com";
const waitlist = "mailto:" + contact + "?subject=" + encodeURIComponent("申请加入接手包等待名单")
  + "&body=" + encodeURIComponent("你好，我想预约体验接手包。开放体验时，请通过这个邮箱联系我。");

const architecture = [
  {
    icon: <path d="m3 10 8-6.3a1.6 1.6 0 0 1 2 0l8 6.3v9a2 2 0 0 1-2 2h-4v-5a3 3 0 0 0-6 0v5H5a2 2 0 0 1-2-2Z" />,
    question: "谁能一起看",
    title: "一个家庭空间",
    text: "爸妈在同一个私有家庭空间里管理孩子档案，按共享范围查看清单。敏感信息单独授权。后续版本会支持奶奶、外婆等照顾者加入。",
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
    text: "从备孕、孕期到孩子3岁，按阶段推荐接手单。孩子长大，清单也跟着变。你只需要看眼前这个阶段要准备什么。",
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
    text: "每个场景一张接手单，写清步骤、物品位置、注意点和什么情况要问妈妈。清单只有三种状态，未开始、进行中、已完成。",
    keywords: "一场景一单 · 步骤可执行 · 状态极简",
  },
  {
    icon: <path d="M3 4.5h4V20H3zM7 4.5h4V20H7zM3 9h4m0 7h4m2-10.4 4.15-1.1L21 18.9 16.85 20zM15.8 16l4.15-1.1" />,
    question: "下次怎么省事",
    title: "一个持续更新的模板库",
    text: "官方模板按年龄和场景持续更新。也可以从广场拷一份清单，或从助手草稿开始。订阅后可将定稿存为我家模板，下次直接复用。",
    keywords: "官方模板 · 我家模板 · 可扩展",
  },
];

const scenes = [
  {
    cue: "今晚，妈妈需要休息",
    title: "生病夜接手单",
    text: "妈妈生病、加班，或只是想歇一晚。爸爸按孩子这个阶段的作息，看看几点哄睡、睡袋放在哪儿、什么情况要问妈妈。",
  },
  {
    id: "family-dates",
    cue: "后续版本 · 首版暂不提供",
    title: "证件查验接手单",
    text: "未来，孩子的出行证件可以集中在一处。出发前，爸爸也能查看共享的证件，逐项核对还缺哪份、哪份快到期。",
  },
  {
    cue: "每天重复的小事",
    title: "出门与睡前接手单",
    text: "洗澡前拿好浴巾和睡衣，睡前读一本绘本。出门时换一张单核对出门包。先做什么、东西在哪儿、什么情况问妈妈，单子上都写清楚。",
  },
];

const steps = [
  ["妈妈丢进来", "保存的小红书截图、微信群里的文字，随手放进接手包。"],
  ["助手拆成草稿", "把同类的内容放在一起，逐条列出来。哪几条说法不同，助手会标出来。"],
  ["妈妈拍板", "删掉不需要的，补上“我家放哪儿”，定下最终清单，和爸爸共享。"],
  ["爸爸逐项 check", "打开同一张接手单，做完一项勾一项。拿不准就标记“问一下”，勾完就好。"],
];

const firstVersion = "第一版包括家庭空间、孩子档案和3–5张官方接手单。妈妈可以用助手拆解截图和文字，也能从广场拷贝成品清单。妈妈拍板后，爸爸在共享清单上逐项勾选。";
const faqs = [
  ["这是给妈妈用的还是给爸爸用的？", "两个人都能用。先帮妈妈把不同说法理清楚，定下我家的做法。爸爸拿到接手单，照着逐项勾选就好。"],
  ["它和家庭记录 App 有什么不同？", "记录留住的是已经发生的事。接手单写的是眼前这件事谁来做、怎么做，还有哪一步没做完。"],
  ["它和育儿社区有什么不同？", "在社区里，你可以看到很多人的做法。接手包帮你把不同说法放在一起比对，最后留下适合自己家的一张清单。你拍板，才算数。"],
  ["适合多大的孩子？", "优先服务有0–3岁孩子的家庭。第一版先从几个常见场景开始，再按阶段补充从备孕、孕期到孩子3岁的接手单。"],
  ["助手会替我做决定吗？", "不会。助手只帮你拆解、分组，标出互相矛盾或没说清楚的地方。你来决定哪些写进清单。助手也不做医疗判断。"],
  ["第一版会有什么？", firstVersion + "待决投票即将上线。链接、视频和语音解析，以及多照顾者协作，将在后续版本加入。"],
  ["会替代医生或育儿专家吗？", "不会。我们只帮助家庭整理信息、分工和执行，不做医疗诊断。社区经验不能替代专业医疗建议。"],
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
        <p className="handoff-intro">四个部分围绕一张接手单。先看这个阶段需要什么，再把适合我家的做法留下来。</p>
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
        <p className="architecture-summary">家庭空间把家人连在一起，年龄线帮你找到当下的需要。助手和广场帮你理出接手单，模板库留住我家的做法。</p>
        <dl className="architecture-notes">
          <div><dt>App 入口</dt><dd>现在、广场、清单、我的</dd></div>
          <div><dt>第一版</dt><dd>家庭空间、孩子档案、3–5张官方接手单、共享清单、截图和文字拆解、广场成品清单拷贝。</dd></div>
        </dl>
      </div>
    </section>
  );
}

const assistantGuides = [
  {
    title: "4 项 MCP 工具",
    description: "AI 助手能查什么、整理什么，什么时候可以写入。",
    entries: [
      ["查询时期事项", "根据孩子的月龄，列出这个时期要办的事项、子待办和适合办理的时间范围。只查平台预置内容，不读取家庭数据。"],
      ["把截图或文字整理成事项", "把小红书截图或粘贴的文字拆成事项和子待办草稿，标出说法矛盾或信息缺失的地方。涉及医疗的内容只保留原文，提示咨询医生。"],
      ["查询家庭事项状态", "“我家疫苗约了吗？”“证件办了没？”你授权助手读取家庭账户后，它才能查询办理状态、负责人和结论备注。"],
      ["把事项加进家庭账户", "对助手说“加到我家”，先核对清单。你确认后，助手才会写入家庭账户，家人打开 App 就能看到。"],
    ],
  },
  {
    title: "3 份 Skill 操作手册",
    description: "告诉助手何时调用工具，拿到结果后怎么处理。",
    entries: [
      ["育儿决策支持", "当你说“拿不准”或“不知道听谁的”，助手会列出分歧和选项，不推荐答案。涉及用药、诊断或疫苗选择时，明确提示“请以医生意见为准”。"],
      ["家庭事项交接", "当你说“帮我加到家里”或“让他也看看”，助手会先请你确认，再把事项写入家庭账户。家里谁有空谁做，助手不会默认分给妈妈或爸爸。"],
      ["非结构化信息转清单", "收到截图或大段文字时，助手先列出事项和子待办草稿。原文没说清楚的地方会标出来，留给你补充。助手不把猜测当事实，你确认后才保存。"],
    ],
  },
];

function DisclosureIcon() {
  return <LineIcon><path d="M5 12h14" /><path className="faq-stem" d="M12 5v14" /></LineIcon>;
}

function AssistantAccess() {
  return (
    <section id="ai-assistants" className="container handoff-block handoff-split handoff-access" aria-labelledby="access-title">
      <div>
        <p className="handoff-caption">平台对接中</p>
        <h2 id="access-title"><span>为 AI 助手准备的</span><wbr /><span>育儿协作能力</span></h2>
        <p className="handoff-intro">护护正在把接手包的核心能力整理成 AI 助手能用的工具和操作手册。接入后，0–3 岁孩子的家长可以直接问常用的助手“孩子满 6 个月了，最近有哪些事要办？”</p>
      </div>
      <div>
        {assistantGuides.map(({ title, description, entries }) => (
          <details key={title}>
            <summary>
              <span>{title}<span className="handoff-note">{description}</span></span>
              <DisclosureIcon />
            </summary>
            <ol>
              {entries.map(([name, text]) => (
                <li key={name}><strong>{name}</strong><p>{text}</p></li>
              ))}
            </ol>
          </details>
        ))}
        <h3>首版范围与边界</h3>
        <dl className="architecture-notes">
          <div><dt>首版支持</dt><dd>查询预置的时期事项、整理截图和粘贴的文字。读取家庭事项状态需要授权，写入家庭账户需要你确认。</dd></div>
          <div><dt>后续版本</dt><dd>解析网页链接、视频和语音。通过助手发起社区投票、整理中立摘要。支持多位照顾者，细分家庭协作权限。</dd></div>
          <div><dt>不做什么</dt><dd>不做医疗诊断，不推荐用药，不替你做决定。未经你确认，不写入家庭账户。</dd></div>
        </dl>
      </div>
      <div>
        <h3>怎么接入</h3>
        <p className="handoff-note">护护首版将提供标准 MCP Server 和 Skill 描述文件。支持 MCP 协议的 AI 助手平台完成接入后，就能发现并调用相应工具。具体可用范围以实际发布为准。</p>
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
            <p className="scene-signature">妈妈拍板，爸爸执行。</p>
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
        <h2 id="flow-title"><span>妈妈拍板，</span><wbr /><span>爸爸执行。</span></h2>
        <p className="handoff-intro">不用接单，不用回执，勾完就好。</p>
      </div>
      <ol>
        {steps.map(([title, text]) => (
          <li key={title}><h3>{title}</h3><p>{text}</p></li>
        ))}
      </ol>
      <p className="handoff-conclusion">同一屋檐下，两个人看同一张清单，做到哪一步都看得见。</p>
    </section>
  );
}

function Assistant() {
  return (
    <section id="assistant" className="handoff-assistant" aria-labelledby="assistant-title">
      <div className="container handoff-block handoff-split">
        <div>
          <p className="handoff-caption">助手</p>
          <h2 id="assistant-title"><span>把截图变成一张</span><wbr /><span>能 check 的清单。</span></h2>
          <p className="handoff-intro">助手只帮你把分歧摆清楚，不判断对错，也不替代医生。拍板权在你手里。</p>
        </div>
        <ul className="handoff-lines">
          <li>
            <h3>把散落的信息分组</h3>
            <p>放入小红书截图，粘贴微信群里的文字。助手把入园要带的衣物、用品和要办的事分组，逐条列成草稿。</p>
          </li>
          <li>
            <h3>标出说法不同的地方</h3>
            <p>一份攻略说带两套换洗衣服，另一份只写了一套。助手把两种说法放在一起，也会标出原文没写清楚的地方，留给你确认。</p>
          </li>
          <li>
            <h3>由妈妈定下我家的做法</h3>
            <p>跟老师确认后，你把这一条改成“带两套换洗衣服，在衣柜第二层”。爸爸照着这条准备就好。</p>
          </li>
        </ul>
        <div className="handoff-scope">
          <p className="handoff-note"><strong>第一版支持截图和文字</strong>，可放入图片或粘贴文字。链接、视频和语音解析将在后续版本加入。</p>
          <p className="handoff-keywords">截图拆解 · 矛盾识别 · 妈妈确认</p>
        </div>
      </div>
    </section>
  );
}

function Square() {
  return (
    <section id="square" className="container handoff-block handoff-square" aria-labelledby="square-title">
      <p className="handoff-caption">广场</p>
      <h2 id="square-title"><span>别人家拍板过的清单，</span><wbr /><span>直接拷。</span></h2>
      <p className="handoff-intro">在广场的“妈妈帮”分区，看看有过相同经历的家庭怎么选。适合自己家的部分，留下来就好。</p>
      <div className="handoff-pair">
        <div>
          <h3>成品清单</h3>
          <p>待产包、过敏期食谱、入园准备，都可以从别人家分享的清单开始。拷贝到我家，删掉用不上的，再补上自家需要的东西。</p>
        </div>
        <div>
          <h3>待决投票<span className="handoff-badge">即将上线</span></h3>
          <p>入园用背包还是手提袋？把说法不同的截图放在一起，发起“帮我选”。过来人可以投票、留言。助手把不同选择的理由整理成一份中立摘要，最后由你拍板。</p>
        </div>
      </div>
      <p className="handoff-note">社区经验不构成医疗建议。涉及用药和诊断，请咨询专业医生。</p>
    </section>
  );
}

function Subscription() {
  return (
    <section id="subscription" className="container handoff-block handoff-subscription" aria-labelledby="subscription-title">
      <p className="handoff-caption">订阅边界</p>
      <h2 id="subscription-title"><span>免费能做什么，</span><wbr /><span>订阅多什么。</span></h2>
      <p className="handoff-intro">同一屋檐下，爸妈免费共享清单。妈妈拍板，爸爸逐项 check。</p>
      <div className="handoff-pair">
        <div>
          <h3>免费</h3>
          <ul>
            <li>爸妈两位成员，1–2个孩子。</li>
            <li>使用基础模板，妈妈整理、共享清单，爸爸逐项勾选。</li>
            <li>每月可用助手拆解 3 次，支持图片和文字。</li>
            <li>浏览广场的成品清单，拷贝到我家。</li>
          </ul>
        </div>
        <div>
          <h3>订阅<span className="handoff-badge">分阶段开放</span></h3>
          <ul>
            <li>更多照顾者和孩子，实时推送与异地协作。</li>
            <li>全量模板库、我家模板复用、到期提醒和日历视图。</li>
            <li>助手拆解不限次数，还能让助手把清单改成我家的版本。链接、视频和语音解析将在后续版本加入。</li>
            <li>发起投票与查看助手摘要（即将上线）。</li>
          </ul>
        </div>
      </div>
      <p className="handoff-note">首版先支持爸妈一起用。多照顾者、异地协作和提醒等订阅功能将在后续版本陆续开放。</p>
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
              <DisclosureIcon />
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
            <p className="brand handoff-brand">{mark}<strong>接手包</strong><span>帮妈妈拍板，让爸爸执行</span></p>
            <h1 id="hero-title">妈妈拍板，<br /><span>爸爸执行。</span></h1>
            <p className="handoff-description">
              <span>信息你来收，<wbr />纠结我们帮你理，<wbr />单子他来执行。</span>
              <span>帮0–3岁孩子的妈妈理清分歧，<wbr />把截图和文字变成一张接手单，<wbr />爸爸照着逐项 check。</span>
            </p>
            <div className="handoff-actions">
              <a className="button button-primary" {...waitlistLink}>加入等待名单</a>
              <a className="button handoff-secondary" href="#how-it-works">看看它怎么工作</a>
            </div>
          </div>
        </section>

        <section className="container handoff-block handoff-split handoff-problem" aria-labelledby="problem-title">
          <h2 id="problem-title"><span>妈妈最累的，不是做，</span><wbr /><span>是不知道该听谁的。</span></h2>
          <ul className="handoff-lines">
            <li>入园要带几套换洗衣服？小红书上说两套，B站视频里说一套就够，微信群里又是另一份清单。截图存了一堆，最后还是妈妈一个人比对。</li>
            <li>准备待产包、安排疫苗接种、准备入园，攻略看得越多，越难决定自己家该怎么做。</li>
            <li>爸爸想帮忙，却不知道从哪儿下手，怕做错。妈妈想交出去，又得从头解释一遍。</li>
            <li>妈妈盼着的是能放心地说“这件事我想清楚了，他可以照着做”。</li>
          </ul>
          <p className="handoff-conclusion">分担最难的一步，是把纠结的事变成一张能执行的单。</p>
        </section>

        <section id="about" className="handoff-why" aria-labelledby="why-title">
          <div className="container handoff-block">
            <h2 id="why-title">为什么做接手包</h2>
            <p>很多家庭都想一起分担。可有些事天天在做，家里却只有一个人知道怎么做。</p>
            <p>接手包先帮妈妈把散落各处的信息放在一起，看清分歧。妈妈定下我家的做法，爸爸就能照着接手单一步步做。</p>
            <p>妈妈交出去，爸爸接得住。</p>
            <blockquote>我们相信，家不是一个人扛出来的，而是在同一个屋檐下，携手与协作，把日子一件件接过来。</blockquote>
          </div>
        </section>

        <Walkthrough />

        <section className="container handoff-block handoff-definition" aria-labelledby="definition-title">
          <h2 id="definition-title"><span>它不教你育儿，</span><wbr /><span>它帮你拍板。</span></h2>
          <p className="handoff-intro">接手包里，一个场景一张接手单。妈妈拍板，爸爸执行。</p>
          <div className="handoff-pair">
            <div>
              <h3>是什么</h3>
              <ul>
                <li>帮妈妈从一堆说法里理出分歧，把决定写成清单的工具。</li>
                <li>让爸爸知道先做什么、东西在哪儿的家庭接手工具。</li>
                <li>爸妈共享一张接手单，做完一项勾一项。</li>
              </ul>
            </div>
            <div>
              <h3>不是什么</h3>
              <ul>
                <li>不是育儿百科。</li>
                <li>不是成长记录工具。</li>
                <li>不包办全家的管理事务。</li>
                <li>不要求爸爸打卡或写回执。</li>
                <li>不替代医生，也不做医疗判断。</li>
              </ul>
            </div>
          </div>
        </section>

        <Assistant />
        <Square />
        <Architecture />
        <AssistantAccess />
        <Scenarios />

        <section id="family-rhythm" className="handoff-perspectives" aria-label="妈妈和爸爸的视角">
          <div className="container handoff-block handoff-pair">
            <div>
              <h2>给妈妈的</h2>
              <p>你不用再一个人来回比对，也不用把每件事都解释一遍。把散落各处的截图放进来，助手帮你理清分歧。你拍板，剩下的交给他。</p>
              <blockquote>“这件事，终于可以交出去了。”</blockquote>
            </div>
            <div>
              <h2>给爸爸的</h2>
              <p>你不用突然变成“完美爸爸”。妈妈拍板之后，打开清单就知道下一步做什么。做完一项，勾一项。</p>
              <blockquote>“这次，我真的帮上了。”</blockquote>
            </div>
          </div>
        </section>

        <section className="container handoff-block handoff-boundary" aria-labelledby="boundary-title">
          <h2 id="boundary-title"><span>我们只做“接手”，</span><wbr /><span>不做“诊断”。</span></h2>
          <p>接手包帮家人把信息理成清单，把日常分工说清楚。<span>它不提供医疗诊断，不替代医生建议。</span><span>广场里的社区经验不构成医疗建议，涉及用药和诊断请咨询专业医生。</span></p>
        </section>

        <Subscription />

        <section id="family-membership" className="handoff-invite" aria-labelledby="invite-title">
          <div className="container handoff-block">
            <h2 id="invite-title"><span>先让一件纠结的事，</span><wbr /><span>变成一张能执行的单。</span></h2>
            <p>加入等待名单，第一时间体验“妈妈拍板、爸爸执行”的家庭接手方式。</p>
            <a className="button button-primary" {...waitlistLink}>加入等待名单</a>
            <p className="handoff-note">不需要改变谁，只需要把“怎么接”说清楚。</p>
          </div>
        </section>

        <Questions />
      </main>
      <footer className="site-footer">
        <div className="container">
          <a className="handoff-signature" href="#ecosystem" aria-describedby="architecture-title">{mark}<span><strong>接手包</strong> · 帮妈妈拍板，让爸爸执行。<wbr />让同一个屋檐下的携手与协作，从一张接手单开始。</span></a>
          <nav className="handoff-links" aria-label="页脚导航">
            <a href="#apps">接手单</a>
            <a href="#how-it-works">核心闭环</a>
            <a href="#assistant">助手</a>
            <a href="#square">广场</a>
            <a href="#ecosystem">接手包的架构</a>
            <a href="#ai-assistants">AI 助手接入</a>
            <a href="#subscription">订阅边界</a>
            <a {...waitlistLink}>加入等待名单</a>
          </nav>
          <nav className="handoff-links handoff-services" aria-label="已有服务">
            <a href="/id-cards">证件卡包</a>
            <a href="/id-cards/support">卡包技术支持</a>
            <a href="/id-cards/privacy">卡包隐私政策</a>
            <a href="#about">为什么做接手包</a>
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
