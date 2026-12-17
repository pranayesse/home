(() => {
  const parts = document.querySelectorAll('.sample button');
  const name = document.getElementById('part-name');
  const info = document.getElementById('part-info');
  const clean = document.getElementById('clean');
  const campaign = document.querySelector('[data-part="Campaign"]');
  const tips = {
    Destination: info.textContent,
    Path: 'The server receives /books. A path can reveal a topic you’re interested in, even if you never sign in.',
    Campaign: 'This tag labels the visit as coming from a newsletter. It travels with the URL when you forward it. This tag alone doesn’t identify a reader.',
    Fragment: 'The browser uses #science to jump within the page. It leaves this part out of the HTTP request, but scripts on the page can still read it.'
  };
  function select(button) {
    for (const part of parts) part.setAttribute('aria-pressed', String(button === part));
    name.textContent = button.dataset.part;
    info.textContent = tips[button.dataset.part];
  }
  for (const part of parts) part.onclick = () => select(part);
  clean.onclick = () => {
    campaign.hidden = !campaign.hidden;
    clean.textContent = campaign.hidden ? 'Restore the campaign tag' : 'Remove the campaign tag';
    select(campaign.hidden ? parts[1] : campaign);
    if (campaign.hidden) {
      name.textContent = 'Ready to share';
      info.textContent = 'The server still receives /books. Your copy opens the same section without passing along the newsletter label.';
    }
  };
})();
