import { TENSE_MAP } from '../data/tenses';
import { VERB_MAP, VERBS } from '../data/verbs';
import {
  EvaluationResult,
  FrenchTenseKey,
  PersonIndex,
  PracticeQuestion,
  TenseId,
  VerbDefinition,
} from '../types/conjugation';

const AVOIR_PRESENT = ['ai', 'as', 'a', 'avons', 'avez', 'ont'];
const AVOIR_IMPARFAIT = ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'];
const AVOIR_FUTUR = ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'];
const AVOIR_COND = ['aurais', 'aurais', 'aurait', 'aurions', 'auriez', 'auraient'];

const ETRE_PRESENT = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'];
const ETRE_IMPARFAIT = ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'];
const ETRE_FUTUR = ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'];
const ETRE_COND = ['serais', 'serais', 'serait', 'serions', 'seriez', 'seraient'];

const STARTS_WITH_VOWEL_OR_MUTE_H = /^[aeiouyàâäéèêëîïôöùûüœæh]/i;
const REFL_PRON: Record<string, string> = {
  je: 'me',
  tu: 'te',
  il: 'se',
  elle: 'se',
  on: 'se',
  nous: 'nous',
  vous: 'vous',
  ils: 'se',
  elles: 'se',
  'les gens': 'se',
};

function mascPluralParticiple(pp: string): string {
  return pp.endsWith('s') ? pp : `${pp}s`;
}

export function combinePronounAndVerb(
  pronoun: string,
  verbForm: string,
  reflexive = false,
  hasEn = false
): string {
  const target = hasEn ? `en ${verbForm}` : verbForm;
  if (reflexive) {
    const rp = REFL_PRON[pronoun] ?? 'se';
    const joined =
      (rp === 'me' || rp === 'te' || rp === 'se') && STARTS_WITH_VOWEL_OR_MUTE_H.test(target)
        ? `${rp[0]}'${target}`
        : `${rp} ${target}`;
    return `${pronoun} ${joined}`;
  }
  if (pronoun === 'je' && STARTS_WITH_VOWEL_OR_MUTE_H.test(target)) {
    return `j'${target}`;
  }
  return `${pronoun} ${target}`;
}

export function isValidVerbTense(verb: VerbDefinition, tenseId: TenseId): boolean {
  if (tenseId === 'imperatif') {
    return Boolean(!verb.impersonal && verb.fr.imperatif && verb.es.imperatif);
  }
  return true;
}

export function getValidPairsCount(verbIds: string[], tenseIds: TenseId[]): number {
  let count = 0;
  for (const vId of verbIds) {
    const verb = VERB_MAP[vId];
    if (!verb) continue;
    for (const tId of tenseIds) {
      if (isValidVerbTense(verb, tId)) count++;
    }
  }
  return count;
}

function getAuxiliaryArray(aux: 'avoir' | 'être', frenchKey: FrenchTenseKey): string[] {
  if (aux === 'avoir') {
    switch (frenchKey) {
      case 'passe_compose':
        return AVOIR_PRESENT;
      case 'plus_que_parfait':
        return AVOIR_IMPARFAIT;
      case 'futur_anterieur':
        return AVOIR_FUTUR;
      case 'conditionnel_passe':
        return AVOIR_COND;
      default:
        return AVOIR_PRESENT;
    }
  } else {
    switch (frenchKey) {
      case 'passe_compose':
        return ETRE_PRESENT;
      case 'plus_que_parfait':
        return ETRE_IMPARFAIT;
      case 'futur_anterieur':
        return ETRE_FUTUR;
      case 'conditionnel_passe':
        return ETRE_COND;
      default:
        return ETRE_PRESENT;
    }
  }
}

