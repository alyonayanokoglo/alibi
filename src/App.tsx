import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ───────────────────────────────────────────────────────────
type Phase =
  | "welcome"
  | "players"
  | "pair-reveal"
  | "alibi-prep"
  | "interrogation-intro"
  | "interrogation"
  | "verdict"
  | "result";

interface GameState {
  phase: Phase;
  players: string[];
  suspects: [string, string] | null;
  detectives: string[];
  currentSuspectIdx: number;
  alibiFound: boolean | null;
  roundNumber: number;
  assignedLocation: LocationData | null;
  usedSuspects: string[];
  usedLocations: string[];
}

interface LocationData {
  name: string;
  icon: string;
  details: string;
  questions: string[];
}

// ─── Data ────────────────────────────────────────────────────────────
const LOCATIONS: LocationData[] = [
  {
    name: "Офис Совкомбанка",
    icon: "🏦",
    details: "Новосибирский офис, рабочий вечер, переговорка",
    questions: [
      "На каком этаже вы были?",
      "В какой переговорке сидели? Как она называлась?",
      "Кто ещё был в офисе в это время?",
      "Работал ли кондиционер?",
      "Что вы пили — кофе из автомата или чай?",
      "Какой пароль от Wi-Fi в офисе?",
      "Какой был повод задержаться допоздна?",
      "Заказывали ли доставку еды в офис? Откуда?",
      "Какой вид из окна переговорки?",
      "Был ли охранник на входе? Как его зовут?",
      "Печатали ли вы что-то на принтере?",
      "Во сколько сработала сигнализация / закрылись двери?",
      "Какой компьютер стоял на столе — ноутбук или моноблок?",
      "Была ли маркерная доска? Что на ней было нарисовано?",
      "Кто последним ушёл из офиса?",
    ],
  },
  {
    name: "Бани «Паровозов»",
    icon: "🧖‍♂️",
    details: "Новосибирск, парная на дровах, купель, зона отдыха",
    questions: [
      "Какую парную вы выбрали — русскую или финскую?",
      "Какая температура была в парной?",
      "Ныряли ли вы в купель? Какая там вода — ледяная?",
      "Был ли веник? Из чего — берёза или дуб?",
      "Что вы заказывали из еды в зоне отдыха?",
      "Какой чай вам подавали?",
      "Сколько заходов в парную вы сделали?",
      "Были ли другие посетители? Сколько?",
      "Какого цвета были простыни / полотенца?",
      "Была ли музыка в зоне отдыха?",
      "Как выглядел банщик?",
      "Сколько стоила аренда и на сколько часов?",
      "Были ли шапки для бани? Какие?",
      "Какая была подсветка в парной?",
      "Был ли телевизор в зоне отдыха? Что показывали?",
    ],
  },
  {
    name: "Бильярд «Централ»",
    icon: "🎱",
    details: "Новосибирск, русский бильярд, приглушённый свет, бар",
    questions: [
      "На каком столе вы играли — номер?",
      "Кто выиграл больше партий?",
      "Во что играли — русский бильярд или пул?",
      "Какой кий вы взяли — свой или прокатный?",
      "Что заказывали в баре?",
      "Какой шар забили первым?",
      "Были ли сложные удары — какие?",
      "Какая музыка играла в зале?",
      "Кто был за соседним столом?",
      "Сколько стоил час игры?",
      "Какой свет был над вашим столом — цвет абажура?",
      "Были ли телевизоры? Что показывали?",
      "Сколько партий вы сыграли?",
      "Был ли мел для кия? Какого цвета?",
      "Кто из вас разбивал первым?",
    ],
  },
  {
    name: "Клуб настольных игр «Башня»",
    icon: "🎲",
    details: "Новосибирск, настолки, уютная атмосфера, чай и снэки",
    questions: [
      "В какую игру вы играли?",
      "Кто победил?",
      "Сколько человек играло за столом?",
      "Объясняли ли вам правила? Кто?",
      "Какой чай или напиток вы заказывали?",
      "Были ли снэки? Какие?",
      "На каком этаже / в каком зале вы сидели?",
      "Какого цвета были фишки у каждого?",
      "Сколько партий вы успели сыграть?",
      "Какие ещё игры стояли на полке рядом?",
      "Был ли кто-то шумный за соседним столом?",
      "Сколько стоило посещение?",
      "Была ли очередь на какую-то игру?",
      "Как звали администратора?",
      "Были ли в клубе подушки или пуфики?",
    ],
  },
  {
    name: "Вкусно и точка",
    icon: "🍔",
    details: "Новосибирск, фастфуд, поздний перекус",
    questions: [
      "В какой именно «Вкусно и точка» вы были — на какой улице?",
      "Что вы заказывали — назовите точно?",
      "Какой соус брали?",
      "Был ли заказ через кассу или терминал?",
      "Какой номер был у вашего заказа?",
      "Ели на месте или брали с собой?",
      "Какой напиток заказывали?",
      "Был ли свободный столик? Где сели?",
      "Была ли очередь? Сколько ждали?",
      "Работал ли туалет?",
      "Какая музыка играла в зале?",
      "Сколько вышел общий чек?",
      "Был ли Хэппи Мил или десерт?",
      "Какой поднос вам дали — цвет?",
      "Были ли дети в ресторане?",
    ],
  },
  {
    name: "НОВАТ — Театр оперы и балета",
    icon: "🎭",
    details: "Новосибирск, грандиозное здание, вечерний спектакль",
    questions: [
      "Какой спектакль вы смотрели?",
      "Какие у вас были места — партер, балкон, ложа?",
      "Какой ряд и место?",
      "Был ли антракт? Ходили ли в буфет?",
      "Что продавали в буфете? Что вы брали?",
      "Какого цвета был занавес?",
      "Кто играл главную роль?",
      "Во сколько начался и закончился спектакль?",
      "Покупали ли программку?",
      "Как вы были одеты — был ли дресс-код?",
      "Какое впечатление произвёл зал изнутри?",
      "Как добирались до НОВАТа — на чём?",
      "Была ли гардеробная? Какой номерок?",
      "Видели ли вы люстру в зале? Опишите её.",
      "Были ли цветы у сцены?",
    ],
  },
  {
    name: "Студия керамики",
    icon: "🏺",
    details: "Новосибирск, гончарный круг, лепка, глазурь",
    questions: [
      "Что вы лепили — чашку, тарелку, вазу?",
      "Какого цвета глазурь выбрали?",
      "Получилось ли изделие с первого раза?",
      "Как звали мастера / преподавателя?",
      "Какого цвета была глина?",
      "Сильно ли вы испачкались?",
      "Сколько людей было на мастер-классе?",
      "Давали ли фартуки? Какого цвета?",
      "Когда забирать готовое изделие?",
      "Делали ли фото процесса?",
      "Какая музыка играла в студии?",
      "Сколько стоил мастер-класс?",
      "Были ли готовые работы на полках? Что запомнилось?",
      "Мыли ли вы руки в специальной раковине?",
      "Был ли гончарный круг электрический или ручной?",
    ],
  },
  {
    name: "Кинотеатр «Победа»",
    icon: "🎬",
    details: "Новосибирск, авторское кино, кафе при кинотеатре",
    questions: [
      "Какой фильм вы смотрели?",
      "В каком зале был показ?",
      "Какие у вас были места — ряд и номер?",
      "Покупали ли попкорн или что-то в баре?",
      "Заходили ли в кафе при «Победе»? Что заказывали?",
      "Были ли трейлеры перед фильмом? Какие запомнились?",
      "Кто играл главную роль в фильме?",
      "Во сколько начался и закончился сеанс?",
      "Был ли зал полный или полупустой?",
      "Сколько стоили билеты?",
      "Видели ли афиши других фильмов? Какие?",
      "Как добирались до «Победы»?",
      "Какого цвета были кресла в зале?",
      "Выключили ли вы телефон перед фильмом?",
      "Были ли субтитры в фильме?",
    ],
  },
  {
    name: "Дома на Евробереге",
    icon: "🏠",
    details: "Новосибирск, Евроберег, домашние посиделки, вид на Обь",
    questions: [
      "В какой квартире / доме вы были?",
      "На каком этаже?",
      "Был ли виден вид на Обь из окна?",
      "Что вы делали — смотрели кино, играли, готовили?",
      "Что ели? Кто готовил?",
      "Какие напитки были?",
      "Какая музыка играла фоном?",
      "Были ли ещё люди, кроме вас двоих?",
      "Во сколько вы пришли и во сколько ушли?",
      "Какой домофон — с кодом или ключом?",
      "Был ли балкон? Выходили ли на него?",
      "Какой фильм / сериал смотрели, если смотрели?",
      "Какой цвет стен в комнате?",
      "Были ли домашние животные?",
      "Какая мебель стояла в комнате — опишите диван?",
    ],
  },
  {
    name: "В бассейне",
    icon: "🏊",
    details: "Новосибирск, плавание, дорожки, раздевалки",
    questions: [
      "В каком бассейне вы были — название?",
      "На какой дорожке плавали?",
      "Сколько метров бассейн — 25 или 50?",
      "Какие плавки / купальник были на вас?",
      "Были ли очки для плавания? Какого цвета?",
      "Сколько проплыли — примерно?",
      "Была ли сауна / парная? Ходили?",
      "Какой номер шкафчика в раздевалке?",
      "Был ли спасатель? Как выглядел?",
      "Были ли другие пловцы на дорожке?",
      "Сколько стоил разовый вход?",
      "Какая температура воды была — тёплая или прохладная?",
      "Были ли шапочки для плавания? Какого цвета?",
      "Принимали ли душ до / после бассейна?",
      "Какой был пол в раздевалке — плитка, дерево?",
    ],
  },
  {
    name: "Ресторан «Горячий цех»",
    icon: "🔥",
    details: "Новосибирск, мясной ресторан, гриль, стейки",
    questions: [
      "Какой стейк вы заказывали? Какая прожарка?",
      "Какое вино или напиток пили?",
      "Как выглядел ваш официант?",
      "Где сидели — у окна, у бара, в зале?",
      "Какие закуски или салаты брали?",
      "Был ли хлеб / комплимент от заведения?",
      "Сколько составил счёт?",
      "Кто платил — наличными или картой?",
      "Какой был десерт?",
      "Какая музыка играла в ресторане?",
      "Были ли свободные столики рядом?",
      "Какой интерьер запомнился — что было на стенах?",
      "Был ли у официанта бейджик? Как его звали?",
      "Приносили ли меню в кожаной папке?",
      "Была ли открытая кухня — видели ли повара?",
    ],
  },
];

