import { useAuth } from "@/_core/hooks/useAuth";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocale } from "@/contexts/LocaleContext";
import { startLogin } from "@/const";
import { ArrowDownRight, ArrowUpRight, Bot, ChevronRight, CircleDot, Crown, LockKeyhole, MessageCircleMore, Sparkles, Swords, UsersRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { previewCopy } from "@/lib/previewLocale";

const visualTarget = "/manus-storage/tavolo40-game-visual-target_bc8704ea.png";

function PlayingCard({ label, suit, tone = "dark" }: { label: string; suit: string; tone?: "dark" | "red" }) {
  return <div className={`playing-card ${tone === "red" ? "playing-card-red" : ""}`}><span>{label}</span><small>{suit}</small></div>;
}

function CardPile({ cards, className = "" }: { cards: { label: string; suit: string; tone?: "dark" | "red" }[]; className?: string }) {
  return <div className={`card-pile ${className}`}>{cards.map((card, index) => <div key={`${card.label}-${index}`} style={{ transform: `translate(${index * 9}px, ${index * -2}px) rotate(${(index - 1) * 2}deg)` }}><PlayingCard {...card} /></div>)}</div>;
}

export default function Home() {
  const { copy, locale } = useLocale();
  const preview = previewCopy[locale];
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();
  const overview = trpc.profile.me.useQuery(undefined, { enabled: isAuthenticated });

  useEffect(() => { if (overview.data && !overview.data.profile.onboardingCompleted) setLocation("/profile"); }, [overview.data, setLocation]);

  const enterPlay = () => isAuthenticated ? setLocation("/play") : startLogin();
  const openRules = () => setLocation("/rules");

  return (
    <div className="site-shell">
      <header className="topbar">
        <Link href="/" className="brand" aria-label={copy.home.brandHome}><span className="brand-mark"><i /><i /><i /></span><span>TAVOLO <b>40</b></span></Link>
        <nav className="desktop-nav" aria-label={copy.home.mainNavigation}>
          <Link href="/lobby">{copy.nav.play}</Link><Link href="/community">{copy.nav.community}</Link><Link href="/community">{copy.nav.clubs}</Link><Link href="/community">{copy.nav.events}</Link>
        </nav>
        <div className="header-actions">
          <LanguageSwitcher />
          {isAuthenticated ? <button className="signin-button" onClick={() => setLocation("/profile")}>{copy.auth.greeting}, {user?.name?.split(" ")[0] ?? copy.nav.profile}</button> : <button className="signin-button" onClick={startLogin}>{copy.auth.signIn}</button>}
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow"><span />{copy.hero.eyebrow}</p>
            <h1>{copy.hero.titleA}<br /><em>{copy.hero.titleB}</em></h1>
            <p className="hero-description">{copy.hero.copy}</p>
            <div className="hero-actions">
              <button className="primary-cta" onClick={enterPlay}>{isAuthenticated ? copy.hero.primary : copy.auth.register}<ArrowUpRight size={18} /></button>
              <button className="text-cta" onClick={isAuthenticated ? openRules : startLogin}>{isAuthenticated ? copy.hero.secondary : copy.auth.signIn}<ChevronRight size={17} /></button>
            </div>
            <p className="hero-note"><CircleDot size={13} />{copy.hero.note}</p>
          </div>
          <div className="hero-art" aria-label={copy.home.tablePreview}>
            <div className="hero-orbit hero-orbit-a" /><div className="hero-orbit hero-orbit-b" />
            <img src={visualTarget} alt={copy.home.tablePreview} />
            <div className="hero-art-overlay"><span>Classic Pairs</span><span>02:18</span></div>
            <div className="hero-notification"><span className="notification-dot" /><p><b>{copy.board.turn}</b><br />{copy.home.eastSeat} · 00:24</p></div>
          </div>
          <a href="#experience" className="scroll-cue" aria-label={copy.home.scrollDiscover}><span>{copy.home.scrollDiscover}</span><ArrowDownRight size={17} /></a>
        </section>

        <section id="experience" className="experience-section">
          <div className="section-heading"><p className="eyebrow"><span />{copy.features.kicker}</p><h2>{copy.features.title}</h2><p>{copy.features.copy}</p></div>
          <div className="feature-grid">
            <article className="feature-card feature-card-large"><span className="feature-index">01</span><div className="icon-surface"><Bot size={23} /></div><h3>{copy.features.aiTitle}</h3><p>{copy.features.aiCopy}</p><button onClick={enterPlay} aria-label={copy.features.aiTitle}><ArrowUpRight size={19} /></button></article>
            <article className="feature-card feature-card-dark"><span className="feature-index">02</span><div className="icon-surface"><Swords size={23} /></div><h3>{copy.features.liveTitle}</h3><p>{copy.features.liveCopy}</p><button onClick={enterPlay} aria-label={copy.features.liveTitle}><ArrowUpRight size={19} /></button></article>
            <article id="clubs" className="feature-card"><span className="feature-index">03</span><div className="icon-surface"><UsersRound size={23} /></div><h3>{copy.features.clubTitle}</h3><p>{copy.features.clubCopy}</p><button onClick={enterPlay} aria-label={copy.features.clubTitle}><ArrowUpRight size={19} /></button></article>
            <article id="events" className="feature-card feature-card-accent"><span className="feature-index">04</span><div className="icon-surface"><Crown size={23} /></div><h3>{copy.features.eventTitle}</h3><p>{copy.features.eventCopy}</p><button onClick={enterPlay} aria-label={copy.features.eventTitle}><ArrowUpRight size={19} /></button></article>
          </div>
        </section>

        <section id="community" className="board-section">
          <div className="board-intro"><p className="eyebrow"><span />{copy.board.label}</p><h2>{copy.home.boardTitleA}<br /><em>{copy.home.boardTitleB}</em></h2><p>{copy.home.boardCopy}</p><div className="trust-line"><LockKeyhole size={15} /> {copy.home.trustLine}</div></div>
          <div className="digital-board">
            <div className="board-topline"><span>{copy.board.melds}</span><span className="live-dot">{copy.home.live}</span></div>
            <div className="opponents"><div className="opponent"><span className="avatar-ring">N</span><span>{preview.north}</span><div className="mini-cards">▰ ▰ ▰ ▰</div></div><div className="opponent"><span className="avatar-ring avatar-coral">E</span><span>{preview.east}</span><div className="mini-cards">▰ ▰ ▰ ▰</div></div></div>
            <div className="meld-area"><CardPile cards={[{ label: "7", suit: "♣" }, { label: "8", suit: "♣" }, { label: "9", suit: "♣" }, { label: "10", suit: "♣" }]} /><CardPile cards={[{ label: "K", suit: "♦", tone: "red" }, { label: "K", suit: "♥", tone: "red" }, { label: "K", suit: "♠" }]} className="meld-offset" /></div>
            <div className="board-piles"><div className="draw-stack"><div className="card-back" /><span>{copy.board.pile}</span></div><div className="discard-stack"><PlayingCard label="Q" suit="♥" tone="red" /><span>{copy.board.discard}</span></div><div className="reserve-stack"><div className="card-back reserve-back" /><span>{copy.board.reserve}</span></div></div>
            <div className="turn-chip"><span className="pulse" />{copy.board.turn}<b>00:24</b></div>
            <div className="player-hand"><span className="hand-caption">{copy.board.hand}</span><div className="hand-cards"><PlayingCard label="3" suit="♠" /><PlayingCard label="5" suit="♦" tone="red" /><PlayingCard label="6" suit="♦" tone="red" /><PlayingCard label="9" suit="♥" tone="red" /><PlayingCard label="A" suit="♣" /><PlayingCard label="2" suit="♣" /><PlayingCard label="J" suit="♠" /></div></div>
            <div className="chat-preview"><MessageCircleMore size={15} /><span>{copy.board.chat}</span><b>2</b></div>
          </div>
        </section>

        <section className="rhythm-section"><div className="rhythm-visual"><div className="brass-disc"><Sparkles size={42} /></div><div className="rhythm-card rhythm-card-one">01</div><div className="rhythm-card rhythm-card-two">40</div></div><div className="rhythm-copy"><p className="eyebrow"><span />{copy.rhythm.label}</p><h2>{copy.rhythm.title}</h2><p>{copy.rhythm.copy}</p><ol><li><span>01</span>{copy.rhythm.stepOne}</li><li><span>02</span>{copy.rhythm.stepTwo}</li><li><span>03</span>{copy.rhythm.stepThree}</li></ol><button className="outline-cta" onClick={enterPlay}>{copy.auth.join}<ArrowUpRight size={18} /></button></div></section>
      </main>

      <footer><div className="brand footer-brand"><span className="brand-mark"><i /><i /><i /></span><span>TAVOLO <b>40</b></span></div><p>{copy.footer.imprint}</p><div><button onClick={() => setLocation("/rules")}>{copy.footer.rules}</button><button type="button">{copy.footer.privacy}</button></div></footer>
    </div>
  );
}
