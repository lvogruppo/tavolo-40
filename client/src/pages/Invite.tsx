import { Link, useLocation, useRoute } from "wouter";
import { ChevronLeft, Link2, LogIn, UsersRound } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocale } from "@/contexts/LocaleContext";
import { inviteCopy } from "@/lib/inviteLocale";
import { privateRulesCopy, privateRuleSummary } from "@/lib/privateRulesLocale";

export default function Invite() {
  const [, params] = useRoute("/invite/:token");
  const token = params?.token ?? "";
  const { isAuthenticated } = useAuth();
  const { locale } = useLocale();
  const copy = inviteCopy[locale];
  const rulesCopy = privateRulesCopy[locale];
  const [, setLocation] = useLocation();
  const invite = trpc.tables.invite.useQuery({ token }, { enabled: Boolean(token) });
  const join = trpc.tables.join.useMutation({ onSuccess: result => setLocation(`/table/${result.tableId}`) });
  return <main className="invite-page"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><div className="invite-card"><Link2 size={28} /><p className="eyebrow"><span />{copy.eyebrow}</p>{invite.isLoading ? <><h1>{copy.checkingA}<br /><em>{copy.checkingB}</em></h1><p>{copy.checkingCopy}</p></> : invite.data ? <><h1>{invite.data.privateRules?.tableName ?? `${copy.savedA} ${copy.savedB}`}</h1>{invite.data.privateRules?.tableDescription ? <p>{invite.data.privateRules.tableDescription}</p> : <p>{copy.savedCopy}</p>}{invite.data.privateRules ? <div className="invite-rules"><b>{rulesCopy.title}</b><ul>{privateRuleSummary(invite.data.privateRules, locale).map(rule => <li key={rule}>{rule}</li>)}</ul></div> : null}{isAuthenticated ? <button onClick={() => join.mutate({ tableId: invite.data!.id, invitationToken: token })} disabled={join.isPending}><UsersRound size={17} />{join.isSuccess ? copy.confirmed : copy.join}</button> : <button onClick={startLogin}><LogIn size={17} />{copy.signIn}</button>}</> : <><h1>{copy.expiredA}<br /><em>{copy.expiredB}</em></h1><p>{copy.expiredCopy}</p><Link href="/lobby">{copy.browse}</Link></>}</div></main>;
}
