// 1:1 Port of Pitcher.kt, GameConfig.kt, GamePlayState.kt, PitcherStatsReport.kt, and PitchTrackerStorage.kt

export const ThrowingHand = {
  LEFT: { name: 'LEFT', label: 'Zurdo' },
  RIGHT: { name: 'RIGHT', label: 'Derecho' }
};

export const GameRole = {
  STARTER: { name: 'STARTER', label: 'Abridor' },
  RELIEVER: { name: 'RELIEVER', label: 'Relevista' }
};

export const StrikeOption = {
  CALLED: { name: 'CALLED', label: 'Strike cantado', description: null },
  SWINGING: { name: 'SWINGING', label: 'Strike abanicado', description: null },
  FOUL: { name: 'FOUL', label: 'Foul', description: 'Se suma un strike, pero no puede ser considerado como out' },
  DROPPED_THIRD_CALLED: { name: 'DROPPED_THIRD_CALLED', label: 'Tercer Strike Caido · Cantado', description: null },
  DROPPED_THIRD_SWINGING: { name: 'DROPPED_THIRD_SWINGING', label: 'Tercer Strike Caido · Abanicado', description: null }
};

export const DroppedThirdOutcome = {
  OUT: { name: 'OUT', label: 'Out' },
  SAFE: { name: 'SAFE', label: 'Safe' }
};

export const DroppedThirdCause = {
  WILD_PITCH: { name: 'WILD_PITCH', label: 'Wild Pitch (WP)' },
  PASSED_BALL: { name: 'PASSED_BALL', label: 'Passed Ball (PB)' }
};

export const InPlayOptionList = [
  { name: 'GROUND_OUT', label: 'Out por roletazo', description: 'El bateador da un roletazo, un fildeador lo atrapa para sacar out al bateador. Tambien puede usarse para bola ocupada' },
  { name: 'LINE_OUT', label: 'Out de linea', description: 'El bateador conecta una linea que un fildeador atrapa antes de la bola tocar el suelo' },
  { name: 'FLY_OUT', label: 'Out por elevado', description: 'El bateador conecta un batazo alto a los jardines o cuadro profundo que un fildeador atrapa antes de tocar el suelo' },
  { name: 'POP_OUT', label: 'Out por elevado corto', description: 'El bateador conecta un batazo alto, pero sin suficiente distancia que un fildeador dentro del cuadro atrapa antes de tocar el suelo' },
  { name: 'REACHED_ON_ERROR', label: 'Embasado por error', description: 'El bateador conecta una bola y debio haber sido Out, pero llego quieto a la base porque un fildeador cometio un error. No cuenta como Hit y en caso de anotar carrera se considerara Carrera Sucia' },
  { name: 'SINGLE', label: 'Sencillo', description: 'Hit limpio donde el bateador llega a primera base' },
  { name: 'DOUBLE', label: 'Doblete', description: 'Hit limpio donde el bateador llega a segunda base' },
  { name: 'TRIPLE', label: 'Triple', description: 'Hit limpio donde el bateador llega a tercera base' },
  { name: 'HOME_RUN', label: 'Home Run', description: 'Batazo que sale del campo por encima de la barda dentro del territorio del campo' }
];

export const OutOptionList = [
  { name: 'PICKOFF', label: 'Out por revire', description: 'El pitcher revira a una base y sorprende al corredor fuera de la almohadilla para sacarlo out, no cuenta como lanzamiento' },
  { name: 'CATCHER_THROW', label: 'Tiro a base del catcher', description: 'El catcher tira a una base y sorprende al corredor fuera de la almohadilla para sacarlo out' },
  { name: 'DOUBLE_PLAY', label: 'Doble Play', description: 'Una sola jugada defensiva en la que se sacan 2 Outs. Deben haber al menos 2 corredores en el cuadro para que la opcion se muestre habilitada' },
  { name: 'TRIPLE_PLAY', label: 'Triple Play', description: 'Una sola jugada defensiva en la que se sacan 3 Outs. Deben haber 3 corredores en el cuadro para que la opcion se muestre habilitada' },
  { name: 'BATTER_INTERFERENCE', label: 'Interferencia del bateador', description: 'El bateador es declarado Out por romper una regla durante su turno al bat' },
  { name: 'RUNNER_INTERFERENCE', label: 'Interferencia del corredor', description: 'Un corredor que ya estaba en base es declarado Out por romper una regla' },
  { name: 'OTHER', label: 'Otro', description: 'Otro tipo de Out. Agregar anotacion' }
];

export const SpecialOptionList = [
  { name: 'WILD_PITCH', label: 'Wild Pitch', description: 'El Pitcher tira una pelota tan desviada que el Catcher no puede controlarla. Suma un lanzamiento, una bola y un WP en estadisticas' },
  { name: 'HIT_BY_PITCH', label: 'Bateador Golpeado', description: 'El lanzamiento del Pitcher golpea al bateador fuera de la zona de Strike mientras el bateador intentaba esquivarlo. Le otorga la primera base automaticamente' },
  { name: 'BALK', label: 'Balk', description: 'Infraccion del Pitcher en la loma cuando hay al menos un corredor en base. Todos los corredores avanzan una base automaticamente' },
  { name: 'CATCHER_INTERFERENCE', label: 'Interferencia del Catcher', description: 'El catcher toca al bateador mientras este hace swing, impidiendole batear libremente. Al bateador se le otorga la primera base' },
  { name: 'INTENTIONAL_WALK', label: 'Base por bola intencional', description: 'El equipo defensivo decide enviar al bateador a primera base sin necesidad de tirarle los 4 pitcheos fuera de zona' },
  { name: 'OTHER', label: 'Otro', description: 'Agregar anotacion' }
];

