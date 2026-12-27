// "Back" returns to the exact spot people left, when they came from another page of this site.
// Otherwise the link's own address is used, which is the row of pictures on the front page.
document.getElementById('home').addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || history.length < 2 || !document.referrer) return;
  if (new URL(document.referrer).host === location.host) { e.preventDefault(); history.back(); }
});
