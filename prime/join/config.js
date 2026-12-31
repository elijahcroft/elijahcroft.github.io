// Where results live. The repository must be public for the progress and the claim button to work.
window.JOIN = {
  results: 'https://raw.githubusercontent.com/elijahcroft/daughter-pages/main/found.json',  // falls back to ./found.json
  claimRepo: 'elijahcroft/daughter-pages',   // GitHub issue claims; empty hides the button
  claimEmail: '',                            // an address the author reads; empty hides the button
  // Signing without an account. Empty inbox: finders send a line instead. sealKey is the PUBLIC half of the review key.
  inbox: 'https://script.google.com/macros/s/AKfycbyB0JdlWV9IHTXoODrv5-emq5pBLtrZjUyYdWwRUyOPFeRtBv5gKJC-WR-U6ckKWPbm/exec',   // the owner's inbox web app (daughter-pages/inbox/Code.gs); empty = finders send a line instead
  sealKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAikIl81JFT1XaRzDwVb6sy2SRRoYTGK2vZCgOr3pt3SStZzjXmeSYEgSudp6jVgRzT0weI8eAs6JV1VWbgcuU30+E7akuJuH8ed6JowF68yk5S9oY9+lb05xszEMZCQWUBdEGnY63yO+BFaF4frR9hUqwVbobCP/GXuSTZrSFKqIv8rOu2Q27xkKxfVqIPNtT3t+574VfcKtgrCadkY7WUAI52lJVnhqhfHdiax3T1Nz31MPfeTN30R2OJ8DeeWLLtD/RCZ2Y1BG+iigkaQHA9ndTD70xobNUcjox/TfTUVgHV5ICkyvuNwItoBcTjqAPwfAigPxxVYB/FUbLcn+jqQIDAQAB',
  backstop: 'January 10',
};