export function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function emptyStatsCounters() {
  return {
    totalOuts: 0,
    battersFaced: 0,
    atBats: 0,
    singles: 0,
    doubles: 0,
    triples: 0,
    homeRuns: 0,
    earnedRuns: 0,
    unearnedRuns: 0,
    walks: 0,
    intentionalWalks: 0,
    strikeouts: 0,
    reachedOnError: 0,
    hitByPitch: 0,
    catcherInterferences: 0,
    sacrifices: 0,
    totalStrikes: 0,
    totalBalls: 0,
    swingingMisses: 0,
    firstPitchStrikes: 0,
    groundOuts: 0,
    lineOuts: 0,
    flyOuts: 0,
    popOuts: 0,
    ballsInPlay: 0,
    pickoffs: 0,
    wildPitches: 0,
    passedBalls: 0,
    balks: 0,
    favorablePitches: 0,
    unfavorablePitches: 0,
    pitchesWithCount: 0
  };
}

export function normalizeCounters(c) {
  return { ...emptyStatsCounters(), ...(c || {}) };
}

export function addCounters(a, b) {
  const res = emptyStatsCounters();
  const ca = normalizeCounters(a);
  const cb = normalizeCounters(b);
  for (const k of Object.keys(res)) {
    res[k] = (ca[k] || 0) + (cb[k] || 0);
  }
  return res;
}

export function statsHits(s) {
  return (s.singles || 0) + (s.doubles || 0) + (s.triples || 0) + (s.homeRuns || 0);
}

export function statsRuns(s) {
  return (s.earnedRuns || 0) + (s.unearnedRuns || 0);
}

export function statsTotalWalks(s) {
  return (s.walks || 0) + (s.intentionalWalks || 0);
}

export function statsTotalPitches(s) {
  return (s.totalStrikes || 0) + (s.totalBalls || 0) + (s.catcherInterferences || 0);
}

export function initialGamePlayState(config) {
  return {
    snapshot: {
      gamePitches: 0,
      inningPitches: 0,
      balls: 0,
      strikes: 0,
      outs: config.initialOuts || 0,
      currentInning: config.startingInning || 1,
      runners: [],
      inningErrors: 0,
      isFirstPitchOfAtBat: true,
      stats: emptyStatsCounters()
    },
    logs: []
  };
}

function cloneSnapshot(snap) {
  return {
    ...snap,
    runners: [...(snap.runners || [])],
    stats: { ...normalizeCounters(snap.stats) }
  };
}

