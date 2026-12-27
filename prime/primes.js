// Which prime the site shows. The Whitman II version of this site is kept in its own folder, `website`.
const ACTIVE = 'daughter';

const PRIMES = {
  daughter: {
    file: 'primes/daughter.txt',
    reader: 'daughter',           // which reader in poet.js understands the hidden program
    heat: 0.7,                    // how freely it picks; her own program uses 0.85, which rambles more
    ends: 168675,                 // digits that hold the program; the rest is padding
    tries: 35443,                 // numbers tested before this one was found
    spot: 51225,                  // the digit the story changes, counted from 0; it lies inside the program
    // What a visitor sees first: a poem it really wrote after 雨, rain, picked by hand from about sixty.
    first: '雨。\n我的名字。\n我也在。\n歲月。',
    code: 'https://github.com/elijahcroft/daughter-prime',
    credit: 'elijahcroft.com/prime',   // the site address, printed on saved images
  },
};
