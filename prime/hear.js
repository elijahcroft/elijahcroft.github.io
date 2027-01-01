// How she hears what people say. Used by the front page and by talk/, after words.js.
const HEAR = (() => {
// What she starts from: all of it in her words, or else the last word that says something, or else the nearest one she has.
// Returns her word, what she heard, and the English of her word. The last two are empty when she had words for all of it,
// and what she heard is null when nobody gave her a word.
const FILLER = new Set('a an the i im me my you your youre u we us our it its he she they them this that these those is are am was were be been do does did dont doing have has had can could will would should may like want wanna to of in on at for with from about and or but so if as not no yes very really just some any what whats who how when where why which there here please tell think know get got go going'.split(' '));
// Someone who only asks for a poem gets one that starts from a word she writes well from, a different one each time.
const POEM = /^(poem|poems|poetry|verse|haiku|rhyme|write|anything|something|surprise|random)$/;
const ASKING = new Set('writes written compose make made give show send share reply tell read say see hear need someone somebody anyone worthy good great nice cool better best favorite favourite short long little new another more one please pls plz thanks thank hi hey hello ok okay today ur youve ive id'.split(' '));
const HERS = [['雪', 'snow'], ['雨', 'rain'], ['風', 'wind'], ['夢', 'dream'], ['夜', 'night'], ['花', 'flower'], ['春', 'spring'], ['家', 'home']].sort(() => Math.random() - .5);
function opening(said) {
  const words = said.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || [];
  if (words.some(w => POEM.test(w))) {
    const about = words.includes('about') ? new Set() : ASKING;
    for (const w of words.filter(w => !FILLER.has(w) && !POEM.test(w) && !about.has(w)).reverse()) {
      const hers = herWord(w), [near, means, guess] = nearWord(w);
      if (hers || !guess) return [hers || near, w, hers ? w : means];
    }
    HERS.push(HERS.shift());
    return [HERS[0][0], null, HERS[0][1]];
  }
  const all = herWord(said);
  if (all) return [all, '', ''];
  const telling = (said.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || []).filter(w => !FILLER.has(w));
  if (telling.length > 1 || /\s/.test(said)) for (const w of telling.reverse()) {
    const hers = herWord(w); if (hers) return [hers, w, w];
    const [near, means, guess] = nearWord(w); if (!guess) return [near, w, means];
  }
  const [near, means, guess] = nearWord(said);
  return [near, guess ? '' : said, means];
}
// Why the poem begins somewhere else than what was said. The whole reason once, and only the word after that.
let explained = false;
function why(heard, means) {
  if (!means) return 'Rough translation.';
  if (heard === null) return `She started from “${means}”. Rough translation.`;
  const start = heard === means ? `She caught “${heard}” and started from there.` : heard ? `The closest she has to “${heard}” is “${means}”, so she started there.` : `Nothing she has comes close to that, so she started from “${means}”.`;
  const all = explained ? start : 'She only knows 383 Chinese characters. ' + start;
  explained = true; return all;
}
return { opening, why };
})();
