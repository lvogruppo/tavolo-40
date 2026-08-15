import { Link } from "wouter";
import { ChevronLeft, CircleCheck, Layers3, Sparkles } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

export default function Rules() {
  const { copy } = useLocale();
  const r = copy.rules;
  return <main className="rules-page"><header className="rules-header"><Link href="/" className="game-back"><ChevronLeft size={17} />Tavolo 40</Link><span>Classic Pairs · {r.reference}</span><Link href="/play" className="rules-play">{r.practice}</Link></header><section className="rules-hero"><p className="eyebrow"><span />{r.eyebrow}</p><h1>{r.titleA}<br /><em>{r.titleB}</em></h1><p>{r.intro}</p></section><section className="rules-grid">{r.sections.map((section, index) => <article key={section.title}><span>0{index + 1}</span><h2>{section.title}</h2><p>{section.copy}</p><CircleCheck size={17} /></article>)}</section><section className="rules-note"><div><Layers3 size={23} /><h2>{r.noteTitle}</h2></div><p>{r.noteCopy}</p><Link href="/play">{r.noteCta} <Sparkles size={16} /></Link></section></main>;
}