const GENERAL_QUESTIONS = [
  "Во сколько вы встретились?",
  "Кто предложил туда пойти?",
  "Как вы добирались?",
  "Что на тебе было надето?",
  "А что было надето на напарнике?",
  "Какая была погода на улице?",
  "Во сколько вы разошлись?",
  "Кто ушёл первым?",
  "Вы фотографировались?",
  "Вы пользовались телефоном? Зачем?",
  "Кто-нибудь вам звонил в это время?",
  "С кем вы столкнулись при выходе?",
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getRandomItems<T>(arr: T[], count: number): T[] {
  return shuffle(arr).slice(0, count);
}

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildQuestions(location: LocationData): string[] {
  const locQ = getRandomItems(location.questions, 5);
  const genQ = getRandomItems(GENERAL_QUESTIONS, 3);
  return shuffle([...locQ, ...genQ]);
}

// ─── SVG Components ──────────────────────────────────────────────────

function CrosshairIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none">
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
      <circle cx="32" cy="32" r="14" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <circle cx="32" cy="32" r="3" fill="currentColor" opacity="0.8" />
      <line x1="32" y1="4" x2="32" y2="16" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <line x1="32" y1="48" x2="32" y2="60" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <line x1="4" y1="32" x2="16" y2="32" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <line x1="48" y1="32" x2="60" y2="32" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
    </svg>
  );
}

function CaseFileIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none">
      <rect x="10" y="6" width="44" height="52" rx="2" stroke="currentColor" strokeWidth="2" opacity="0.7" />
      <line x1="18" y1="18" x2="46" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="18" y1="26" x2="40" y2="26" stroke="currentColor" strokeWidth="1.5" opacity="0.3" />
      <line x1="18" y1="34" x2="44" y2="34" stroke="currentColor" strokeWidth="1.5" opacity="0.3" />
      <line x1="18" y1="42" x2="36" y2="42" stroke="currentColor" strokeWidth="1.5" opacity="0.2" />
      <rect x="14" y="10" width="10" height="3" fill="currentColor" opacity="0.5" rx="1" />
    </svg>
  );
}

// ─── Timer Component ─────────────────────────────────────────────────
function Timer({
  seconds,
  onComplete,
  onSkip,
}: {
  seconds: number;
  onComplete: () => void;
  onSkip: () => void;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const [isPaused, setIsPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isPaused) return;
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          onComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, onComplete]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const progress = remaining / seconds;
  const circumference = 2 * Math.PI * 88;
  const dashOffset = circumference * (1 - progress);
  const isLow = remaining <= 30;

  return (
    <div className="flex flex-col items-center gap-5 animate-fade-in">
      <div className="relative">
        <svg width="200" height="200" className="transform -rotate-90">
          <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(220,38,38,0.08)" strokeWidth="6" />
          <circle
            cx="100" cy="100" r="88" fill="none"
            stroke={isLow ? "#ef4444" : "#dc2626"}
            strokeWidth="6" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="timer-ring"
            opacity={isLow ? 1 : 0.7}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-5xl font-mono font-bold tracking-wider ${isLow ? "text-red-400 animate-countdown-pulse" : "text-neutral-200"}`}>
            {mins}:{secs.toString().padStart(2, "0")}
          </span>
          <span className="text-neutral-600 text-xs mt-1 uppercase tracking-widest">осталось</span>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => setIsPaused(!isPaused)}
          className="px-5 py-2 rounded-lg bg-neutral-800/80 border border-neutral-700/50 text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition-all text-sm"
        >
          {isPaused ? "▶ Продолжить" : "⏸ Пауза"}
        </button>
        <button
          onClick={onSkip}
          className="px-5 py-2 rounded-lg bg-neutral-800/80 border border-neutral-700/50 text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition-all text-sm"
        >
          Готовы ⏭
        </button>
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────
export function App() {
  const [game, setGame] = useState<GameState>({
    phase: "welcome",
    players: [],
    suspects: null,
    detectives: [],
    currentSuspectIdx: 0,
    alibiFound: null,
    roundNumber: 1,
    assignedLocation: null,
    usedSuspects: [],
    usedLocations: [],
  });

  const [playerInput, setPlayerInput] = useState("");
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [revealStep, setRevealStep] = useState(0);
  const [timerStarted, setTimerStarted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addPlayer = useCallback(() => {
    const name = playerInput.trim();
    if (name && !game.players.includes(name)) {
      setGame((g) => ({ ...g, players: [...g.players, name] }));
      setPlayerInput("");
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [playerInput, game.players]);

  const removePlayer = (name: string) => {
    setGame((g) => ({ ...g, players: g.players.filter((p) => p !== name) }));
  };

  // Get available players (not yet used as suspects)
  const getAvailablePlayers = (players: string[], usedSuspects: string[]): string[] => {
    return players.filter((p) => !usedSuspects.includes(p));
  };

  const pickSuspectsAndStart = (players: string[], usedSuspects: string[], usedLocations: string[], roundNumber: number) => {
    let available = getAvailablePlayers(players, usedSuspects);

    // If less than 2 available, reset the used list
    let newUsedSuspects = [...usedSuspects];
    if (available.length < 2) {
      newUsedSuspects = [];
      available = [...players];
    }

    // Filter out used locations
    let availableLocations = LOCATIONS.filter((l) => !usedLocations.includes(l.name));
    let newUsedLocations = [...usedLocations];
    if (availableLocations.length === 0) {
      newUsedLocations = [];
      availableLocations = [...LOCATIONS];
    }

    const shuffled = shuffle(available);
    const suspects: [string, string] = [shuffled[0], shuffled[1]];
    const detectives = players.filter((p) => p !== suspects[0] && p !== suspects[1]);
    const location = getRandomItem(availableLocations);

    setRevealStep(0);
    setTimerStarted(false);
    setGame((g) => ({
      ...g,
      phase: "pair-reveal",
      suspects,
      detectives,
      currentSuspectIdx: 0,
      alibiFound: null,
      roundNumber,
      assignedLocation: location,
      usedSuspects: [...newUsedSuspects, suspects[0], suspects[1]],
      usedLocations: [...newUsedLocations, location.name],
    }));
    setTimeout(() => setRevealStep(1), 400);
    setTimeout(() => setRevealStep(2), 1000);
    setTimeout(() => setRevealStep(3), 1600);
    setTimeout(() => setRevealStep(4), 2200);
  };

  const startGame = () => {
    pickSuspectsAndStart(game.players, [], [], 1);
  };

  const goToPrep = () => {
    setTimerStarted(false);
    setGame((g) => ({ ...g, phase: "alibi-prep" }));
  };

  const goToInterrogationIntro = () => {
    if (game.assignedLocation) {
      setSuggestedQuestions(buildQuestions(game.assignedLocation));
    }
    setGame((g) => ({ ...g, phase: "interrogation-intro" }));
  };

  const startInterrogation = () => {
    setGame((g) => ({ ...g, phase: "interrogation", currentSuspectIdx: 0 }));
  };

  const nextSuspect = () => {
    if (game.currentSuspectIdx === 0) {
      if (game.assignedLocation) {
        setSuggestedQuestions(buildQuestions(game.assignedLocation));
      }
      setGame((g) => ({ ...g, currentSuspectIdx: 1 }));
    } else {
      setGame((g) => ({ ...g, phase: "verdict" }));
    }
  };

  const makeVerdict = (alibiHolds: boolean) => {
    setGame((g) => ({ ...g, alibiFound: !alibiHolds, phase: "result" }));
  };

  const newRound = () => {
    pickSuspectsAndStart(game.players, game.usedSuspects, game.usedLocations, game.roundNumber + 1);
  };

  const newGame = () => {
    setGame({
      phase: "players",
      players: [],
      suspects: null,
      detectives: [],
      currentSuspectIdx: 0,
      alibiFound: null,
      roundNumber: 1,
      assignedLocation: null,
      usedSuspects: [],
      usedLocations: [],
    });
    setPlayerInput("");
    setTimerStarted(false);
  };

  // Calculate how many rounds are left
  const availableCount = getAvailablePlayers(game.players, game.usedSuspects).length;
  const allUsed = availableCount < 2;

  // ─── Render ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0c0c0f] bg-noise scanline text-neutral-100 relative overflow-hidden">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-900/30 to-transparent" />
        <div className="absolute top-[-30%] right-[-15%] w-[500px] h-[500px] bg-red-900/5 rounded-full blur-3xl" />
        <div className="absolute bottom-[-30%] left-[-15%] w-[500px] h-[500px] bg-amber-900/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-lg mx-auto px-4 py-6 min-h-screen flex flex-col">

        {/* ═══ WELCOME ═══ */}
        {game.phase === "welcome" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
            {/* Top classified label */}
            <div className="mb-8 relative">
              <div className="case-file-stamp text-red-500/70 text-xs font-case mb-6">
                Секретно
              </div>
              <div className="relative">
                <CrosshairIcon className="w-20 h-20 text-red-500/50 animate-flicker" />
              </div>
            </div>

            <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-neutral-100 mb-1 font-case">
              АЛИБИ
            </h1>
            <div className="red-line w-32 mx-auto my-3" />
            <p className="text-neutral-500 text-sm tracking-widest uppercase mb-10 font-case">
              Детективное расследование
            </p>

            {/* Rules as case file */}
            <div className="evidence-card rounded-xl p-6 mb-8 text-left w-full max-w-sm">
              <div className="flex items-center gap-2 mb-4">
                <CaseFileIcon className="w-5 h-5 text-amber-600/70" />
                <h2 className="text-amber-500/80 font-case text-sm tracking-wider uppercase">
                  Материалы дела
                </h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex gap-3 items-start">
                  <span className="text-red-500/60 font-mono text-xs mt-1 shrink-0">01</span>
                  <p className="text-neutral-400 text-sm leading-relaxed">
                    Двое случайных игроков становятся <span className="text-red-400">подозреваемыми</span>
                  </p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="text-red-500/60 font-mono text-xs mt-1 shrink-0">02</span>
                  <p className="text-neutral-400 text-sm leading-relaxed">
                    Они получают <span className="text-amber-400">конкретное место</span> и за 3 минуты придумывают общее алиби
                  </p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="text-red-500/60 font-mono text-xs mt-1 shrink-0">03</span>
                  <p className="text-neutral-400 text-sm leading-relaxed">
                    Детективы <span className="text-red-400">допрашивают</span> каждого по отдельности
                  </p>
                </div>
                <div className="flex gap-3 items-start">
                  <span className="text-red-500/60 font-mono text-xs mt-1 shrink-0">04</span>
                  <p className="text-neutral-400 text-sm leading-relaxed">
                    Каждый игрок будет подозреваемым <span className="text-amber-400">только один раз</span>
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setGame((g) => ({ ...g, phase: "players" }))}
              className="bg-red-700 hover:bg-red-600 text-white font-bold px-10 py-4 rounded-xl text-base transition-all duration-300 shadow-lg shadow-red-900/30 hover:shadow-red-800/50 active:scale-95 uppercase tracking-wider"
            >
              Открыть дело
            </button>
          </div>
        )}

        {/* ═══ PLAYERS ═══ */}
        {game.phase === "players" && (
          <div className="flex-1 flex flex-col animate-fade-in">
            <button
              onClick={() => setGame((g) => ({ ...g, phase: "welcome" }))}
              className="text-neutral-600 hover:text-neutral-400 text-sm mb-4 self-start transition-colors font-case"
            >
              ← назад
            </button>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-neutral-200 font-case tracking-wide">
                Участники дела
              </h2>
              <div className="red-line w-20 mx-auto my-2" />
              <p className="text-neutral-600 text-xs uppercase tracking-widest">
                Минимум 4 подозреваемых
              </p>
            </div>

            <div className="flex gap-2 mb-5">
              <input
                ref={inputRef}
                type="text"
                value={playerInput}
                onChange={(e) => setPlayerInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addPlayer()}
                placeholder="Имя агента..."
                className="flex-1 bg-neutral-900/80 border border-neutral-800 rounded-lg px-4 py-3 text-neutral-200 focus:border-red-800/50 focus:bg-neutral-900 transition-all text-sm"
                maxLength={20}
                autoFocus
              />
              <button
                onClick={addPlayer}
                disabled={!playerInput.trim()}
                className="bg-red-700 hover:bg-red-600 disabled:opacity-20 disabled:hover:bg-red-700 text-white px-5 py-3 rounded-lg font-bold transition-all active:scale-95"
              >
                +
              </button>
            </div>

            <div className="flex-1 space-y-1.5 mb-5 overflow-y-auto max-h-[50vh]">
              {game.players.map((name, i) => (
                <div
                  key={name}
                  className="bg-neutral-900/60 border border-neutral-800/50 rounded-lg px-4 py-3 flex items-center justify-between animate-slide-up"
                  style={{ animationDelay: `${i * 0.04}s` }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded bg-red-900/30 border border-red-800/30 flex items-center justify-center text-xs font-mono text-red-400/70">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <span className="text-neutral-300 text-sm">{name}</span>
                  </div>
                  <button
                    onClick={() => removePlayer(name)}
                    className="text-neutral-700 hover:text-red-500 transition-colors text-lg leading-none"
                  >
                    ×
                  </button>
                </div>
              ))}
              {game.players.length === 0 && (
                <div className="text-center text-neutral-700 py-16">
                  <CaseFileIcon className="w-12 h-12 mx-auto mb-3 text-neutral-800" />
                  <p className="font-case text-sm">Дело пусто</p>
                </div>
              )}
            </div>

            <div className="mt-auto pb-4">
              <div className="text-center text-neutral-600 text-xs mb-3 font-mono">
                [ {game.players.length} / 4+ ]
              </div>
              <button
                onClick={startGame}
                disabled={game.players.length < 4}
                className="w-full bg-red-700 hover:bg-red-600 disabled:bg-neutral-800 disabled:text-neutral-600 text-white font-bold py-4 rounded-xl text-sm transition-all duration-300 shadow-lg shadow-red-900/20 active:scale-[0.98] uppercase tracking-wider"
              >
                {game.players.length < 4
                  ? `Нужно ещё ${4 - game.players.length}`
                  : "Начать расследование"}
              </button>
            </div>
          </div>
        )}

        {/* ═══ PAIR REVEAL ═══ */}
        {game.phase === "pair-reveal" && game.suspects && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            {/* Round badge */}
            <div className={`text-neutral-600 text-xs font-mono mb-6 transition-all duration-500 ${revealStep >= 1 ? "opacity-100" : "opacity-0"}`}>
              ДЕЛО №{game.roundNumber}
            </div>

            {/* Police tape */}
            <div className={`w-[calc(100%+2rem)] -mx-4 mb-8 transition-all duration-700 ${revealStep >= 1 ? "opacity-100" : "opacity-0 translate-x-[-100%]"}`}>
              <div className="police-tape">
                ПОДОЗРЕВАЕМЫЕ УСТАНОВЛЕНЫ
              </div>
            </div>

            {/* Suspects */}
            <div className="flex gap-5 mb-8">
              {game.suspects.map((name, i) => (
                <div
                  key={name}
                  className={`transition-all duration-700 ${revealStep >= i + 2 ? "opacity-100 scale-100" : "opacity-0 scale-75"}`}
                >
                  <div className="w-24 h-28 rounded-lg bg-neutral-900 border-2 border-red-900/40 flex flex-col items-center justify-center mb-2 animate-pulse-glow relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-5 bg-red-900/20 flex items-center justify-center">
                      <span className="text-[8px] text-red-400/60 font-mono uppercase tracking-wider">suspect</span>
                    </div>
                    <span className="text-3xl mt-2">🕵️</span>
                  </div>
                  <p className="text-base font-bold text-red-300">{name}</p>
                  <p className="text-neutral-600 text-[10px] font-mono uppercase tracking-wider">
                    подозреваемый {i + 1}
                  </p>
                </div>
              ))}
            </div>

            {/* Detectives */}
            <div className={`transition-all duration-700 w-full max-w-sm ${revealStep >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
              <div className="evidence-card rounded-xl p-4 mb-6">
                <p className="text-amber-600/60 text-xs font-case mb-3 tracking-wider uppercase">
                  Следственная группа
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {game.detectives.map((name) => (
                    <span
                      key={name}
                      className="px-3 py-1.5 rounded-md bg-neutral-800/80 text-neutral-300 text-sm border border-neutral-700/40 font-medium"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={goToPrep}
                className="bg-red-700 hover:bg-red-600 text-white font-bold px-10 py-3.5 rounded-xl transition-all duration-300 shadow-lg shadow-red-900/30 hover:shadow-red-800/50 active:scale-95 uppercase tracking-wider text-sm"
              >
                Выдать задание →
              </button>
            </div>
          </div>
        )}

        {/* ═══ ALIBI PREP ═══ */}
        {game.phase === "alibi-prep" && game.suspects && game.assignedLocation && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
            
            {/* Header */}
            <div className="mb-6">
              <div className="case-file-stamp text-amber-500/60 text-[10px] font-case mb-4">
                Задание
              </div>
              <h2 className="text-xl font-bold text-neutral-200 mb-1">
                Подготовка алиби
              </h2>
              <p className="text-neutral-500 text-sm">
                <span className="text-red-400 font-medium">{game.suspects[0]}</span>
                {" и "}
                <span className="text-red-400 font-medium">{game.suspects[1]}</span>
                {" — уйдите вдвоём"}
              </p>
            </div>

            {/* Location card */}
            <div className="evidence-card rounded-xl p-5 mb-5 w-full max-w-sm animate-pulse-amber">
              <p className="text-amber-600/50 text-[10px] font-case uppercase tracking-widest mb-3">
                Место преступления
              </p>
              <div className="text-4xl mb-3">{game.assignedLocation.icon}</div>
              <h3 className="text-lg font-bold text-amber-200/90 mb-2 font-case">
                {game.assignedLocation.name}
              </h3>
              <p className="text-neutral-500 text-sm leading-relaxed">
                {game.assignedLocation.details}
              </p>
              <div className="red-line my-4" />
              <p className="text-neutral-600 text-xs leading-relaxed">
                Вы якобы были <span className="text-amber-500/70">вчера вечером</span> именно здесь. 
                Придумайте детали: время, одежду, еду, события.
              </p>
            </div>

            {/* Warning */}
            <div className="bg-red-950/30 border border-red-900/20 rounded-lg p-3 mb-6 w-full max-w-sm">
              <p className="text-red-400/60 text-xs leading-relaxed">
                ⚠️ Детективы будут допрашивать <span className="text-red-400 font-medium">каждого отдельно</span> — договоритесь о деталях!
              </p>
            </div>

            {/* Timer section */}
            {!timerStarted ? (
              <button
                onClick={() => setTimerStarted(true)}
                className="bg-red-700 hover:bg-red-600 text-white font-bold px-10 py-4 rounded-xl text-sm transition-all duration-300 shadow-lg shadow-red-900/30 hover:shadow-red-800/50 active:scale-95 uppercase tracking-wider animate-fade-in"
              >
                ⏱ Запустить таймер — 3 мин
              </button>
            ) : (
              <Timer
                seconds={180}
                onComplete={goToInterrogationIntro}
                onSkip={goToInterrogationIntro}
              />
            )}
          </div>
        )}

        {/* ═══ INTERROGATION INTRO ═══ */}
        {game.phase === "interrogation-intro" && game.suspects && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
            <div className="text-5xl mb-5">🚪</div>
            
            <div className="w-[calc(100%+2rem)] -mx-4 mb-6">
              <div className="police-tape">
                ДОПРОС — НЕ ПЕРЕСЕКАТЬ
              </div>
            </div>

            <h2 className="text-2xl font-bold mb-2 text-neutral-200 font-case">
              Время допроса
            </h2>
            <p className="text-neutral-500 text-sm mb-8 max-w-xs leading-relaxed">
              Подозреваемые возвращаются. Допрашивайте <span className="text-red-400">по одному</span>.
            </p>

            <div className="evidence-card rounded-xl p-5 mb-6 w-full max-w-sm text-left">
              <p className="text-amber-600/50 text-[10px] font-case uppercase tracking-widest mb-4">
                Порядок допроса
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3 bg-red-950/30 rounded-lg px-4 py-3 border border-red-900/20">
                  <span className="text-red-500/60 font-mono text-xs">01</span>
                  <span className="text-red-300 font-semibold text-sm">{game.suspects[0]}</span>
                  <span className="text-neutral-700 text-[10px] ml-auto uppercase tracking-wider">первый</span>
                </div>
                <div className="flex items-center gap-3 bg-amber-950/20 rounded-lg px-4 py-3 border border-amber-900/15">
                  <span className="text-amber-600/60 font-mono text-xs">02</span>
                  <span className="text-amber-300 font-semibold text-sm">{game.suspects[1]}</span>
                  <span className="text-neutral-700 text-[10px] ml-auto uppercase tracking-wider">второй</span>
                </div>
              </div>
            </div>

            <div className="bg-red-950/30 border border-red-900/20 rounded-lg p-3 mb-6 w-full max-w-sm">
              <p className="text-red-400/60 text-xs">
                ⚠️ <span className="text-red-400 font-medium">{game.suspects[1]}</span> НЕ должен слышать ответы первого!
              </p>
            </div>

            <button
              onClick={startInterrogation}
              className="bg-red-700 hover:bg-red-600 text-white font-bold px-10 py-3.5 rounded-xl text-sm transition-all duration-300 shadow-lg shadow-red-900/30 active:scale-95 uppercase tracking-wider"
            >
              Начать допрос
            </button>
          </div>
        )}

        {/* ═══ INTERROGATION ═══ */}
        {game.phase === "interrogation" && game.suspects && (
          <div className="flex-1 flex flex-col animate-fade-in" key={game.currentSuspectIdx}>
            <div className="text-center mb-5 pt-3">
              {/* Recording indicator */}
              <div className="inline-flex items-center gap-2 bg-red-950/40 text-red-400 px-4 py-1.5 rounded-full text-xs border border-red-900/30 mb-4">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-blink" />
                <span className="font-mono uppercase tracking-wider">Запись #{game.currentSuspectIdx + 1}/2</span>
              </div>
              
              <h2 className="text-xl font-bold mb-1 font-case text-neutral-200">
                Допрос:{" "}
                <span className="text-red-400">{game.suspects[game.currentSuspectIdx]}</span>
              </h2>
              
              {game.currentSuspectIdx === 0 ? (
                <p className="text-neutral-600 text-xs font-case">
                  {game.suspects[1]} — покиньте помещение
                </p>
              ) : (
                <p className="text-neutral-600 text-xs font-case">
                  {game.suspects[0]} — молчать!
                </p>
              )}

              {game.assignedLocation && (
                <div className="mt-3 inline-flex items-center gap-2 bg-amber-950/20 text-amber-500/70 px-3 py-1 rounded-md text-xs border border-amber-900/15">
                  <span>{game.assignedLocation.icon}</span>
                  <span className="font-case">{game.assignedLocation.name}</span>
                </div>
              )}
            </div>

            <div className="evidence-card rounded-xl p-5 mb-4 flex-1">
              <p className="text-amber-600/50 text-[10px] font-case uppercase tracking-widest mb-4">
                Вопросы для допроса
              </p>
              <div className="space-y-2">
                {suggestedQuestions.map((q, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 bg-neutral-900/50 rounded-lg px-4 py-2.5 animate-slide-up opacity-0 border border-neutral-800/30"
                    style={{
                      animationDelay: `${i * 0.08}s`,
                      animationFillMode: "forwards",
                    }}
                  >
                    <span className="text-red-500/40 text-xs font-mono mt-0.5 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-neutral-300 text-sm leading-relaxed">
                      {q}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-neutral-700 text-[10px] mt-4 text-center font-case uppercase tracking-wider">
                + задавайте свои вопросы
              </p>
            </div>

            <div className="pb-4">
              <button
                onClick={nextSuspect}
                className={`w-full font-bold py-3.5 rounded-xl text-sm transition-all duration-300 shadow-lg active:scale-[0.98] uppercase tracking-wider ${
                  game.currentSuspectIdx === 0
                    ? "bg-amber-700 hover:bg-amber-600 shadow-amber-900/20 text-white"
                    : "bg-red-700 hover:bg-red-600 shadow-red-900/20 text-white"
                }`}
              >
                {game.currentSuspectIdx === 0
                  ? `Вызвать ${game.suspects[1]} →`
                  : "Вынести вердикт ⚖️"}
              </button>
            </div>
          </div>
        )}

        {/* ═══ VERDICT ═══ */}
        {game.phase === "verdict" && game.suspects && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
            <span className="text-5xl mb-4">⚖️</span>
            
            <h2 className="text-2xl font-bold mb-2 text-neutral-200 font-case">
              Вердикт
            </h2>
            <div className="red-line w-24 mx-auto my-2" />
            <p className="text-neutral-500 text-sm mb-8 max-w-xs">
              Следственная группа, обсудите показания и вынесите решение
            </p>

            <div className="evidence-card rounded-xl p-5 mb-8 w-full max-w-sm">
              <p className="text-amber-600/50 text-[10px] font-case uppercase tracking-widest mb-3">
                Подозреваемые
              </p>
              <div className="flex justify-center gap-3 mb-3">
                {game.suspects.map((name) => (
                  <div key={name} className="px-4 py-2 rounded-lg bg-red-950/30 border border-red-900/20 text-red-300 font-medium text-sm">
                    {name}
                  </div>
                ))}
              </div>
              {game.assignedLocation && (
                <p className="text-neutral-600 text-xs">
                  Место: <span className="text-amber-500/60">{game.assignedLocation.icon} {game.assignedLocation.name}</span>
                </p>
              )}
            </div>

            <div className="w-full max-w-sm space-y-3">
              <button
                onClick={() => makeVerdict(true)}
                className="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl text-sm transition-all duration-300 shadow-lg shadow-emerald-900/20 active:scale-[0.98] uppercase tracking-wider"
              >
                ✅ Алиби подтверждено
              </button>
              <button
                onClick={() => makeVerdict(false)}
                className="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-4 rounded-xl text-sm transition-all duration-300 shadow-lg shadow-red-900/20 active:scale-[0.98] uppercase tracking-wider"
              >
                ❌ Нестыковки найдены
              </button>
            </div>
          </div>
        )}

        {/* ═══ RESULT ═══ */}
        {game.phase === "result" && game.suspects && (
          <div className="flex-1 flex flex-col items-center justify-center text-center animate-fade-in">
            {game.alibiFound ? (
              <>
                <div className="relative mb-5">
                  <div className="case-file-stamp text-red-500 text-2xl animate-stamp font-case">
                    Виновны
                  </div>
                </div>
                <h2 className="text-2xl font-bold mb-3 text-red-300 font-case">
                  Алиби провалено!
                </h2>
                <p className="text-neutral-500 text-sm mb-6 max-w-xs leading-relaxed">
                  Нестыковки в показаниях обнаружены.{" "}
                  <span className="text-red-400 font-medium">{game.suspects[0]}</span>{" и "}
                  <span className="text-red-400 font-medium">{game.suspects[1]}</span>{" "}
                  — раскрыты.
                </p>
                <div className="evidence-card rounded-xl p-4 mb-4 w-full max-w-sm">
                  <p className="text-sm mb-2">
                    🏆 Победа <span className="text-amber-400 font-bold">следственной группы</span>
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {game.detectives.map((d) => (
                      <span key={d} className="px-3 py-1 rounded-md bg-amber-900/20 text-amber-300 text-sm border border-amber-800/20">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="relative mb-5">
                  <div className="case-file-stamp text-emerald-500 text-2xl animate-stamp font-case">
                    Невиновны
                  </div>
                </div>
                <h2 className="text-2xl font-bold mb-3 text-emerald-300 font-case">
                  Алиби выдержало!
                </h2>
                <p className="text-neutral-500 text-sm mb-6 max-w-xs leading-relaxed">
                  Показания совпали.{" "}
                  <span className="text-emerald-400 font-medium">{game.suspects[0]}</span>{" и "}
                  <span className="text-emerald-400 font-medium">{game.suspects[1]}</span>{" "}
                  — свободны.
                </p>
                <div className="evidence-card rounded-xl p-4 mb-4 w-full max-w-sm">
                  <p className="text-sm mb-2">
                    🏆 Победа <span className="text-emerald-400 font-bold">подозреваемых</span>
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {game.suspects.map((s) => (
                      <span key={s} className="px-3 py-1 rounded-md bg-emerald-900/20 text-emerald-300 text-sm border border-emerald-800/20">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Used suspects tracker */}
            <div className="evidence-card rounded-xl p-4 mb-4 w-full max-w-sm">
              <p className="text-amber-600/50 text-[10px] font-case uppercase tracking-widest mb-3">
                Уже были подозреваемыми
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {game.usedSuspects.map((name, i) => (
                  <span key={name + i} className="px-2.5 py-1 rounded-md bg-neutral-800/50 text-neutral-500 text-xs border border-neutral-700/30 line-through">
                    {name}
                  </span>
                ))}
              </div>
              {!allUsed && (
                <p className="text-neutral-700 text-[10px] mt-2 font-mono">
                  Ещё не были: {getAvailablePlayers(game.players, game.usedSuspects).join(", ")}
                </p>
              )}
              {allUsed && (
                <p className="text-amber-500/50 text-[10px] mt-2 font-mono">
                  Все побывали — в следующем раунде список обнулится
                </p>
              )}
            </div>

            {/* Used locations tracker */}
            <div className="evidence-card rounded-xl p-4 mb-6 w-full max-w-sm">
              <p className="text-amber-600/50 text-[10px] font-case uppercase tracking-widest mb-3">
                Использованные локации ({game.usedLocations.length}/{LOCATIONS.length})
              </p>
              <div className="flex flex-wrap gap-1.5 justify-center">
                {LOCATIONS.map((loc) => {
                  const used = game.usedLocations.includes(loc.name);
                  return (
                    <span
                      key={loc.name}
                      className={`px-2 py-1 rounded-md text-[11px] border ${
                        used
                          ? "bg-neutral-800/50 text-neutral-600 border-neutral-700/30 line-through"
                          : "bg-amber-950/20 text-amber-500/60 border-amber-900/20"
                      }`}
                    >
                      {loc.icon} {loc.name.length > 18 ? loc.name.slice(0, 18) + "…" : loc.name}
                    </span>
                  );
                })}
              </div>
              {game.usedLocations.length >= LOCATIONS.length && (
                <p className="text-amber-500/50 text-[10px] mt-2 font-mono">
                  Все локации пройдены — в следующем раунде список обнулится
                </p>
              )}
            </div>

            <div className="w-full max-w-sm space-y-3">
              <button
                onClick={newRound}
                className="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-4 rounded-xl text-sm transition-all duration-300 shadow-lg shadow-red-900/20 active:scale-[0.98] uppercase tracking-wider"
              >
                Новый раунд →
              </button>
              <button
                onClick={newGame}
                className="w-full bg-neutral-800/80 border border-neutral-700/30 text-neutral-400 hover:text-neutral-200 font-medium py-3 rounded-xl transition-all active:scale-[0.98] text-sm"
              >
                Новое дело
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
