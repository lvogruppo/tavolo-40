import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArchiveRestore, Award, Bell, ChevronLeft, Edit3, LogIn, Medal, Save, ShieldCheck, Trophy, UserRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { privateRulesCopy } from "@/lib/privateRulesLocale";

function Stat({ label, value }: { label: string; value: number | string }) {
  return <div className="profile-stat"><span>{label}</span><b>{value}</b></div>;
}

export default function Profile() {
  const { isAuthenticated, loading } = useAuth();
  const { locale, setLocale, copy } = useLocale();
  const p = copy.profile;
  const privateCopy = privateRulesCopy[locale];
  const [, setLocation] = useLocation();
  const overview = trpc.profile.me.useQuery(undefined, { enabled: isAuthenticated });
  const saveProfile = trpc.profile.update.useMutation({
    onSuccess: () => { setEditing(false); setSaveStatus("success"); overview.refetch(); },
    onError: () => setSaveStatus("error"),
  });
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");
  const [avatarKey, setAvatarKey] = useState<"jade" | "copper" | "plum" | "gold">("jade");
  const [editing, setEditing] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"success" | "error" | null>(null);
  const [restoreStatus, setRestoreStatus] = useState("");
  const restorePrivate = trpc.tables.restorePrivate.useMutation({ onSuccess: () => { setRestoreStatus(privateCopy.restored); overview.refetch(); }, onError: () => setRestoreStatus(p.saveError) });

  useEffect(() => {
    if (!overview.data) return;
    setNickname(overview.data.profile.nickname);
    setBio(overview.data.profile.bio ?? "");
    setAvatarKey((overview.data.profile.avatarKey as typeof avatarKey) || "jade");
    if (!overview.data.profile.onboardingCompleted) setEditing(true);
  }, [overview.data]);

  if (loading) return <main className="profile-loading">{p.loading}</main>;
  if (!isAuthenticated) {
    return <main className="profile-gate"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><div><UserRound size={34} /><p className="eyebrow"><span />{p.privateSeat}</p><h1>{p.gateTitleA}<br /><em>{p.gateTitleB}</em></h1><p>{p.gateCopy}</p><button onClick={startLogin}>{p.signIn} <LogIn size={17} /></button></div></main>;
  }
  if (overview.isLoading || !overview.data) return <main className="profile-loading">{p.preparing}</main>;

  const { profile, stats, achievements, history, archivedTables, notifications } = overview.data;
  const winRate = stats.gamesPlayed ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;
  const historyStatus = {
    it: { active: "In corso", finished: "Conclusa", abandoned: "Abbandonata", timed_out: "Scaduta" },
    en: { active: "In progress", finished: "Completed", abandoned: "Abandoned", timed_out: "Timed out" },
    es: { active: "En curso", finished: "Finalizada", abandoned: "Abandonada", timed_out: "Caducada" },
    pt: { active: "Em andamento", finished: "Concluída", abandoned: "Abandonada", timed_out: "Expirada" },
  }[locale];
  const a11y = {
    it: { nickname: "Nickname", bio: "Presentazione", selectAvatar: "Scegli avatar", jade: "Avatar giada", copper: "Avatar rame", plum: "Avatar prugna", gold: "Avatar oro" },
    en: { nickname: "Nickname", bio: "Introduction", selectAvatar: "Choose avatar", jade: "Jade avatar", copper: "Copper avatar", plum: "Plum avatar", gold: "Gold avatar" },
    es: { nickname: "Apodo", bio: "Presentación", selectAvatar: "Elige avatar", jade: "Avatar jade", copper: "Avatar cobre", plum: "Avatar ciruela", gold: "Avatar dorado" },
    pt: { nickname: "Apelido", bio: "Apresentação", selectAvatar: "Escolha o avatar", jade: "Avatar jade", copper: "Avatar cobre", plum: "Avatar ameixa", gold: "Avatar ouro" },
  }[locale];
  const submit = () => { setSaveStatus(null); saveProfile.mutate({ nickname, bio: bio || null, avatarKey, locale }); };

  return <main className="profile-page">
    <header className="profile-header">
      <Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link>
      <nav><Link href="/play">{copy.nav.play}</Link><Link href="/leaderboard">{copy.nav.leaderboard}</Link></nav>
    </header>

    <section className="profile-hero">
      <div className={`profile-monogram avatar-${profile.avatarKey}`}>{profile.nickname.slice(0, 1).toUpperCase()}</div>
      <div>
        <p className="eyebrow"><span />{profile.onboardingCompleted ? p.playerProfile : p.completeProfile} · {p.level} {stats.level}</p>
        {editing ? <input className="profile-name-input" value={nickname} onChange={event => setNickname(event.target.value)} maxLength={32} aria-label={a11y.nickname} /> : <h1>{profile.nickname}</h1>}
        <p>{editing ? <textarea value={bio} onChange={event => setBio(event.target.value)} maxLength={240} placeholder={p.bioPlaceholder} aria-label={a11y.bio} /> : (profile.bio || p.emptyBio)}</p>
      </div>
      <div className="profile-hero-actions">
        {editing ? <>
          <div className="avatar-picker" aria-label={a11y.selectAvatar}>
            <button className={avatarKey === "jade" ? "active jade" : "jade"} onClick={() => setAvatarKey("jade")} aria-label={a11y.jade}>A</button>
            <button className={avatarKey === "copper" ? "active copper" : "copper"} onClick={() => setAvatarKey("copper")} aria-label={a11y.copper}>A</button>
            <button className={avatarKey === "plum" ? "active plum" : "plum"} onClick={() => setAvatarKey("plum")} aria-label={a11y.plum}>A</button>
            <button className={avatarKey === "gold" ? "active gold" : "gold"} onClick={() => setAvatarKey("gold")} aria-label={a11y.gold}>A</button>
          </div>
          <select value={locale} onChange={event => setLocale(event.target.value as typeof locale)}>
            <option value="it">Italiano</option><option value="en">English</option><option value="es">Español</option><option value="pt">Português</option>
          </select>
          <button onClick={submit} disabled={saveProfile.isPending}><Save size={15} /> {p.save}</button>
        </> : <button onClick={() => setEditing(true)}><Edit3 size={15} /> {p.edit}</button>}
        {editing && profile.onboardingCompleted ? <button className="quiet-button" onClick={() => { setEditing(false); setSaveStatus(null); }}>{p.cancel}</button> : null}
        {saveStatus ? <p className="profile-save-status" role="status">{saveStatus === "success" ? p.saveSuccess : p.saveError}</p> : null}
      </div>
    </section>

    <section className="profile-content">
      <div className="stats-card"><div className="card-title"><Trophy size={19} /><div><span>{p.season}</span><h2>{p.atGlance}</h2></div></div><div className="stats-grid"><Stat label={p.gamesPlayed} value={stats.gamesPlayed} /><Stat label={p.wins} value={stats.wins} /><Stat label={p.winRate} value={`${winRate}%`} /><Stat label={p.totalPoints} value={stats.totalPoints.toLocaleString()} /><Stat label={p.bestScore} value={stats.bestScore} /><Stat label={p.currentStreak} value={stats.currentStreak} /></div></div>
      <div className="level-card"><div><span>{p.level} {stats.level}</span><h2>{p.tablePresence}</h2><p>{p.presenceCopy}</p></div><div className="level-ring"><b>{stats.experience}</b><small>XP</small></div></div>
      <div className="achievements-card"><div className="card-title"><Award size={19} /><div><span>{p.achievements}</span><h2>{p.yourBadges}</h2></div></div>{achievements.length ? <div className="achievement-list">{achievements.map(item => <div key={item.id}><Medal size={16} />{item.label}</div>)}</div> : <div className="empty-achievements"><ShieldCheck size={22} /><p>{p.emptyBadges}</p></div>}</div>
      <div className="history-card"><div className="card-title"><Trophy size={19} /><div><span>{p.history}</span><h2>{p.recentHands}</h2></div></div>{history.length ? <div className="history-list">{history.map(game => <div key={game.id}><span>{new Date(game.startedAt).toLocaleDateString(locale)}</span><b>{game.teamAScore} — {game.teamBScore}</b><small>{historyStatus[game.status]}</small></div>)}</div> : <div className="empty-history"><p>{p.emptyHistory}</p><button onClick={() => setLocation("/play")}>{p.practice}</button></div>}</div>
      <div className="archived-tables-card"><div className="card-title"><ArchiveRestore size={19} /><div><span>{privateCopy.archivedTables}</span><h2>{privateCopy.archivedTables}</h2></div></div>{archivedTables.length ? <div className="archived-tables-list">{archivedTables.map(table => { const rules = table.privateRules; return <article key={table.id}><div><b>{rules?.tableName ?? privateCopy.title}</b>{rules?.tableDescription ? <p>{rules.tableDescription}</p> : null}<small>{new Date(table.archivedAt).toLocaleDateString(locale)}</small></div><button type="button" onClick={() => { if (window.confirm(privateCopy.restoreWarning)) restorePrivate.mutate({ tableId: table.id }); }} disabled={restorePrivate.isPending}><ArchiveRestore size={15} />{privateCopy.restoreTable}</button></article>; })}</div> : <p className="archive-empty">{privateCopy.archiveEmpty}</p>}{restoreStatus ? <p className="profile-save-status" role="status">{restoreStatus}</p> : null}</div>
      <div className="table-notifications-card"><div className="card-title"><Bell size={19} /><div><span>{privateCopy.notifications}</span><h2>{privateCopy.notifications}</h2></div></div>{notifications.length ? <div className="table-notifications-list">{notifications.map(notification => <div key={notification.id}><Bell size={15} /><span>{notification.kind === "invite_invalidated" ? privateCopy.inviteInvalidated : privateCopy.tableRestored}</span><small>{new Date(notification.createdAt).toLocaleDateString(locale)}</small></div>)}</div> : <p className="archive-empty">—</p>}</div>
    </section>
  </main>;
}
