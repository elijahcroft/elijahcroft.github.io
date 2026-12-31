// Where results live. The repository must be public for the progress and the claim button to work.
window.JOIN = {
  results: 'https://raw.githubusercontent.com/elijahcroft/daughter-pages/main/found.json',  // falls back to ./found.json
  fresh: 'https://api.github.com/repos/elijahcroft/daughter-pages/contents/found.json',      // the same list, at most a minute old; 60 reads an hour for each visitor
  claimRepo: 'elijahcroft/daughter-pages',   // GitHub issue claims; empty hides the button
  claimEmail: '',                            // an address the author reads; empty hides the button
  // Signing without an account. Empty inbox: finders send a line instead. sealKey is the PUBLIC half of the review key.
  inbox: 'https://script.google.com/macros/s/AKfycbyB0JdlWV9IHTXoODrv5-emq5pBLtrZjUyYdWwRUyOPFeRtBv5gKJC-WR-U6ckKWPbm/exec',   // the owner's inbox web app (daughter-pages/inbox/Code.gs); empty = finders send a line instead
  sealKey: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxqw6EsmDVXBCUjd5VeJt3kqbKEX6cvxiD87YZvzXdXMR+2xJ7Kfa+fXixydFrG0HBulc1yDoWn0+fcU9oa16jiNs3q2ogRbywGZu3q6J7InymNvqTHO4ZZaFq1l+8fvmSBKadq/3kRmH8HQ93Pb5IulOjTaaMhFEy/3e9bjYiyseb6croIwmgpDypexNGDJaB6dZ3wnLUP6A5Lrw9NjFmblTzJWhrAVFMpd9TrUIdhNR1bTryRzgliuB2FYH4A2mzUXgmKrFycBIuFAWVs/PKJ6/YrMe4ETefU/phx4knJD3Lmo0otaocmW6fQuOz8YP96Lh4i0nQlC9CFEB0IfxpwIDAQAB',
  backstop: 'January 10',
};
