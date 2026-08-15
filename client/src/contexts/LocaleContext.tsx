import { createContext, useContext, useEffect, useMemo, useState } from "react";

export const supportedLocales = ["it", "en", "es", "pt"] as const;
export type Locale = (typeof supportedLocales)[number];

type Dictionary = {
  nav: { play: string; community: string; clubs: string; events: string; rules: string; profile: string };
  auth: { signIn: string; register: string; join: string; greeting: string };
  hero: { eyebrow: string; titleA: string; titleB: string; copy: string; primary: string; secondary: string; note: string };
  features: { kicker: string; title: string; copy: string; aiTitle: string; aiCopy: string; liveTitle: string; liveCopy: string; clubTitle: string; clubCopy: string; eventTitle: string; eventCopy: string };
  board: { label: string; turn: string; hand: string; pile: string; melds: string; reserve: string; chat: string };
  rhythm: { label: string; title: string; copy: string; stepOne: string; stepTwo: string; stepThree: string };
  footer: { imprint: string; privacy: string; rules: string; language: string };
};

const dictionaries: Record<Locale, Dictionary> = {
  it: {
    nav: { play: "Gioca", community: "Community", clubs: "Club", events: "Tornei", rules: "Regole", profile: "Profilo" },
    auth: { signIn: "Accedi", register: "Registrati", join: "Crea il tuo tavolo", greeting: "Bentornato" },
    hero: { eyebrow: "BURRACO, RIVISTO CON CURA", titleA: "Il tavolo", titleB: "è pronto.", copy: "Una nuova casa internazionale per il Burraco: strategie limpide, conversazioni leggere e partite progettate per essere vissute insieme.", primary: "Inizia a giocare", secondary: "Esplora le regole", note: "Classic Pairs · 2 contro 2 · IT / EN / ES / PT" },
    features: { kicker: "UNA PIATTAFORMA, QUATTRO MODI DI VIVERE IL GIOCO", title: "Dalla prima carta all’ultima mano.", copy: "Ogni area è pensata per rendere il gioco più chiaro, sociale e vicino a te—senza rumore superfluo.", aiTitle: "Allenati quando vuoi", aiCopy: "Partite contro l’IA per sperimentare, ripassare le regole e perfezionare ogni scelta.", liveTitle: "Tavoli che si incontrano", liveCopy: "Matchmaking 2v2, inviti con link e un tavolo condiviso che segue ogni turno in tempo reale.", clubTitle: "Trova la tua cerchia", clubCopy: "Crea un Club, coltiva la tua classifica e trasforma le sfide tra amici in una storia comune.", eventTitle: "Gioca il tuo momento", eventCopy: "Tornei a eliminazione diretta, bracket leggibili e appuntamenti pensati per riunire la community." },
    board: { label: "ANTEPRIMA DEL TAVOLO", turn: "Il tuo turno", hand: "La tua mano", pile: "Tallone", melds: "Giochi della coppia", reserve: "Pozzetto", chat: "Chat di tavolo" },
    rhythm: { label: "IL RITMO DEL GIOCO", title: "Pensa. Componi. Condividi.", copy: "Tavolo 40 traduce ogni fase della partita in gesti naturali, dal primo pescaggio al conteggio finale.", stepOne: "Scegli il tavolo", stepTwo: "Costruisci il tuo gioco", stepThree: "Celebra la partita" },
    footer: { imprint: "Tavolo 40 · un progetto di gioco originale", privacy: "Privacy", rules: "Regole Classic Pairs", language: "Lingua" },
  },
  en: {
    nav: { play: "Play", community: "Community", clubs: "Clubs", events: "Tournaments", rules: "Rules", profile: "Profile" },
    auth: { signIn: "Sign in", register: "Create account", join: "Create your table", greeting: "Welcome back" },
    hero: { eyebrow: "BURRACO, THOUGHTFULLY REFRAMED", titleA: "The table", titleB: "is set.", copy: "A new international home for Burraco: clear strategy, easy conversation, and games designed to be enjoyed together.", primary: "Start playing", secondary: "Explore the rules", note: "Classic Pairs · 2 versus 2 · IT / EN / ES / PT" },
    features: { kicker: "ONE PLATFORM, FOUR WAYS TO PLAY", title: "From the first card to the final hand.", copy: "Every space is designed to make the game clearer, more social, and closer to you—with no unnecessary noise.", aiTitle: "Practice anytime", aiCopy: "Play against AI to experiment, revisit the rules, and sharpen every decision.", liveTitle: "Tables that connect", liveCopy: "2v2 matchmaking, shareable invites, and a shared table that follows every turn in real time.", clubTitle: "Find your circle", clubCopy: "Create a Club, grow your ranking, and turn friendly challenges into a shared story.", eventTitle: "Play your moment", eventCopy: "Single-elimination tournaments, readable brackets, and events designed to bring the community together." },
    board: { label: "TABLE PREVIEW", turn: "Your turn", hand: "Your hand", pile: "Draw pile", melds: "Team melds", reserve: "Reserve", chat: "Table chat" },
    rhythm: { label: "THE RHYTHM OF PLAY", title: "Think. Build. Belong.", copy: "Tavolo 40 turns every phase of a game into natural gestures, from the first draw to the final score.", stepOne: "Choose a table", stepTwo: "Build your play", stepThree: "Celebrate the game" },
    footer: { imprint: "Tavolo 40 · an original game project", privacy: "Privacy", rules: "Classic Pairs rules", language: "Language" },
  },
  es: {
    nav: { play: "Jugar", community: "Comunidad", clubs: "Clubes", events: "Torneos", rules: "Reglas", profile: "Perfil" },
    auth: { signIn: "Acceder", register: "Crear cuenta", join: "Crea tu mesa", greeting: "Qué bueno verte" },
    hero: { eyebrow: "BURRACO, REIMAGINADO CON CUIDADO", titleA: "La mesa", titleB: "está lista.", copy: "Un nuevo hogar internacional para el Burraco: estrategia clara, conversación ligera y partidas creadas para disfrutarlas juntos.", primary: "Empezar a jugar", secondary: "Explorar las reglas", note: "Classic Pairs · 2 contra 2 · IT / EN / ES / PT" },
    features: { kicker: "UNA PLATAFORMA, CUATRO FORMAS DE JUGAR", title: "De la primera carta a la última mano.", copy: "Cada espacio está pensado para hacer el juego más claro, social y cercano—sin ruido innecesario.", aiTitle: "Entrena cuando quieras", aiCopy: "Partidas contra IA para probar, repasar las reglas y mejorar cada decisión.", liveTitle: "Mesas que se encuentran", liveCopy: "Matchmaking 2v2, invitaciones compartibles y una mesa que sigue cada turno en tiempo real.", clubTitle: "Encuentra tu círculo", clubCopy: "Crea un Club, haz crecer tu clasificación y transforma los retos entre amigos en una historia común.", eventTitle: "Juega tu momento", eventCopy: "Torneos de eliminación directa, brackets claros y eventos pensados para reunir a la comunidad." },
    board: { label: "VISTA PREVIA DE LA MESA", turn: "Tu turno", hand: "Tu mano", pile: "Mazo", melds: "Jugadas de la pareja", reserve: "Pozo", chat: "Chat de mesa" },
    rhythm: { label: "EL RITMO DEL JUEGO", title: "Piensa. Combina. Comparte.", copy: "Tavolo 40 transforma cada fase en gestos naturales, desde el primer robo hasta la puntuación final.", stepOne: "Elige una mesa", stepTwo: "Construye tu juego", stepThree: "Celebra la partida" },
    footer: { imprint: "Tavolo 40 · un proyecto de juego original", privacy: "Privacidad", rules: "Reglas Classic Pairs", language: "Idioma" },
  },
  pt: {
    nav: { play: "Jogar", community: "Comunidade", clubs: "Clubes", events: "Torneios", rules: "Regras", profile: "Perfil" },
    auth: { signIn: "Entrar", register: "Criar conta", join: "Crie sua mesa", greeting: "Bom ter você aqui" },
    hero: { eyebrow: "BURRACO, REIMAGINADO COM CUIDADO", titleA: "A mesa", titleB: "está posta.", copy: "Uma nova casa internacional para o Burraco: estratégia clara, conversa leve e partidas feitas para serem vividas em conjunto.", primary: "Começar a jogar", secondary: "Explorar as regras", note: "Classic Pairs · 2 contra 2 · IT / EN / ES / PT" },
    features: { kicker: "UMA PLATAFORMA, QUATRO JEITOS DE JOGAR", title: "Da primeira carta à última mão.", copy: "Cada espaço foi pensado para tornar o jogo mais claro, social e próximo de você—sem ruído desnecessário.", aiTitle: "Treine quando quiser", aiCopy: "Partidas contra IA para experimentar, revisar as regras e aprimorar cada decisão.", liveTitle: "Mesas que se conectam", liveCopy: "Matchmaking 2v2, convites compartilháveis e uma mesa que acompanha cada turno em tempo real.", clubTitle: "Encontre seu círculo", clubCopy: "Crie um Clube, desenvolva sua classificação e transforme desafios entre amigos em uma história em comum.", eventTitle: "Jogue seu momento", eventCopy: "Torneios eliminatórios, chaves claras e eventos pensados para reunir a comunidade." },
    board: { label: "PRÉVIA DA MESA", turn: "Sua vez", hand: "Sua mão", pile: "Monte", melds: "Jogos da dupla", reserve: "Morto", chat: "Chat da mesa" },
    rhythm: { label: "O RITMO DO JOGO", title: "Pense. Combine. Compartilhe.", copy: "Tavolo 40 traduz cada fase da partida em gestos naturais, da primeira compra à pontuação final.", stepOne: "Escolha uma mesa", stepTwo: "Construa seu jogo", stepThree: "Celebre a partida" },
    footer: { imprint: "Tavolo 40 · um projeto de jogo original", privacy: "Privacidade", rules: "Regras Classic Pairs", language: "Idioma" },
  },
};

type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; copy: Dictionary };
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    const stored = window.localStorage.getItem("tavolo40-locale");
    return supportedLocales.includes(stored as Locale) ? (stored as Locale) : "it";
  });

  useEffect(() => {
    window.localStorage.setItem("tavolo40-locale", locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, copy: dictionaries[locale] }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used inside LocaleProvider");
  return context;
}
