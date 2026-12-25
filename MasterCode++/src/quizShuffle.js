function secureIndex(max) {
  if (!Number.isInteger(max) || max < 1) throw new RangeError('max must be a positive integer');
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const range = 0x100000000;
    const limit = Math.floor(range / max) * max;
    const word = new Uint32Array(1);
    do cryptoApi.getRandomValues(word); while (word[0] >= limit);
    return word[0] % max;
  }
  return Math.floor(Math.random() * max);
}

export function shuffle(array, rng = secureIndex) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    if (!Number.isInteger(j) || j < 0 || j > i) throw new RangeError('rng must return an integer within the requested range');
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function stableOptionId(questionId, text) {
  // Text is unchanged curriculum data; this deterministic ID remains stable if source order changes.
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return `${questionId}-o${(hash >>> 0).toString(36)}`;
}

function normalizeQuestion(tuple) {
  if (tuple && !Array.isArray(tuple)) {
    return {
      ...tuple,
      options: tuple.options.map(option => ({ ...option })),
    };
  }
  const [prompt, texts, correctIndex, why, code, id, hint] = tuple;
  const options = texts.map(text => ({ id: stableOptionId(id, text), text }));
  return { id, prompt, options, correctOptionId: options[correctIndex]?.id, why, code, hint };
}

function correctLetters(questions) {
  return questions.map(question => question.options.findIndex(option => option.id === question.correctOptionId));
}

function isBalanced(questions) {
  const letters = correctLetters(questions);
  const counts = [0, 0, 0, 0];
  let run = 0;
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    if (letter < 0) return false;
    counts[letter]++;
    run = i > 0 && letter === letters[i - 1] ? run + 1 : 1;
    if (run > 2) return false;
  }
  const maxAllowed = Math.floor(letters.length / 2) || 1;
  return Math.max(...counts) <= maxAllowed && counts.filter(count => count > 0).length >= Math.min(4, letters.length);
}

function oneOptionShuffle(questions, rng) {
  return questions.map(question => ({
    ...question,
    options: shuffle(question.options, rng),
  }));
}

function balancedFallback(questions, rng) {
  const questionOrder = shuffle(questions, rng);
  const letterOrder = shuffle([0, 1, 2, 3], rng);
  return questionOrder.map((question, index) => {
    const correct = question.options.find(option => option.id === question.correctOptionId);
    const distractors = shuffle(question.options.filter(option => option.id !== question.correctOptionId), rng);
    const options = [...distractors];
    options.splice(letterOrder[index % letterOrder.length], 0, correct);
    return { ...question, options };
  });
}

export function buildAttempt(questions, rng = secureIndex) {
  const source = questions.map(normalizeQuestion);
  const order = shuffle(source, rng);
  for (let tries = 0; tries < 10; tries++) {
    const candidate = oneOptionShuffle(order, rng);
    if (isBalanced(candidate)) return candidate;
  }
  return balancedFallback(order, rng);
}
