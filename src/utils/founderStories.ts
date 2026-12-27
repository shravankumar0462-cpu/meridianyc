export type StoryOutcome = 'success' | 'failure';
export type StoryFilter = 'all' | 'success' | 'failure' | 'yc' | 'saved';

export interface StorySource {
  label: string;
  url: string;
}

export interface StoryDecisionOption {
  id: string;
  label: string;
  isActualOutcome: boolean;
  feedback: string;
}

export interface FounderStory {
  id: string;
  company: string;
  founders: string;
  yearSpan: string;
  ycBatch?: string;
  outcome: StoryOutcome;
  backingLabel: string;
  headline: string;
  oneLineLesson: string;
  originalThesis: string;
  turningPoint: string;
  outcomeSummary: string;
  takeaways: [string, string, string];
  decisionPrompt: string;
  decisionOptions: [StoryDecisionOption, StoryDecisionOption, StoryDecisionOption];
  relatedTrackNumber: number;
  sources: StorySource[];
}

export const FOUNDER_STORIES: FounderStory[] = [
  {
    id: 'airbnb',
    company: 'Airbnb',
    founders: 'Brian Chesky, Joe Gebbia, Nathan Blecharczyk',
    yearSpan: '2008–Present',
    ycBatch: 'YC W09',
    outcome: 'success',
    backingLabel: 'Public · Nasdaq: ABNB',
    headline: 'Air mattresses, cereal boxes, and flying to meet hosts in person',
    oneLineLesson: 'Do unscalable things in your earliest market until love turns into word of mouth.',
    originalThesis:
      'Turn spare rooms and air mattresses into affordable lodging during sold-out conferences and city events.',
    turningPoint:
      'After repeated investor rejections and stagnant weekly bookings in New York, the founders flew out personally to meet hosts and re-shot dim apartment listings with professional photos. Bookings doubled almost immediately once listings looked trustworthy.',
    outcomeSummary:
      'Survived the 2008 credit crunch with side hustle revenue (branded campaign cereal boxes), scaled through YC W09, and went public on Nasdaq in December 2020.',
    takeaways: [
      'Sit directly beside your first 20 customers to uncover hidden friction like trust or photography.',
      'Revenue from creative early survival tactics buys time to reach product-market fit.',
      'Fix one dense local market completely before trying to expand nationwide.',
    ],
    decisionPrompt:
      'Bookings in New York are flat at ~$200/week and investors keep passing. What do you do next?',
    decisionOptions: [
      {
        id: 'ads',
        label: 'Spend remaining cash on national search ads to boost traffic',
        isActualOutcome: false,
        feedback:
          'More traffic to low-trust listings wastes cash. Airbnb discovered the problem was listing quality, not ad volume.',
      },
      {
        id: 'ny',
        label: 'Fly to New York, visit hosts directly, and upgrade listing photos',
        isActualOutcome: true,
        feedback:
          'Exact match. Meeting hosts in person uncovered bad smartphone photos and sparked the turnaround in New York.',
      },
      {
        id: 'pivot',
        label: 'Scrap consumer stays and pivot to corporate travel software',
        isActualOutcome: false,
        feedback:
          'Pivoting too early abandons real demand signals. Fixing trust inside the core workflow unlocked growth.',
      },
    ],
    relatedTrackNumber: 53,
    sources: [
      { label: 'YC Company Profile', url: 'https://www.ycombinator.com/companies/airbnb' },
      { label: 'Airbnb History Overview', url: 'https://en.wikipedia.org/wiki/Airbnb' },
    ],
  },
  {
    id: 'stripe',
    company: 'Stripe',
    founders: 'Patrick & John Collison',
    yearSpan: '2010–Present',
    ycBatch: 'YC S09',
    outcome: 'success',
    backingLabel: 'Private Global Payments Leader',
    headline: 'Replacing weeks of merchant paperwork with seven lines of code',
    oneLineLesson: '10× better developer onboarding beats incumbents who hide complexity behind sales calls.',
    originalThesis:
      'Internet businesses needed instant, API-first payment processing instead of legacy bank merchant approvals that took weeks.',
    turningPoint:
      'Rather than waiting for inbound signups, the brothers performed "Collison installations": whenever a startup agreed to try Stripe, they asked for the founder’s laptop and integrated it on the spot.',
    outcomeSummary:
      'Compounded quietly across YC startups and global SaaS teams, evolving from a simple checkout API into billing, fraud, treasury, and internet financial infrastructure.',
    takeaways: [
      'Remove the single most painful setup step in your category—even if it requires absorbing hard compliance behind the scenes.',
      'Close early accounts by onboarding them hands-on instead of emailing a documentation link.',
      'Win fast-growing startups early; their growth compounds your transaction volume naturally.',
    ],
    decisionPrompt:
      'A fellow founder says, "Sounds cool, send me the link and I will try Stripe next week." What do you do?',
    decisionOptions: [
      {
        id: 'link',
        label: 'Send a polished docs link and follow up in two weeks',
        isActualOutcome: false,
        feedback:
          'Busy founders defer migrations. Stripe avoided the graveyard of "I will check it out later."',
      },
      {
        id: 'install',
        label: 'Offer to pair right now and integrate it directly in 15 minutes',
        isActualOutcome: true,
        feedback:
          'Spot on. Hands-on "Collison installations" got real production feedback immediately and accelerated activation.',
      },
      {
        id: 'enterprise',
        label: 'Hold off on startups and pitch Fortune 500 CFOs directly',
        isActualOutcome: false,
        feedback:
          'Legacy enterprise deals stall before a new API is battle-tested. Serving startups built momentum and trust.',
      },
    ],
    relatedTrackNumber: 47,
    sources: [
      { label: 'YC Company Profile', url: 'https://www.ycombinator.com/companies/stripe' },
      { label: 'Stripe About Page', url: 'https://stripe.com/about' },
    ],
  },
  {
    id: 'dropbox',
    company: 'Dropbox',
    founders: 'Drew Houston & Arash Ferdowsi',
    yearSpan: '2007–Present',
    ycBatch: 'YC S07',
    outcome: 'success',
    backingLabel: 'Public · Nasdaq: DBX',
    headline: 'A 3-minute demo video that jumped a waitlist by 15× overnight',
    oneLineLesson: 'Prove real customer pull with the lightest possible artifact before scaling acquisition spend.',
    originalThesis:
      'Files should sync invisibly across every computer inside a normal folder—no emailing attachments or carrying USB drives.',
    turningPoint:
      'Early paid search ads proved unsustainable relative to customer lifetime value. A short, authentic demo video packed with subtle nods for early-adopter tech communities drove massive organic waitlist demand before general availability.',
    outcomeSummary:
      'Paired viral double-sided referral storage bonuses with seamless cross-platform syncing, scaling to hundreds of millions of users and going public on Nasdaq in 2018.',
    takeaways: [
      'When paid ads are too expensive, craft a clear product demo tailored directly to a tight community.',
      'Build sharing directly into the product’s core reward loop (more space for both referrer and friend).',
      'Obsess over reliability on edge cases like sync conflicts—invisible products win through trust.',
    ],
    decisionPrompt:
      'Paid ads cost far more than a free-to-paid user returns. How do you validate real demand first?',
    decisionOptions: [
      {
        id: 'video',
        label: 'Publish a sharp 3-minute demo video where technical early adopters hang out',
        isActualOutcome: true,
        feedback:
          'Right call. Demonstrating the magic effortlessly beat expensive ads and filled the beta waitlist overnight.',
      },
      {
        id: 'raise',
        label: 'Raise a bigger ad budget to outspend competitors on search keywords',
        isActualOutcome: false,
        feedback:
          'Buying unprofitable keywords scales losses rather than uncovering organic distribution.',
      },
      {
        id: 'features',
        label: 'Delay launch a year to add enterprise compliance dashboards',
        isActualOutcome: false,
        feedback:
          'Enterprise layers fail if the core consumer sync habit isn’t proven first.',
      },
    ],
    relatedTrackNumber: 65,
    sources: [
      { label: 'YC Company Profile', url: 'https://www.ycombinator.com/companies/dropbox' },
      { label: 'Dropbox History Overview', url: 'https://en.wikipedia.org/wiki/Dropbox' },
    ],
  },
  {
    id: 'coinbase',
    company: 'Coinbase',
    founders: 'Brian Armstrong & Fred Ehrsam',
    yearSpan: '2012–Present',
    ycBatch: 'YC S12',
    outcome: 'success',
    backingLabel: 'Public · Nasdaq: COIN',
    headline: 'Making a complex frontier rail safe, regulated, and simple to trust',
    oneLineLesson: 'In emerging markets, compliance and calm UX often outperform raw feature bloat.',
    originalThesis:
      'Mainstream users needed a bank-connected, trustworthy way to buy and hold digital assets without wrestling with command lines or risky offshore venues.',
    turningPoint:
      'During multiple brutal market drawdowns where competitors collapsed or chased hype, Coinbase invested heavily in US licensing, security custody, and simple consumer onboarding.',
    outcomeSummary:
      'Survived cyclical crypto winters and became the first major crypto exchange listed directly on Nasdaq in April 2021.',
    takeaways: [
      'Treat regulatory rigor as a durable moat rather than a post-launch chore.',
      'Build cash reserves and disciplined burn so category winters knock out undisciplined rivals.',
      'Abstract intimidating technical jargon behind a clean, calm onboarding flow.',
    ],
    decisionPrompt:
      'A market downturn wipes out 70% of volume and rivals chase unregulated shortcuts. Where do you focus?',
    decisionOptions: [
      {
        id: 'shortcuts',
        label: 'Launch high-risk offshore products to chase short-term volume',
        isActualOutcome: false,
        feedback:
          'Short-term yield hacks erode trust and invite existential regulatory or custody failure.',
      },
      {
        id: 'trust',
        label: 'Double down on security, licensing, and straightforward bank onboarding',
        isActualOutcome: true,
        feedback:
          'Correct. Trust and regulatory durability compounded across every subsequent cycle.',
      },
      {
        id: 'pause',
        label: 'Stop shipping product until market hype returns',
        isActualOutcome: false,
        feedback:
          'Downturns are the best window to build core infrastructure with less noise.',
      },
    ],
    relatedTrackNumber: 45,
    sources: [
      { label: 'YC Company Profile', url: 'https://www.ycombinator.com/companies/coinbase' },
      { label: 'Coinbase History Overview', url: 'https://en.wikipedia.org/wiki/Coinbase' },
    ],
  },
  {
    id: 'quibi',
    company: 'Quibi',
    founders: 'Jeffrey Katzenberg & Meg Whitman',
    yearSpan: '2018–2020',
    outcome: 'failure',
    backingLabel: 'Shut down · ~$1.75B raised',
    headline: 'A blockbuster launch built without organic sharing or proven viewer habit',
    oneLineLesson: 'Capital cannot skip distribution validation—never block users from sharing your product.',
    originalThesis:
      'Sell paid mobile-only, Hollywood-budget episodes under 10 minutes long designed for commutes and waiting rooms.',
    turningPoint:
      'Quibi launched in April 2020 right as lockdowns eliminated commutes, lacked TV casting at launch, and intentionally blocked screenshots and shareable clips—preventing memes and word-of-mouth from spreading.',
    outcomeSummary:
      'Struggled to retain paid subscribers after initial free trials ended and shut down just six months after launching.',
    takeaways: [
      'Never spend heavily on supply before proving organic demand with a small, scrappy beta.',
      'Enable frictionless sharing so satisfied users market the product for you.',
      'Watch real usage behavior (TV screens, living rooms) rather than enforcing rigid founder rules.',
    ],
    decisionPrompt:
      'You have huge funding for a mobile video app launching during sudden stay-at-home shifts. What should you prioritize?',
    decisionOptions: [
      {
        id: 'lock',
        label: 'Keep it strictly mobile-only and disable screenshots to protect IP',
        isActualOutcome: true,
        feedback:
          'That is what Quibi did—and blocking sharing plus TV casting killed organic discovery and retention.',
      },
      {
        id: 'share',
        label: 'Ship TV casting and one-tap clip sharing so viewers spread hits free',
        isActualOutcome: false,
        feedback:
          'Strong instinct. Removing friction for sharing and viewing on bigger screens dramatically lowers acquisition cost.',
      },
      {
        id: 'more-ads',
        label: 'Double marketing spend on celebrity trailers without changing UX',
        isActualOutcome: false,
        feedback:
          'Paid awareness cannot rescue weak retention or missing distribution loops.',
      },
    ],
    relatedTrackNumber: 23,
    sources: [
      { label: 'Quibi Post-Mortem Overview', url: 'https://en.wikipedia.org/wiki/Quibi' },
    ],
  },
  {
    id: 'juicero',
    company: 'Juicero',
    founders: 'Doug Evans',
    yearSpan: '2013–2017',
    outcome: 'failure',
    backingLabel: 'Shut down · ~$120M raised',
    headline: 'Over-engineering a connected machine for a problem hands already solved',
    oneLineLesson: 'Solve a genuine bottleneck before building proprietary hardware locks.',
    originalThesis:
      'Make cold-pressed organic juice at home with zero mess using a Wi-Fi-connected countertop press and subscription produce packs.',
    turningPoint:
      'Reporters demonstrated in April 2017 that the subscription juice packets could simply be squeezed by hand into a glass—faster and cheaper than the $400 hardware machine.',
    outcomeSummary:
      'Public backlash collapsed hardware demand and consumer trust; Juicero suspended operations in September 2017.',
    takeaways: [
      'Always test the simplest manual workaround before spending millions on custom tooling.',
      'If customers only value the consumable, don’t force them to buy an expensive locked device.',
      'Stress-test your product’s honesty: would buyers feel delighted or tricked if a teardown went viral?',
    ],
    decisionPrompt:
      'Customers love your pre-prepped juice packs, but complain the custom press is expensive. What is the honest test?',
    decisionOptions: [
      {
        id: 'drm',
        label: 'Add stricter QR-code pack locking so only official machines press them',
        isActualOutcome: true,
        feedback:
          'Juicero doubled down on complexity and hardware lock-in—making the hand-squeeze viral reveal devastating.',
      },
      {
        id: 'packs',
        label: 'Sell hand-squeezable packs directly and drop the pricey hardware entirely',
        isActualOutcome: false,
        feedback:
          'Right move. Shipping the core value cheaply would have saved capital and matched real customer need.',
      },
      {
        id: 'wifi',
        label: 'Add a touchscreen and more Wi-Fi telemetry to justify the price',
        isActualOutcome: false,
        feedback:
          'Extra gadgets worsen unit economics without solving a real buyer problem.',
      },
    ],
    relatedTrackNumber: 3,
    sources: [
      { label: 'Juicero Case Overview', url: 'https://en.wikipedia.org/wiki/Juicero' },
    ],
  },
  {
    id: 'pebble',
    company: 'Pebble Technology',
    founders: 'Eric Migicovsky',
    yearSpan: '2012–2016',
    ycBatch: 'YC W11',
    outcome: 'failure',
    backingLabel: 'Assets sold to Fitbit (2016)',
    headline: 'Record crowdfunding love, undone by hardware margins and expansion',
    oneLineLesson: 'Revenue growth hides fragile margins in hardware—stay focused before expanding product lines.',
    originalThesis:
      'Build an approachable, long-battery e-paper smartwatch with an open developer ecosystem.',
    turningPoint:
      'Despite shattering Kickstarter records and shipping over a million watches, Pebble broadened its lineup and grew headcount rapidly while facing well-capitalized giants with deeper supply-chain leverage.',
    outcomeSummary:
      'Ran out of cash in late 2016, canceling unreleased devices and selling software/IP assets to Fitbit.',
    takeaways: [
      'Hardware working capital swings fast—protect gross margins and cash conversion religiously.',
      'Focus relentlessly on your core wedge rather than launching multiple SKUs too early.',
      'Pre-order spikes represent pent-up demand, not guaranteed recurring margin.',
    ],
    decisionPrompt:
      'You just had a massive pre-order launch, while a tech giant enters your category. What protects survival?',
    decisionOptions: [
      {
        id: 'expand',
        label: 'Hire aggressively and announce 3 new hardware lines simultaneously',
        isActualOutcome: true,
        feedback:
          'That over-extension squeezed Pebble’s cash reserves and diluted focus during a brutal competitive shift.',
      },
      {
        id: 'focus',
        label: 'Keep headcount lean, defend cash margins, and dominate your core niche',
        isActualOutcome: false,
        feedback:
          'Strong discipline. Focused niche profitability gives hardware startups leverage and runway.',
      },
      {
        id: 'discount',
        label: 'Slash retail prices below cost to match giant competitors',
        isActualOutcome: false,
        feedback:
          'A price war against a trillion-dollar balance sheet drains working capital rapidly.',
      },
    ],
    relatedTrackNumber: 49,
    sources: [
      { label: 'YC Company Profile', url: 'https://www.ycombinator.com/companies/pebble' },
      { label: 'Pebble History Overview', url: 'https://en.wikipedia.org/wiki/Pebble_(watch)' },
    ],
  },
  {
    id: 'webvan',
    company: 'Webvan',
    founders: 'Louis Borders',
    yearSpan: '1996–2001',
    outcome: 'failure',
    backingLabel: 'Bankrupt (2001) · Dot-com lesson',
    headline: 'Building national warehouses before proving local delivery unit economics',
    oneLineLesson: 'Prove profitable unit economics in one zip code before pouring concrete in ten cities.',
    originalThesis:
      'Promise 30-minute grocery deliveries straight to doorsteps using custom automated warehouses and owned delivery fleets.',
    turningPoint:
      'Backed by huge dot-com financing and a rapid IPO, Webvan committed to building massive automated distribution hubs across many cities before proving dense, repeatable profitability in its first market.',
    outcomeSummary:
      'Burned through capital servicing fixed warehouse overhead and low-margin orders, filing for bankruptcy in July 2001.',
    takeaways: [
      'Fixed-cost expansion magnifies losses if contribution margin per order is still negative.',
      'Use light asset partnerships to validate demand before buying trucks and warehouses.',
      'Unit economics that don’t work at neighborhood scale rarely fix themselves with more cities.',
    ],
    decisionPrompt:
      'Your first city shows thin delivery margins but investors urge fast national expansion. What do you do?',
    decisionOptions: [
      {
        id: 'build',
        label: 'Build massive automated warehouses in 10 new cities immediately',
        isActualOutcome: true,
        feedback:
          'Webvan chose speed over unit economics—locking in huge fixed overhead that eventually forced bankruptcy.',
      },
      {
        id: 'fix',
        label: 'Pause new cities until route density makes each order cash-positive',
        isActualOutcome: false,
        feedback:
          'Smart call. Turning one dense neighborhood profitable creates a repeatable blueprint for every next city.',
      },
      {
        id: 'free',
        label: 'Offer free delivery on tiny orders to accelerate top-line volume',
        isActualOutcome: false,
        feedback:
          'Subsidizing negative-margin orders simply converts revenue growth into faster cash burn.',
      },
    ],
    relatedTrackNumber: 62,
    sources: [
      { label: 'Webvan Case Overview', url: 'https://en.wikipedia.org/wiki/Webvan' },
    ],
  },
];

export function filterFounderStories(
  stories: FounderStory[],
  filter: StoryFilter,
  savedIds: string[]
): FounderStory[] {
  if (filter === 'all') return stories;
  if (filter === 'saved') return stories.filter((s) => savedIds.includes(s.id));
  if (filter === 'yc') return stories.filter((s) => Boolean(s.ycBatch));
  return stories.filter((s) => s.outcome === filter);
}

export function computeDecisionStats(
  stories: FounderStory[],
  answers: Record<string, string>
): { answered: number; matched: number; total: number; accuracyPct: number } {
  let answered = 0;
  let matched = 0;
  for (const s of stories) {
    const choiceId = answers[s.id];
    if (!choiceId) continue;
    const opt = s.decisionOptions.find((o) => o.id === choiceId);
    if (!opt) continue;
    answered += 1;
    if (opt.isActualOutcome) matched += 1;
  }
  const total = stories.length;
  const accuracyPct = answered === 0 ? 0 : Math.round((matched / answered) * 100);
  return { answered, matched, total, accuracyPct };
}