export function applyGameAction(playState, action) {
  const prev = cloneSnapshot(playState.snapshot);
  let nextGamePitches = prev.gamePitches;
  let nextInningPitches = prev.inningPitches;
  let nextBalls = prev.balls;
  let nextStrikes = prev.strikes;
  let nextOuts = prev.outs;
  let nextRunners = [...prev.runners];
  let nextInningErrors = prev.inningErrors;
  let nextIsFirstPitch = prev.isFirstPitchOfAtBat;
  let s = { ...prev.stats };

  let title = '';
  let detail = null;

  let pitchThrown = false;
  let pitchWasStrike = false;
  let pitchEndedInFavor = false;
  let pitchEndedUnfavorable = false;
  let plateAppearanceCompleted = false;

  const appendDetail = (part) => {
    if (!part) return;
    detail = detail ? `${detail} · ${part}` : part;
  };

  const addPitch = () => {
    nextGamePitches += 1;
    nextInningPitches += 1;
    pitchThrown = true;
  };

  const resetCount = () => {
    nextBalls = 0;
    nextStrikes = 0;
    plateAppearanceCompleted = true;
  };

  const reachBase = (cleanAttempt) => {
    const isClean = cleanAttempt && (nextOuts + nextInningErrors < 3);
    if (nextRunners.length >= 3) {
      const leadIsClean = nextRunners[0];
      if (leadIsClean) {
        s.earnedRuns += 1;
      } else {
        s.unearnedRuns += 1;
      }
      nextRunners = [...nextRunners.slice(1), isClean];
      const runType = leadIsClean ? 'Carrera limpia' : 'Carrera sucia';
      appendDetail(`${runType} anotada (cuadro lleno)`);
    } else {
      nextRunners = [...nextRunners, isClean];
    }
  };

  const removeRunnerIfAny = () => {
    if (nextRunners.length > 0) {
      nextRunners = nextRunners.slice(1);
    }
  };

  if (action.type === 'BALL') {
    addPitch();
    s.totalBalls += 1;
    if (prev.balls + 1 >= 4) {
      title = 'Bola (Base por bolas)';
      detail = `Cuenta 4-${prev.strikes} · +1 BB`;
      s.walks += 1;
      s.battersFaced += 1;
      reachBase(true);
      resetCount();
      pitchEndedUnfavorable = true;
    } else {
      nextBalls = prev.balls + 1;
      title = 'Bola';
      detail = `Cuenta ${nextBalls}-${nextStrikes}`;
    }
  } else if (action.type === 'STRIKE') {
    const opt = action.option;
    if (opt === 'CALLED' || opt === 'SWINGING') {
      addPitch();
      pitchWasStrike = true;
      const isSwinging = opt === 'SWINGING';
      s.totalStrikes += 1;
      if (isSwinging) s.swingingMisses += 1;
      if (prev.strikes + 1 >= 3) {
        title = `${StrikeOption[opt].label} (Ponche)`;
        detail = '3er strike · +1 K · +1 Out';
        nextOuts += 1;
        s.strikeouts += 1;
        s.totalOuts += 1;
        s.battersFaced += 1;
        s.atBats += 1;
        resetCount();
        pitchEndedInFavor = true;
      } else {
        nextStrikes = prev.strikes + 1;
        title = StrikeOption[opt].label;
        detail = `Cuenta ${nextBalls}-${nextStrikes}`;
      }
    } else if (opt === 'FOUL') {
      addPitch();
      pitchWasStrike = true;
      s.totalStrikes += 1;
      if (prev.strikes < 2) {
        nextStrikes = prev.strikes + 1;
      }
      title = StrikeOption.FOUL.label;
      detail = `Cuenta ${nextBalls}-${nextStrikes}`;
    } else if (opt === 'DROPPED_THIRD_CALLED' || opt === 'DROPPED_THIRD_SWINGING') {
      addPitch();
      pitchWasStrike = true;
      const isSwinging = opt === 'DROPPED_THIRD_SWINGING';
      const outcome = action.droppedOutcome || 'OUT';
      const cause = action.droppedCause || 'WILD_PITCH';
      title = StrikeOption[opt].label;
      s.totalStrikes += 1;
      if (isSwinging) s.swingingMisses += 1;
      s.strikeouts += 1;
      s.battersFaced += 1;
      s.atBats += 1;
      if (outcome === 'OUT') {
        detail = 'Out · +1 K';
        nextOuts += 1;
        s.totalOuts += 1;
        pitchEndedInFavor = true;
      } else {
        const isPassedBall = cause === 'PASSED_BALL';
        detail = `Safe (${DroppedThirdCause[cause].label}) · +1 K`;
        if (isPassedBall) {
          nextInningErrors += 1;
          s.passedBalls += 1;
          reachBase(false);
        } else {
          s.wildPitches += 1;
          reachBase(true);
        }
      }
      resetCount();
    }
  } else if (action.type === 'IN_PLAY') {
    const optObj = InPlayOptionList.find((x) => x.name === action.option);
    addPitch();
    pitchWasStrike = true;
    resetCount();
    title = optObj.label;
    s.totalStrikes += 1;
    s.ballsInPlay += 1;
    s.battersFaced += 1;
    s.atBats += 1;

    switch (action.option) {
      case 'GROUND_OUT':
        nextOuts += 1;
        s.groundOuts += 1;
        s.totalOuts += 1;
        detail = '+1 Out';
        pitchEndedInFavor = true;
        break;
      case 'LINE_OUT':
        nextOuts += 1;
        s.lineOuts += 1;
        s.totalOuts += 1;
        detail = '+1 Out';
        pitchEndedInFavor = true;
        break;
      case 'FLY_OUT':
        nextOuts += 1;
        s.flyOuts += 1;
        s.totalOuts += 1;
        detail = '+1 Out';
        pitchEndedInFavor = true;
        break;
      case 'POP_OUT':
        nextOuts += 1;
        s.popOuts += 1;
        s.totalOuts += 1;
        detail = '+1 Out';
        pitchEndedInFavor = true;
        break;
      case 'REACHED_ON_ERROR':
        nextInningErrors += 1;
        s.reachedOnError += 1;
        detail = 'Embasado por error';
        reachBase(false);
        break;
      case 'SINGLE':
        s.singles += 1;
        detail = 'Sencillo (+1 corredor)';
        reachBase(true);
        break;
      case 'DOUBLE':
        s.doubles += 1;
        detail = 'Doblete (+1 corredor)';
        reachBase(true);
        break;
      case 'TRIPLE':
        s.triples += 1;
        detail = 'Triple (+1 corredor)';
        reachBase(true);
        break;
      case 'HOME_RUN': {
        const cleanRunners = nextRunners.filter(Boolean).length;
        const dirtyRunners = nextRunners.length - cleanRunners;
        const batterEarned = (nextOuts + nextInningErrors < 3) ? 1 : 0;
        const batterUnearned = 1 - batterEarned;
        const addedEr = cleanRunners + batterEarned;
        const addedUer = dirtyRunners + batterUnearned;
        const totalHrRuns = 1 + nextRunners.length;
        s.homeRuns += 1;
        s.earnedRuns += addedEr;
        s.unearnedRuns += addedUer;
        nextRunners = [];
        detail = `Cuadrangular · +${totalHrRuns} ${totalHrRuns === 1 ? 'carrera' : 'carreras'}`;
        break;
      }
    }
  } else if (action.type === 'OUT') {
    const optObj = OutOptionList.find((x) => x.name === action.option);
    title = optObj.label;
    const countsAsPitch = action.countsAsPitch !== undefined ? action.countsAsPitch : true;
    const completesPa = action.completesPlateAppearance !== undefined ? action.completesPlateAppearance : true;

    switch (action.option) {
      case 'PICKOFF':
        nextOuts += 1;
        removeRunnerIfAny();
        s.pickoffs += 1;
        s.totalOuts += 1;
        detail = '+1 PIK · +1 Out';
        break;
      case 'CATCHER_THROW':
        nextOuts += 1;
        removeRunnerIfAny();
        s.totalOuts += 1;
        detail = '+1 Out (tiro del catcher)';
        break;
      case 'DOUBLE_PLAY':
        if (countsAsPitch) {
          addPitch();
          pitchWasStrike = true;
          pitchEndedInFavor = true;
          resetCount();
          s.totalStrikes += 1;
          s.ballsInPlay += 1;
          s.battersFaced += 1;
          s.atBats += 1;
        }
        nextOuts += 2;
        removeRunnerIfAny();
        s.totalOuts += 2;
        detail = '+2 Outs';
        break;
      case 'TRIPLE_PLAY':
        if (countsAsPitch) {
          addPitch();
          pitchWasStrike = true;
          pitchEndedInFavor = true;
          resetCount();
          s.totalStrikes += 1;
          s.ballsInPlay += 1;
          s.battersFaced += 1;
          s.atBats += 1;
        }
        nextOuts += 3;
        nextRunners = [];
        s.totalOuts += 3;
        detail = '+3 Outs';
        break;
      case 'BATTER_INTERFERENCE':
        if (countsAsPitch) {
          addPitch();
          pitchWasStrike = true;
          pitchEndedInFavor = true;
          s.totalStrikes += 1;
        }
        resetCount();
        nextOuts += 1;
        s.totalOuts += 1;
        s.battersFaced += 1;
        s.atBats += 1;
        detail = '+1 Out · +1 AB';
        break;
      case 'RUNNER_INTERFERENCE':
        nextOuts += 1;
        removeRunnerIfAny();
        s.totalOuts += 1;
        detail = '+1 Out (sin BF)';
        break;
      case 'OTHER':
        if (countsAsPitch) {
          addPitch();
          pitchWasStrike = true;
          pitchEndedInFavor = true;
          s.totalStrikes += 1;
        }
        if (completesPa) {
          resetCount();
          s.battersFaced += 1;
          s.atBats += 1;
        }
        nextOuts += 1;
        s.totalOuts += 1;
        detail = (action.annotation && action.annotation.trim()) ? action.annotation.trim() : '+1 Out';
        break;
    }
  } else if (action.type === 'SPECIAL') {
    const optObj = SpecialOptionList.find((x) => x.name === action.option);
    title = optObj.label;
    switch (action.option) {
      case 'WILD_PITCH':
        addPitch();
        s.wildPitches += 1;
        s.totalBalls += 1;
        if (prev.balls + 1 >= 4) {
          s.walks += 1;
          s.battersFaced += 1;
          reachBase(true);
          resetCount();
          pitchEndedUnfavorable = true;
          detail = '+1 WP · Base por bolas';
        } else {
          nextBalls = prev.balls + 1;
          detail = `+1 WP · Cuenta ${nextBalls}-${nextStrikes}`;
        }
        break;
      case 'HIT_BY_PITCH':
        addPitch();
        s.hitByPitch += 1;
        s.totalBalls += 1;
        s.battersFaced += 1;
        reachBase(true);
        resetCount();
        pitchEndedUnfavorable = true;
        detail = '+1 HBP · +1 corredor';
        break;
      case 'BALK':
        s.balks += 1;
        detail = '+1 Balk';
        break;
      case 'CATCHER_INTERFERENCE':
        addPitch();
        nextInningErrors += 1;
        s.catcherInterferences += 1;
        s.battersFaced += 1;
        reachBase(false);
        resetCount();
        detail = 'Interferencia del catcher (+1 corredor)';
        break;
      case 'INTENTIONAL_WALK':
        s.intentionalWalks += 1;
        s.battersFaced += 1;
        reachBase(true);
        resetCount();
        detail = '+1 BB (intencional)';
        break;
      case 'OTHER':
        detail = (action.annotation && action.annotation.trim()) ? action.annotation.trim() : 'Anotación registrada';
        break;
    }
  } else if (action.type === 'RECORD_RUN') {
    removeRunnerIfAny();
    if (action.earned) {
      title = 'Carrera limpia anotada';
      s.earnedRuns += 1;
      detail = '+1 Carrera limpia';
    } else {
      title = 'Carrera sucia anotada';
      s.unearnedRuns += 1;
      detail = '+1 Carrera sucia';
    }
  } else if (action.type === 'ADJUST_RUNNERS') {
    if (action.delta > 0 && nextRunners.length < 3) {
      title = 'Corredor agregado manualmente';
      const isClean = (nextOuts + nextInningErrors < 3);
      nextRunners = [...nextRunners, isClean];
      detail = `${nextRunners.length} en cuadro`;
    } else if (action.delta < 0 && nextRunners.length > 0) {
      title = 'Corredor retirado manualmente';
      nextRunners = nextRunners.slice(1);
      detail = `${nextRunners.length} en cuadro`;
    } else {
      return playState;
    }
  }

  if (pitchThrown) {
    const favorableOnThisPitch =
      (prev.isFirstPitchOfAtBat && pitchWasStrike) ||
      pitchEndedInFavor ||
      (!plateAppearanceCompleted && nextStrikes > nextBalls);
    const unfavorableOnThisPitch =
      !favorableOnThisPitch &&
      (pitchEndedUnfavorable || (!plateAppearanceCompleted && nextBalls > nextStrikes));

    s.pitchesWithCount += 1;
    if (prev.isFirstPitchOfAtBat && pitchWasStrike) s.firstPitchStrikes += 1;
    if (favorableOnThisPitch) s.favorablePitches += 1;
    if (unfavorableOnThisPitch) s.unfavorablePitches += 1;
    nextIsFirstPitch = plateAppearanceCompleted;
  } else if (plateAppearanceCompleted) {
    nextIsFirstPitch = true;
  }

  let nextInning = prev.currentInning;
  if (nextOuts >= 3) {
    nextInning += 1;
    nextOuts = 0;
    nextInningPitches = 0;
    nextBalls = 0;
    nextStrikes = 0;
    nextRunners = [];
    nextInningErrors = 0;
    nextIsFirstPitch = true;
    appendDetail(`Fin de entrada ${prev.currentInning}`);
  }

  const entry = {
    id: generateUUID(),
    title,
    detail,
    inning: prev.currentInning,
    countSnapshot: `${prev.balls}-${prev.strikes}`,
    outsSnapshot: prev.outs,
    previousSnapshot: prev
  };

  return {
    snapshot: {
      gamePitches: nextGamePitches,
      inningPitches: nextInningPitches,
      balls: nextBalls,
      strikes: nextStrikes,
      outs: nextOuts,
      currentInning: nextInning,
      runners: nextRunners,
      inningErrors: nextInningErrors,
      isFirstPitchOfAtBat: nextIsFirstPitch,
      stats: s
    },
    logs: [entry, ...(playState.logs || [])]
  };
}

