import { FormEvent, useState } from "react";
import { Brackets, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { communityCopy } from "@/lib/communityLocale";

type TournamentSummary = { id: string; status: string; organizerUserId: number };

const bracketLabels = {
  it: { round: "Turno", match: "Match", ready: "Pronto", bye: "Bye", finished: "Concluso", pending: "In attesa" },
  en: { round: "Round", match: "Match", ready: "Ready", bye: "Bye", finished: "Finished", pending: "Pending" },
  es: { round: "Ronda", match: "Partido", ready: "Listo", bye: "Libre", finished: "Finalizado", pending: "Pendiente" },
  pt: { round: "Rodada", match: "Partida", ready: "Pronto", bye: "Folga", finished: "Concluído", pending: "Pendente" },
} as const;

export function TournamentActions({ tournament }: { tournament: TournamentSummary }) {
  const { isAuthenticated, user } = useAuth();
  const { locale } = useLocale();
  const copy = communityCopy[locale];
  const labels = bracketLabels[locale];
  const actionFailed = { it: "L’azione non è stata completata.", en: "The action could not be completed.", es: "No se pudo completar la acción.", pt: "Não foi possível concluir a ação." }[locale];
  const [teamName, setTeamName] = useState("");
  const [showBracket, setShowBracket] = useState(false);
  const [notice, setNotice] = useState("");
  const bracket = trpc.tournaments.bracket.useQuery({ tournamentId: tournament.id }, { enabled: showBracket, refetchInterval: showBracket ? 5000 : false });
  const register = trpc.tournaments.register.useMutation({ onSuccess: () => { setTeamName(""); setNotice(copy.registered); }, onError: () => setNotice(actionFailed) });
  const generate = trpc.tournaments.generateBracket.useMutation({ onSuccess: () => { setShowBracket(true); bracket.refetch(); setNotice(copy.bracketGenerated); }, onError: () => setNotice(actionFailed) });
  const report = trpc.tournaments.reportMatch.useMutation({ onSuccess: () => { bracket.refetch(); setNotice(copy.bracketGenerated); }, onError: () => setNotice(actionFailed) });
  const submit = (event: FormEvent) => { event.preventDefault(); if (!isAuthenticated) return startLogin(); if (teamName.trim()) register.mutate({ tournamentId: tournament.id, teamName: teamName.trim() }); };
  const canGenerate = isAuthenticated && user?.id === tournament.organizerUserId;
  const status = (value: string) => value === "ready" ? labels.ready : value === "bye" ? labels.bye : value === "finished" ? labels.finished : labels.pending;

  return <div className="tournament-actions">
    <div className="tournament-action-row">
      {tournament.status === "registration" ? <form onSubmit={submit}><input required minLength={3} maxLength={64} value={teamName} onChange={event => setTeamName(event.target.value)} placeholder={copy.teamName} /><button disabled={register.isPending}><UsersRound size={14} />{copy.register}</button></form> : null}
      <button className="quiet-button" onClick={() => setShowBracket(value => !value)}><Brackets size={14} />{showBracket ? copy.hideBracket : copy.viewBracket}</button>
      {tournament.status === "registration" && canGenerate ? <button className="quiet-button" disabled={generate.isPending} onClick={() => generate.mutate({ tournamentId: tournament.id })}>{copy.generateBracket}</button> : null}
    </div>
    {notice ? <p className="tournament-notice" role="status">{notice}</p> : null}
    {showBracket ? <div className="bracket-list">{bracket.data?.length ? bracket.data.map(match => <div className="bracket-match" key={match.id}><span>{labels.round} {match.roundNumber} · {labels.match} {match.slotNumber}</span><b>{match.participantAName ?? (match.status === "bye" ? copy.bye : copy.tbd)}</b><b>{match.participantBName ?? copy.tbd}</b><small>{status(match.status)}</small>{canGenerate && match.status === "ready" ? <div className="bracket-result-actions"><button disabled={report.isPending} onClick={() => match.participantAId && report.mutate({ matchId: match.id, winnerParticipantId: match.participantAId })}>{match.participantAName}</button><button disabled={report.isPending} onClick={() => match.participantBId && report.mutate({ matchId: match.id, winnerParticipantId: match.participantBId })}>{match.participantBName}</button></div> : null}</div>) : <p>{copy.noBracket}</p>}</div> : null}
  </div>;
}
