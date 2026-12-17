// Find each star once, in a different order each round.
(() => {
  const stars = [...document.querySelectorAll('.stars a')];
  const play = document.querySelector('#play');
  const note = document.querySelector('#game-note');
  let remaining = [];
  let mistakes = 0;

  function prompt(prefix = '') {
    note.textContent = prefix + 'Find ' + remaining[0].textContent + ' · ' +
      (stars.length - remaining.length) + '/' + stars.length;
  }
  function finish(message) {
    remaining = [];
    play.textContent = 'Play again';
    note.textContent = message;
    stars.forEach(s => s.classList.remove('found'));
  }
  play.onclick = () => {
    if (remaining.length) return finish('Pick a star to explore an interest.');
    mistakes = 0;
    remaining = [...stars];
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
    }
    play.textContent = 'End game';
    prompt();
  };
  stars.forEach(star => star.addEventListener('click', e => {
    if (!remaining.length) return;
    e.preventDefault();
    if (star !== remaining[0]) {
      mistakes++;
      return prompt('Try again! ');
    }
    star.classList.add('found');
    remaining.shift();
    if (remaining.length) prompt();
    else finish('All stars connected! ' + (mistakes ? mistakes + ' missed picks.' : 'Perfect round.'));
  }));
})();