export function undoLastAction(playState) {
  const logs = playState.logs || [];
  if (logs.length === 0) return playState;
  const latest = logs[0];
  return {
    snapshot: cloneSnapshot(latest.previousSnapshot),
    logs: logs.slice(1)
  };
}

// PitcherStatsCalculator (1:1 port of PitcherStatsReport.kt)
export function buildStatsReport(rawCounters) {
  const counters = normalizeCounters(rawCounters);
  const ipReal = counters.totalOuts / 3.0;
  const ipDisplay = `${Math.floor(counters.totalOuts / 3)}.${counters.totalOuts % 3}`;
  const bf = counters.battersFaced;
  const totalWalks = statsTotalWalks(counters);
  const ab = Math.max(0, bf - totalWalks - counters.hitByPitch - counters.sacrifices - counters.catcherInterferences);
  const hits = statsHits(counters);
  const runs = statsRuns(counters);
  const er = counters.earnedRuns;
  const bb = totalWalks;
  const k = counters.strikeouts;
  const roe = counters.reachedOnError;
  const hbp = counters.hitByPitch;
  const totalPitches = statsTotalPitches(counters);
  const ts = counters.totalStrikes;
  const tb = counters.totalBalls;
  const pik = counters.pickoffs;
  const wp = counters.wildPitches;
  const balks = counters.balks;

  const totalBallsInPlay =
    counters.groundOuts + counters.lineOuts + counters.flyOuts + counters.popOuts + hits + roe;

  const formatDec = (val, dec) => Number(val).toFixed(dec);

  const plateSummaryItems = [
    { code: 'IP', name: 'Entradas lanzadas', value: ipDisplay, description: 'Outs sacados entre 3' },
    { code: 'BF', name: 'Bateadores', value: `${bf}`, description: 'Bateadores enfrentados' },
    { code: 'AB', name: 'Turnos al bat', value: `${ab}`, description: 'Turnos oficiales al bat' },
    { code: 'Hits', name: 'Hits', value: `${hits}`, description: 'Hits permitidos' },
    { code: 'Runs', name: 'Carreras', value: `${runs}`, description: 'Carreras totales' },
    { code: 'ER', name: 'Carreras limpias', value: `${er}`, description: 'Earned Runs' },
    { code: 'BB', name: 'Bases por bola', value: `${bb}`, description: '4 bolas o intencional' },
    { code: 'K', name: 'Ponches', value: `${k}`, description: 'Bateadores ponchados' },
    { code: 'ROE', name: 'Embasados error', value: `${roe}`, description: 'Llegaron safe por error' },
    { code: 'HBP', name: 'Golpeados', value: `${hbp}`, description: 'Bateadores golpeados' }
  ];

  const pitchControlItems = [
    { code: '#P', name: 'Lanzamientos', value: `${totalPitches}`, description: 'Pitcheos totales' },
    { code: 'TS', name: 'Total strikes', value: `${ts}`, description: 'Cantados, abanicados, foul y en juego' },
    { code: 'TB', name: 'Total bolas', value: `${tb}`, description: 'Bolas malas, HBP y WP' },
    { code: 'PIK', name: 'Pickoffs', value: `${pik}`, description: 'Outs por revire' },
    { code: 'WP', name: 'Wild Pitches', value: `${wp}`, description: 'Lanzamientos descontrolados' },
    { code: 'Balks', name: 'Balks', value: `${balks}`, description: 'Infracciones en la loma' }
  ];

  const inPlayBreakdownItems = [
    { code: 'GO', name: 'Out por roletazo', value: `${counters.groundOuts}`, description: 'Outs por roletazo o bola ocupada' },
    { code: 'LO', name: 'Out de linea', value: `${counters.lineOuts}`, description: 'Lineas atrapadas de out' },
    { code: 'FO', name: 'Out por elevado', value: `${counters.flyOuts}`, description: 'Elevados profundos de out' },
    { code: 'PO', name: 'Out elevado corto', value: `${counters.popOuts}`, description: 'Elevados cortos dentro del cuadro' },
    { code: '1B', name: 'Sencillos', value: `${counters.singles}`, description: 'Hits de una base' },
    { code: '2B', name: 'Dobletes', value: `${counters.doubles}`, description: 'Hits de dos bases' },
    { code: '3B', name: 'Triples', value: `${counters.triples}`, description: 'Hits de tres bases' },
    { code: 'HR', name: 'Home Runs', value: `${counters.homeRuns}`, description: 'Cuadrangulares' }
  ];

  const eraValue = (ipReal === 0 && er > 0) ? '∞' : (ipReal === 0 ? '0.00' : formatDec((er * 9.0) / ipReal, 2));
  const whipValue = (ipReal === 0 && (bb + hits) > 0) ? '∞' : (ipReal === 0 ? '0.00' : formatDec((bb + hits) / ipReal, 2));
  const fipNumerator = (13.0 * counters.homeRuns) + (3.0 * (bb + hbp)) - (2.0 * k);
  const fipValue = (ipReal === 0 && fipNumerator > 0) ? '∞'
    : (ipReal === 0 && fipNumerator < 0) ? '-∞'
    : (ipReal === 0 ? '0.00' : formatDec(fipNumerator / ipReal, 2));

  const pPerIpValue = ipReal === 0
    ? (totalPitches === 0 ? '0.00' : `${totalPitches}`)
    : formatDec(totalPitches / ipReal, 2);
  const pPerBfValue = bf === 0 ? '0.00' : formatDec(totalPitches / bf, 2);

  const favorablePctValue = counters.pitchesWithCount === 0
    ? '*'
    : `${formatDec((counters.favorablePitches * 100.0) / counters.pitchesWithCount, 1)}%`;

  const favUnfavValue = counters.pitchesWithCount === 0
    ? '* | *'
    : `${counters.favorablePitches} | ${counters.unfavorablePitches}`;

  const strikePctValue = totalPitches === 0
    ? '0.00%'
    : `${formatDec((ts * 100.0) / totalPitches, 1)}%`;

  const fpsPctValue = bf === 0
    ? '0.00%'
    : `${formatDec(Math.min(100.0, (counters.firstPitchStrikes * 100.0) / bf), 1)}%`;

  const smPctValue = totalPitches === 0
    ? '0.00%'
    : `${formatDec((counters.swingingMisses * 100.0) / totalPitches, 1)}%`;

  const bbPerGameValue = (ipReal === 0 && bb > 0) ? '∞' : (ipReal === 0 ? '0.00' : formatDec((bb * 9.0) / ipReal, 2));
  const kPerGameValue = (ipReal === 0 && k > 0) ? '∞' : (ipReal === 0 ? '0.00' : formatDec((k * 9.0) / ipReal, 2));
  const kPerBfValue = bf === 0 ? '0.00%' : `${formatDec((k * 100.0) / bf, 1)}%`;
  const kPerBbValue = (bb === 0 && k > 0) ? '∞' : (bb === 0 ? '0.00' : formatDec(k / bb, 2));

  const gbPctValue = totalBallsInPlay === 0 ? 'NaN' : `${formatDec((counters.groundOuts * 100.0) / totalBallsInPlay, 1)}%`;
  const fbPctValue = totalBallsInPlay === 0 ? 'NaN' : `${formatDec((counters.flyOuts * 100.0) / totalBallsInPlay, 1)}%`;
  const goFoValue = (counters.flyOuts === 0 && counters.groundOuts === 0) ? 'NaN'
    : (counters.flyOuts === 0 ? '∞' : formatDec(counters.groundOuts / counters.flyOuts, 2));

  let baaValue = '0.000';
  if (ab > 0) {
    const ratio = hits / ab;
    const formatted = formatDec(ratio, 3);
    baaValue = (ratio < 1.0 && formatted.startsWith('0.')) ? formatted.substring(1) : formatted;
  }

  const calculatedItems = [
    { code: 'ERA', name: 'Efectividad', value: eraValue, description: 'Carreras limpias cada 9 IP' },
    { code: 'WHIP', name: 'WHIP', value: whipValue, description: 'Embasados por entrada (BB+H)' },
    { code: 'FIP', name: 'FIP', value: fipValue, description: 'Pitcheo independiente del fildeo' },
    { code: 'P/IP', name: 'Pitcheos/IP', value: pPerIpValue, description: 'Lanzamientos por entrada' },
    { code: 'P/BF', name: 'Pitcheos/BF', value: pPerBfValue, description: 'Lanzamientos por bateador' },
    { code: 'Favorable%', name: 'Conteo favorable', value: favorablePctValue, description: 'Ventaja sobre el bateador' },
    { code: 'Fav | Unfav', name: 'Fav | Desfav', value: favUnfavValue, description: 'Strikes>Bolas vs Bolas>Strikes' },
    { code: 'Strike%', name: 'Strike%', value: strikePctValue, description: 'Proporción de strikes' },
    { code: 'FPS%', name: '1er pitcheo strike', value: fpsPctValue, description: 'Primer lanzamiento en strike' },
    { code: 'SM%', name: 'Swing & Miss', value: smPctValue, description: 'Swings fallados / #P' },
    { code: 'BB/G', name: 'BB por juego', value: bbPerGameValue, description: 'Pasaportes cada 9 IP' },
    { code: 'K/G', name: 'K por juego', value: kPerGameValue, description: 'Ponches cada 9 IP' },
    { code: 'K/BF', name: 'Tasa ponches', value: kPerBfValue, description: 'Ponches por bateador' },
    { code: 'K/BB', name: 'Relación K/BB', value: kPerBbValue, description: 'Ponches por cada BB' },
    { code: 'GB%', name: 'Roletazos%', value: gbPctValue, description: 'Rodados en bola en juego' },
    { code: 'FB%', name: 'Elevados%', value: fbPctValue, description: 'Elevados en bola en juego' },
    { code: 'GO/FO', name: 'GO / FO', value: goFoValue, description: 'Roletazos entre elevados' },
    { code: 'BAA', name: 'Bateo en contra', value: baaValue, description: 'Promedio hits / AB' }
  ];

  const sections = [
    { id: 'plate_summary', title: 'Turnos y resultados', items: plateSummaryItems },
    { id: 'pitch_control', title: 'Lanzamientos', items: pitchControlItems },
    { id: 'in_play', title: 'Bolas en juego', items: inPlayBreakdownItems },
    { id: 'calculated', title: 'Porcentajes y promedios', items: calculatedItems }
  ];

  return {
    sections,
    allItems: sections.flatMap((sec) => sec.items)
  };
}