function buildImpersonalFrench(verb: VerbDefinition, frenchKey: FrenchTenseKey): string {
  if (verb.id === 'y_avoir') {
    switch (frenchKey) {
      case 'present':
        return 'il y a';
      case 'passe_compose':
        return 'il y a eu';
      case 'imparfait':
        return 'il y avait';
      case 'plus_que_parfait':
        return 'il y avait eu';
      case 'futur_simple':
        return 'il y aura';
      case 'futur_anterieur':
        return 'il y aura eu';
      case 'conditionnel_present':
        return 'il y aurait';
      case 'conditionnel_passe':
        return 'il y aurait eu';
      case 'subjonctif_present':
        return 'il y ait';
      default:
        return 'il y a';
    }
  }
  if (verb.id === 'neiger') {
    switch (frenchKey) {
      case 'present':
        return 'il neige';
      case 'passe_compose':
        return 'il a neigé';
      case 'imparfait':
        return 'il neigeait';
      case 'plus_que_parfait':
        return 'il avait neigé';
      case 'futur_simple':
        return 'il neigera';
      case 'futur_anterieur':
        return 'il aura neigé';
      case 'conditionnel_present':
        return 'il neigerait';
      case 'conditionnel_passe':
        return 'il aurait neigé';
      case 'subjonctif_present':
        return 'il neige';
      default:
        return 'il neige';
    }
  }
  // falloir
  switch (frenchKey) {
    case 'present':
      return 'il faut';
    case 'passe_compose':
      return 'il a fallu';
    case 'imparfait':
      return 'il fallait';
    case 'plus_que_parfait':
      return 'il avait fallu';
    case 'futur_simple':
      return 'il faudra';
    case 'futur_anterieur':
      return 'il aura fallu';
    case 'conditionnel_present':
      return 'il faudrait';
    case 'conditionnel_passe':
      return 'il aurait fallu';
    case 'subjonctif_present':
      return 'il faille';
    default:
      return 'il faut';
  }
}

function needsSpanishSubjectHint(tenseId: TenseId, personIndex: PersonIndex): boolean {
  // Always clarify 3rd person gender (él vs ella, ellos vs ellas) and 1st plural (nous vs on)
  if (personIndex === 2 || personIndex === 3 || personIndex === 5) return true;
  // In Spanish, 1st and 3rd singular are identical in imperfecto, pluscuamperfecto, condicional, subjuntivo
  if (
    personIndex === 0 &&
    (tenseId === 'imparfait' ||
      tenseId === 'plus_que_parfait' ||
      tenseId === 'conditionnel_present' ||
      tenseId === 'conditionnel_passe' ||
      tenseId === 'subjonctif_present')
  ) {
    return true;
  }
  return false;
}

export interface GenerateQuestionOptions {
  previousQuestionKey?: string;
  previousVerbId?: string;
  verbPersonCounts?: Map<string, number>;
  verbTensePersons?: Set<string>;
  exactForms?: Set<string>;
  hasLesGens?: boolean;
  forceLesGens?: boolean;
}

interface QuestionSlot {
  verb: VerbDefinition;
  tenseId: TenseId;
  personIndex: PersonIndex;
  impIdx?: 0 | 1 | 2;
}

