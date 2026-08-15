import { Link } from "wouter";
import { ChevronLeft, CircleCheck, Layers3, Sparkles } from "lucide-react";

const sections = [
  { title: "The table", copy: "Classic Pairs uses 108 cards: two standard French decks and four jokers. Four players form two partnerships; every player begins with 11 cards, while two 11-card reserves wait at the table." },
  { title: "Your turn", copy: "Draw one card from the stock or take the entire discard pile. Then open a valid meld or add to your partnership’s melds. Finish your turn by discarding one card." },
  { title: "Melds and wild cards", copy: "Open runs in a single suit or sets of the same rank, each with at least three cards. Jokers and twos may act as wild cards; a wild card makes the meld dirty unless a same-suit two is used naturally before the three." },
  { title: "Reserve and closing", copy: "When a partnership has played all cards from a hand, it takes a reserve. To close, the partnership must have taken a reserve, completed at least one seven-card burraco, and finish with a non-wild discard." },
  { title: "Scoring", copy: "Clean burraco +200, dirty burraco +100 and close +100. Melded cards score positively; cards left in hand are negative. A partnership that does not take a reserve receives a −100 penalty." },
];

export default function Rules() {
  return <main className="rules-page"><header className="rules-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><span>Classic Pairs · Rules reference</span><Link href="/play" className="rules-play">Practice now</Link></header><section className="rules-hero"><p className="eyebrow"><span />THE TABLE AGREEMENT</p><h1>Clear rules make<br /><em>good company.</em></h1><p>Classic Pairs is the documented 2v2 Burraco variant used at Tavolo 40. The game engine follows these rules before a move is accepted.</p></section><section className="rules-grid">{sections.map((section, index) => <article key={section.title}><span>0{index + 1}</span><h2>{section.title}</h2><p>{section.copy}</p><CircleCheck size={17} /></article>)}</section><section className="rules-note"><div><Layers3 size={23} /><h2>Rules you can see.</h2></div><p>The table indicates the active phase, checks a chosen meld before it is opened, and makes the score logic traceable at the end of the hand. Regional variants may be added as clearly named modes in a future release.</p><Link href="/play">Open a practice table <Sparkles size={16} /></Link></section></main>;
}