// Storage (1:1 port of PitchTrackerStorage.kt using localStorage + .stats GZIP support)
const KEY_PITCHERS = 'pitchtracker_pitchers_json';
const KEY_ACTIVE_GAMES = 'pitchtracker_active_games_json';
const KEY_GAME_STATE_PREFIX = 'pitchtracker_game_state_';
const KEY_FINISHED_GAMES_PREFIX = 'pitchtracker_finished_games_';
const STATS_FILE_FORMAT = 'pitchtracker.stats';
const STATS_FILE_VERSION = 1;

export const Storage = {
  loadPitchers() {
    try {
      const raw = localStorage.getItem(KEY_PITCHERS);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return arr.map((p) => ({
        id: p.id,
        name: p.name,
        jerseyNumber: Number(p.jerseyNumber) || 0,
        throwingHand: p.throwingHand === 'LEFT' ? 'LEFT' : 'RIGHT',
        totalGames: this.getGameStatsFileCount(p.id),
        strikePercentage: p.strikePercentage || 0
      }));
    } catch {
      return [];
    }
  },

  savePitchers(pitchers) {
    const payload = pitchers.map((p) => ({
      id: p.id,
      name: p.name,
      jerseyNumber: p.jerseyNumber,
      throwingHand: p.throwingHand,
      totalGames: this.getGameStatsFileCount(p.id),
      strikePercentage: p.strikePercentage || 0
    }));
    localStorage.setItem(KEY_PITCHERS, JSON.stringify(payload));
  },

  loadActiveGames(pitchers) {
    try {
      const raw = localStorage.getItem(KEY_ACTIVE_GAMES);
      if (!raw) return {};
      const arr = JSON.parse(raw);
      const byId = Object.fromEntries(pitchers.map((p) => [p.id, p]));
      const map = {};
      for (const obj of arr) {
        const pitcher = byId[obj.pitcherId];
        if (!pitcher) continue;
        map[obj.pitcherId] = {
          gameId: obj.gameId || `${obj.pitcherId}_active`,
          pitcher,
          role: obj.role === 'RELIEVER' ? 'RELIEVER' : 'STARTER',
          initialOuts: obj.initialOuts || 0,
          startingInning: obj.startingInning || 1,
          totalInnings: obj.totalInnings || 9,
          startedAtMillis: obj.startedAtMillis || Date.now()
        };
      }
      return map;
    } catch {
      return {};
    }
  },

  saveActiveGames(gamesMap) {
    const arr = Object.values(gamesMap).map((c) => ({
      gameId: c.gameId,
      pitcherId: c.pitcher.id,
      role: c.role,
      initialOuts: c.initialOuts,
      startingInning: c.startingInning,
      totalInnings: c.totalInnings,
      startedAtMillis: c.startedAtMillis
    }));
    localStorage.setItem(KEY_ACTIVE_GAMES, JSON.stringify(arr));
  },

  loadFinishedGames(pitcherId) {
    try {
      const raw = localStorage.getItem(KEY_FINISHED_GAMES_PREFIX + pitcherId);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return arr.sort((a, b) => (b.finishedAtMillis || 0) - (a.finishedAtMillis || 0));
    } catch {
      return [];
    }
  },

  saveFinishedGamesList(pitcherId, games) {
    localStorage.setItem(KEY_FINISHED_GAMES_PREFIX + pitcherId, JSON.stringify(games));
  },

  getGameStatsFileCount(pitcherId) {
    return this.loadFinishedGames(pitcherId).length;
  },

  saveFinishedGameStats(gameConfig, playState = null) {
    const resolvedState = playState || this.loadGamePlayState(gameConfig);
    const finishedAtMillis = Date.now();
    const record = {
      gameId: gameConfig.gameId,
      pitcherId: gameConfig.pitcher.id,
      role: gameConfig.role,
      initialOuts: gameConfig.initialOuts,
      startingInning: gameConfig.startingInning,
      totalInnings: gameConfig.totalInnings,
      startedAtMillis: gameConfig.startedAtMillis,
      finishedAtMillis,
      stats: normalizeCounters(resolvedState.snapshot.stats),
      logs: resolvedState.logs || []
    };
    const existing = this.loadFinishedGames(gameConfig.pitcher.id);
    const next = [record, ...existing];
    this.saveFinishedGamesList(gameConfig.pitcher.id, next);
    this.deleteGamePlayState(gameConfig.pitcher.id);
    return next.length;
  },

  loadPitcherCareerCounters(pitcherId) {
    let total = emptyStatsCounters();
    for (const record of this.loadFinishedGames(pitcherId)) {
      total = addCounters(total, record.stats);
    }
    return total;
  },

  deletePitcherStats(pitcherId) {
    localStorage.removeItem(KEY_FINISHED_GAMES_PREFIX + pitcherId);
    this.deleteGamePlayState(pitcherId);
  },

  initializeNewGamePlayState(config) {
    const fresh = initialGamePlayState(config);
    this.saveGamePlayState(config.pitcher.id, fresh, config.gameId);
    return fresh;
  },

  loadGamePlayState(config) {
    try {
      const raw = localStorage.getItem(KEY_GAME_STATE_PREFIX + config.pitcher.id);
      if (!raw) return initialGamePlayState(config);
      const root = JSON.parse(raw);
      if (root.gameId && root.gameId !== config.gameId) {
        return initialGamePlayState(config);
      }
      return {
        snapshot: {
          ...initialGamePlayState(config).snapshot,
          ...root.snapshot,
          stats: normalizeCounters(root.snapshot?.stats)
        },
        logs: root.logs || []
      };
    } catch {
      return initialGamePlayState(config);
    }
  },

  saveGamePlayState(pitcherId, state, gameId = null) {
    const root = {
      ...(gameId ? { gameId } : {}),
      snapshot: state.snapshot,
      logs: state.logs
    };
    localStorage.setItem(KEY_GAME_STATE_PREFIX + pitcherId, JSON.stringify(root));
  },

  deleteGamePlayState(pitcherId) {
    localStorage.removeItem(KEY_GAME_STATE_PREFIX + pitcherId);
  },

  async buildExportBlob(exportType, pitchers, activeGamesMap) {
    const pitchersArray = pitchers.map((pitcher) => {
      const finishedGames = this.loadFinishedGames(pitcher.id);
      const entry = {
        pitcher: {
          id: pitcher.id,
          name: pitcher.name,
          jerseyNumber: pitcher.jerseyNumber,
          throwingHand: pitcher.throwingHand,
          totalGames: finishedGames.length,
          strikePercentage: pitcher.strikePercentage || 0
        },
        finishedGames
      };
      const activeConfig = activeGamesMap[pitcher.id];
      if (activeConfig) {
        entry.activeGame = {
          gameId: activeConfig.gameId,
          pitcherId: activeConfig.pitcher.id,
          role: activeConfig.role,
          initialOuts: activeConfig.initialOuts,
          startingInning: activeConfig.startingInning,
          totalInnings: activeConfig.totalInnings,
          startedAtMillis: activeConfig.startedAtMillis
        };
        const rawState = localStorage.getItem(KEY_GAME_STATE_PREFIX + pitcher.id);
        if (rawState) {
          try { entry.activeGameState = JSON.parse(rawState); } catch {}
        }
      }
      return entry;
    });

    const root = {
      format: STATS_FILE_FORMAT,
      version: STATS_FILE_VERSION,
      exportType,
      exportedAtMillis: Date.now(),
      pitchers: pitchersArray
    };

    const jsonText = JSON.stringify(root);
    if (typeof CompressionStream !== 'undefined') {
      const stream = new Blob([jsonText]).stream().pipeThrough(new CompressionStream('gzip'));
      return await new Response(stream).blob();
    }
    return new Blob([jsonText], { type: 'application/octet-stream' });
  },

  async importStatsBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    let jsonText;
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Tu navegador no soporta descompresión GZIP.');
      }
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      jsonText = await new Response(stream).text();
    } else {
      jsonText = new TextDecoder().decode(bytes);
    }

    const root = JSON.parse(jsonText);
    if (root.format !== STATS_FILE_FORMAT) {
      throw new Error('El archivo no es un respaldo .stats válido.');
    }
    if (!Array.isArray(root.pitchers)) {
      throw new Error('El archivo .stats no contiene datos de pitchers.');
    }

    const currentPitchers = this.loadPitchers();
    const currentActiveGames = this.loadActiveGames(currentPitchers);

    let importedPitchers = 0;
    let updatedPitchers = 0;
    let importedGames = 0;
    let skippedGames = 0;

    for (let i = 0; i < root.pitchers.length; i++) {
      const entry = root.pitchers[i];
      const pObj = entry?.pitcher;
      if (!pObj || !pObj.id) continue;

      const pitcherId = pObj.id;
      const pitcher = {
        id: pitcherId,
        name: pObj.name || 'Pitcher',
        jerseyNumber: Number(pObj.jerseyNumber) || 0,
        throwingHand: pObj.throwingHand === 'LEFT' ? 'LEFT' : 'RIGHT',
        totalGames: 0,
        strikePercentage: pObj.strikePercentage || 0
      };

      const existingIdx = currentPitchers.findIndex((p) => p.id === pitcherId);
      if (existingIdx === -1) {
        currentPitchers.push(pitcher);
        importedPitchers++;
      } else {
        updatedPitchers++;
      }

      const existingGames = this.loadFinishedGames(pitcherId);
      const existingIds = new Set(existingGames.map((g) => g.gameId).filter(Boolean));
      const finishedGames = Array.isArray(entry.finishedGames) ? entry.finishedGames : [];

      for (let g = 0; g < finishedGames.length; g++) {
        const gameObj = finishedGames[g];
        if (!gameObj) continue;
        const gameId = gameObj.gameId || `imported_${Date.now()}_${i}_${g}`;
        if (existingIds.has(gameId)) {
          skippedGames++;
          continue;
        }
        existingGames.push({
          ...gameObj,
          gameId,
          pitcherId,
          stats: normalizeCounters(gameObj.stats),
          logs: gameObj.logs || []
        });
        existingIds.add(gameId);
        importedGames++;
      }
      this.saveFinishedGamesList(pitcherId, existingGames);

      const activeGameObj = entry.activeGame;
      if (activeGameObj && !currentActiveGames[pitcherId]) {
        const targetPitcher = currentPitchers.find((p) => p.id === pitcherId) || pitcher;
        currentActiveGames[pitcherId] = {
          gameId: activeGameObj.gameId || `${pitcherId}_active`,
          pitcher: targetPitcher,
          role: activeGameObj.role === 'RELIEVER' ? 'RELIEVER' : 'STARTER',
          initialOuts: activeGameObj.initialOuts || 0,
          startingInning: activeGameObj.startingInning || 1,
          totalInnings: activeGameObj.totalInnings || 9,
          startedAtMillis: activeGameObj.startedAtMillis || Date.now()
        };
        if (entry.activeGameState) {
          localStorage.setItem(KEY_GAME_STATE_PREFIX + pitcherId, JSON.stringify(entry.activeGameState));
        }
      }
    }

    const normalizedPitchers = currentPitchers.map((p) => ({
      ...p,
      totalGames: this.getGameStatsFileCount(p.id)
    }));
    this.savePitchers(normalizedPitchers);
    this.saveActiveGames(currentActiveGames);

    return { importedPitchers, updatedPitchers, importedGames, skippedGames };
  }
};