export function generateQuestion(
  selectedVerbIds: string[],
  selectedTenseIds: TenseId[],
  previousQuestionOrOptions?: string | GenerateQuestionOptions
): PracticeQuestion {
  const opts: GenerateQuestionOptions =
    typeof previousQuestionOrOptions === 'string'
      ? { previousQuestionKey: previousQuestionOrOptions }
      : previousQuestionOrOptions || {};

  const prevKey = opts.previousQuestionKey || null;
  const prevVerbId = opts.previousVerbId || (prevKey ? prevKey.split(':')[0] : null);
  const verbPersonCounts = opts.verbPersonCounts || new Map<string, number>();
  const verbTensePersons = opts.verbTensePersons || new Set<string>();
  const exactForms = opts.exactForms || new Set<string>();
  const hasLesGens = Boolean(opts.hasLesGens);
  const forceLesGens = Boolean(opts.forceLesGens);

  const validPairs: Array<{ verb: VerbDefinition; tenseId: TenseId }> = [];
  for (const vId of selectedVerbIds) {
    const verb = VERB_MAP[vId];
    if (!verb) continue;
    for (const tId of selectedTenseIds) {
      if (isValidVerbTense(verb, tId)) {
        validPairs.push({ verb, tenseId: tId });
      }
    }
  }

  // Fallback to default pair if config is somehow empty
  if (validPairs.length === 0) {
    validPairs.push({ verb: VERB_MAP.aller ?? VERBS[0], tenseId: 'present' });
  }

  const allSlots: QuestionSlot[] = [];
  for (const { verb, tenseId } of validPairs) {
    if (verb.impersonal) {
      allSlots.push({ verb, tenseId, personIndex: 2 });
    } else if (tenseId === 'imperatif') {
      allSlots.push({ verb, tenseId, personIndex: 1, impIdx: 0 });
      allSlots.push({ verb, tenseId, personIndex: 3, impIdx: 1 });
      allSlots.push({ verb, tenseId, personIndex: 4, impIdx: 2 });
    } else {
      for (let pIdx = 0; pIdx < 6; pIdx++) {
        allSlots.push({ verb, tenseId, personIndex: pIdx as PersonIndex });
      }
    }
  }

  let pool = allSlots;
  if (forceLesGens) {
    const lesGensSlots = allSlots.filter(
      (s) => !s.verb.impersonal && s.tenseId !== 'imperatif' && s.personIndex === 5
    );
    if (lesGensSlots.length > 0) {
      pool = lesGensSlots;
    }
  }

  let minCount = Infinity;
  for (const s of pool) {
    const c = verbPersonCounts.get(`${s.verb.id}:${s.personIndex}`) || 0;
    if (c < minCount) minCount = c;
  }

  let tierSlots = pool.filter(
    (s) => (verbPersonCounts.get(`${s.verb.id}:${s.personIndex}`) || 0) === minCount
  );

  if (minCount > 0) {
    const freshTenseSlots = tierSlots.filter(
      (s) => !verbTensePersons.has(`${s.verb.id}:${s.tenseId}:${s.personIndex}`)
    );
    if (freshTenseSlots.length > 0) tierSlots = freshTenseSlots;
  }

  if (prevVerbId) {
    const diffVerb = tierSlots.filter((s) => s.verb.id !== prevVerbId);
    if (diffVerb.length > 0) tierSlots = diffVerb;
  }
  if (prevKey) {
    const diffPair = tierSlots.filter((s) => `${s.verb.id}:${s.tenseId}` !== prevKey);
    if (diffPair.length > 0) tierSlots = diffPair;
  }

  const groupedByPair = new Map<string, QuestionSlot[]>();
  for (const s of tierSlots) {
    const pk = `${s.verb.id}:${s.tenseId}`;
    const existing = groupedByPair.get(pk);
    if (existing) {
      existing.push(s);
    } else {
      groupedByPair.set(pk, [s]);
    }
  }
  const pairBuckets = Array.from(groupedByPair.values());
  const chosenBucket = pairBuckets[Math.floor(Math.random() * pairBuckets.length)];
  const chosenSlot = chosenBucket[Math.floor(Math.random() * chosenBucket.length)];
  const { verb, tenseId, personIndex } = chosenSlot;
  const tenseMeta = TENSE_MAP[tenseId];
  const frenchKey = tenseMeta.frenchKey;

  // Impersonal verbs (y avoir, falloir, neiger)
  if (verb.impersonal) {
    const esForm = verb.es[tenseId] as string;
    const canonicalFrench = buildImpersonalFrench(verb, frenchKey);
    const accepted = [canonicalFrench];
    if (frenchKey === 'subjonctif_present') {
      accepted.push(`qu'${canonicalFrench}`);
    }

    return {
      id: `${verb.id}-${tenseId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      verbId: verb.id,
      infinitive: verb.infinitive,
      spanishInfinitive: verb.spanishInfinitive,
      tenseId,
      frenchTenseKey: frenchKey,
      personIndex: 2,
      frenchPronoun: 'il',
      isLesGens: false,
      spanishPrompt: esForm,
      spanishPronounHint: undefined,
      canonicalFrench,
      acceptedFrenchForms: accepted,
      grammarTip: verb.disambiguationNote || tenseMeta.note,
      impersonal: true,
    };
  }

  // Imperative mood
  if (tenseId === 'imperatif' && verb.fr.imperatif && verb.es.imperatif) {
    const impIdx = chosenSlot.impIdx ?? 0;
    const impProns = ['tu', 'nous', 'vous'];
    const esImpForm = verb.es.imperatif[impIdx];
    const frImpForm = verb.fr.imperatif[impIdx];
    const esHint = impIdx === 0 ? 'tú' : impIdx === 1 ? 'nosotros/as' : 'vosotros/as';
    const accepted = [frImpForm];
    const altImp = verb.altFr?.imperatif?.[impIdx];
    if (altImp && !accepted.includes(altImp)) {
      accepted.push(altImp);
    }

    return {
      id: `${verb.id}-${tenseId}-${personIndex}-${Date.now()}`,
      verbId: verb.id,
      infinitive: verb.infinitive,
      spanishInfinitive: verb.spanishInfinitive,
      tenseId,
      frenchTenseKey: 'imperatif',
      personIndex,
      frenchPronoun: impProns[impIdx],
      isLesGens: false,
      spanishPrompt: esImpForm,
      spanishPronounHint: esHint,
      canonicalFrench: frImpForm,
      acceptedFrenchForms: accepted,
      grammarTip: tenseMeta.note,
      impersonal: false,
    };
  }

  // Standard 6-person verb
  const esArray = verb.es[tenseId] as string[];

  let frenchPronoun = 'je';
  let spanishPronoun = 'yo';
  let isFeminine3rd = false;
  let useOn = false;
  let useLesGens = false;
  let conjugationIndex: PersonIndex = personIndex;
  let spanishFormIndex: PersonIndex = personIndex;

  switch (personIndex) {
    case 0:
      frenchPronoun = 'je';
      spanishPronoun = 'yo';
      break;
    case 1:
      frenchPronoun = 'tu';
      spanishPronoun = 'tú';
      break;
    case 2: {
      const unusedP2 = ['il', 'elle'].filter(
        (p) => !exactForms.has(`${verb.id}:${tenseId}:2:${p}`)
      );
      const chosenP2 =
        unusedP2.length === 1 ? unusedP2[0] : Math.random() < 0.5 ? 'il' : 'elle';
      if (chosenP2 === 'il') {
        frenchPronoun = 'il';
        spanishPronoun = 'él';
      } else {
        frenchPronoun = 'elle';
        spanishPronoun = 'ella';
        isFeminine3rd = true;
      }
      break;
    }
    case 3: {
      const unusedP3 = ['nous', 'on'].filter(
        (p) => !exactForms.has(`${verb.id}:${tenseId}:3:${p}`)
      );
      const chosenP3 =
        unusedP3.length === 1 ? unusedP3[0] : Math.random() < 0.5 ? 'on' : 'nous';
      useOn = chosenP3 === 'on';
      frenchPronoun = useOn ? 'on' : 'nous';
      conjugationIndex = useOn ? 2 : 3;
      spanishPronoun = useOn ? 'nosotros/as · usa on' : 'nosotros/as · usa nous';
      break;
    }
    case 4:
      frenchPronoun = 'vous';
      spanishPronoun = 'vosotros';
      break;
    case 5: {
      const otherUnusedP5Verbs = new Set<string>();
      for (const p of validPairs) {
        if (
          !p.verb.impersonal &&
          p.tenseId !== 'imperatif' &&
          p.verb.id !== verb.id &&
          (verbPersonCounts.get(`${p.verb.id}:5`) || 0) === 0
        ) {
          otherUnusedP5Verbs.add(p.verb.id);
        }
      }

      if (forceLesGens || (!hasLesGens && otherUnusedP5Verbs.size === 0)) {
        useLesGens = true;
        frenchPronoun = 'les gens';
        spanishPronoun = 'la gente';
        spanishFormIndex = 2; // en español «la gente» va en 3.ª persona del singular
      } else {
        const unusedP5 = ['ils', 'elles', 'les gens'].filter(
          (p) => !exactForms.has(`${verb.id}:${tenseId}:5:${p}`)
        );
        let chosenP5: string;
        if (unusedP5.length > 0 && unusedP5.length < 3) {
          chosenP5 = unusedP5[Math.floor(Math.random() * unusedP5.length)];
        } else {
          const r = Math.random();
          chosenP5 = r < 0.35 ? 'ils' : r < 0.7 ? 'elles' : 'les gens';
        }
        if (chosenP5 === 'ils') {
          frenchPronoun = 'ils';
          spanishPronoun = 'ellos';
        } else if (chosenP5 === 'elles') {
          frenchPronoun = 'elles';
          spanishPronoun = 'ellas';
          isFeminine3rd = true;
        } else {
          useLesGens = true;
          frenchPronoun = 'les gens';
          spanishPronoun = 'la gente';
          spanishFormIndex = 2;
        }
      }
      break;
    }
  }

  const esForm = esArray[spanishFormIndex];

  const isCompound =
    frenchKey === 'passe_compose' ||
    frenchKey === 'plus_que_parfait' ||
    frenchKey === 'futur_anterieur' ||
    frenchKey === 'conditionnel_passe';
  const isReflexive = Boolean(verb.reflexive);
  const hasEn = Boolean(verb.hasEn);

  let canonicalFrench = '';
  const acceptedFrenchForms: string[] = [];

  if (isCompound) {
    const auxForm = getAuxiliaryArray(verb.auxiliary, frenchKey)[conjugationIndex];
    const baseParticiple = verb.participePasse;
    const mascPluralPp = mascPluralParticiple(baseParticiple);
    const prefix = combinePronounAndVerb(frenchPronoun, auxForm, isReflexive, hasEn);

    if (verb.auxiliary === 'être') {
      if (personIndex === 2) {
        canonicalFrench = isFeminine3rd
          ? `${prefix} ${baseParticiple}e`
          : `${prefix} ${baseParticiple}`;
        acceptedFrenchForms.push(canonicalFrench);
      } else if (personIndex === 5) {
        canonicalFrench = isFeminine3rd
          ? `${prefix} ${baseParticiple}es`
          : `${prefix} ${mascPluralPp}`;
        acceptedFrenchForms.push(canonicalFrench);
      } else if (personIndex === 0 || personIndex === 1) {
        canonicalFrench = `${prefix} ${baseParticiple}`;
        acceptedFrenchForms.push(`${prefix} ${baseParticiple}`, `${prefix} ${baseParticiple}e`);
      } else if (personIndex === 3) {
        canonicalFrench = `${prefix} ${mascPluralPp}`;
        if (useOn) {
          acceptedFrenchForms.push(
            `${prefix} ${mascPluralPp}`,
            `${prefix} ${baseParticiple}es`,
            `${prefix} ${baseParticiple}`,
            `${prefix} ${baseParticiple}e`
          );
        } else {
          acceptedFrenchForms.push(`${prefix} ${mascPluralPp}`, `${prefix} ${baseParticiple}es`);
        }
      } else {
        // vous (plural or polite singular)
        canonicalFrench = `${prefix} ${mascPluralPp}`;
        acceptedFrenchForms.push(
          `${prefix} ${mascPluralPp}`,
          `${prefix} ${baseParticiple}es`,
          `${prefix} ${baseParticiple}`,
          `${prefix} ${baseParticiple}e`
        );
      }
    } else {
      canonicalFrench = `${prefix} ${baseParticiple}`;
      acceptedFrenchForms.push(canonicalFrench);
    }
  } else {
    const frSimpleArray = verb.fr[frenchKey as keyof typeof verb.fr] as string[];
    const frVerbForm = frSimpleArray[conjugationIndex];
    canonicalFrench = combinePronounAndVerb(frenchPronoun, frVerbForm, isReflexive, hasEn);
    acceptedFrenchForms.push(canonicalFrench);

    const altArray = verb.altFr?.[frenchKey as keyof NonNullable<VerbDefinition['altFr']>];
    if (Array.isArray(altArray)) {
      const altForm = combinePronounAndVerb(
        frenchPronoun,
        altArray[conjugationIndex],
        isReflexive,
        hasEn
      );
      if (!acceptedFrenchForms.includes(altForm)) {
        acceptedFrenchForms.push(altForm);
      }
    }

    if (frenchKey === 'subjonctif_present') {
      const quePrefix = STARTS_WITH_VOWEL_OR_MUTE_H.test(frenchPronoun) ? "qu'" : 'que ';
      for (const form of [...acceptedFrenchForms]) {
        const withQue = `${quePrefix}${form}`;
        if (!acceptedFrenchForms.includes(withQue)) {
          acceptedFrenchForms.push(withQue);
        }
      }
    }
  }

  const spanishPronounHint = needsSpanishSubjectHint(tenseId, personIndex)
    ? spanishPronoun
    : undefined;

  const baseTip =
    tenseId === 'passe_simple' || tenseId === 'passe_compose'
      ? tenseMeta.note
      : verb.disambiguationNote || tenseMeta.note;
  const grammarTip = useOn
    ? `«on» equivale a nosotros/as, pero se conjuga en 3.ª persona del singular. ${baseTip}`
    : useLesGens
      ? `En español «la gente» va en singular, pero en francés «les gens» siempre concuerda en 3.ª persona del plural. ${baseTip}`
      : baseTip;

  return {
    id: `${verb.id}-${tenseId}-${personIndex}-${Date.now()}`,
    verbId: verb.id,
    infinitive: verb.infinitive,
    spanishInfinitive: verb.spanishInfinitive,
    tenseId,
    frenchTenseKey: frenchKey,
    personIndex,
    frenchPronoun,
    isLesGens: useLesGens,
    spanishPrompt: esForm,
    spanishPronounHint,
    canonicalFrench,
    acceptedFrenchForms,
    grammarTip,
    impersonal: false,
  };
}

function normalizeFrench(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/\s*'\s*/g, "'")
    .replace(/[¡!¿?.,;:]/g, '')
    .replace(/\s+/g, ' ');
}

function stripAccents(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function evaluateAnswer(
  rawInput: string,
  question: PracticeQuestion,
  responseTimeMs: number,
  timedOut: boolean,
  currentSessionStreak: number
): EvaluationResult {
  const normalizedUser = normalizeFrench(rawInput);

  if (!normalizedUser) {
    return {
      isCorrect: false,
      isAccentIssue: false,
      timedOut,
      userAnswer: rawInput.trim(),
      canonicalAnswer: question.canonicalFrench,
      xpEarned: 0,
      responseTimeMs,
    };
  }

  const normalizedAccepted = question.acceptedFrenchForms.map(normalizeFrench);
  const isExactMatch = normalizedAccepted.includes(normalizedUser);

  if (isExactMatch) {
    let xp = 15; // base XP
    if (responseTimeMs <= 6000) xp += 5; // speed bonus
    if (currentSessionStreak >= 2) xp += 5; // combo bonus (3rd+ consecutive hit)

    return {
      isCorrect: true,
      isAccentIssue: false,
      timedOut,
      userAnswer: rawInput.trim(),
      canonicalAnswer: question.canonicalFrench,
      xpEarned: xp,
      responseTimeMs,
    };
  }

  const strippedUser = stripAccents(normalizedUser);
  const isAccentIssue = normalizedAccepted.some((acc) => stripAccents(acc) === strippedUser);

  return {
    isCorrect: false,
    isAccentIssue,
    timedOut,
    userAnswer: rawInput.trim(),
    canonicalAnswer: question.canonicalFrench,
    xpEarned: 0,
    responseTimeMs,
  };
}
