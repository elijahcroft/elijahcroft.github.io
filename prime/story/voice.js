// Runs her away from the page, so the picture keeps moving while she thinks.
importScripts('../words.js', '../poet.js');
let model;
onmessage = async ({ data }) => {
  try {
    if (data.digits) { model = (await openPrime(data.digits, data.reader)).model; postMessage({ ready: true }); }
    else postMessage({ id: data.id, text: await poem(model, data.word, data.heat, data.lines) });
  } catch (err) { postMessage({ id: data.id, error: String(err) }); }
};
