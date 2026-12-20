// Shared page behaviour: navbar and score rendering.
(function () {
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('stuck', window.scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  window.renderScore = function (el, result, upTo) {
    const shown = upTo === undefined ? result.reasons : result.reasons.slice(0, upTo);
    const total = upTo === undefined ? result.score : shown.reduce((s, r) => s + r.points, 0);
    const verdict = total >= 60 ? 'NO-GO' : total >= 30 ? 'CAUTION' : 'GO';
    el.querySelector('[data-score]').textContent = total;
    const tag = el.querySelector('[data-verdict]');
    tag.textContent = verdict;
    tag.className = 'tag ' + verdict;
    const list = el.querySelector('[data-reasons]');
    list.replaceChildren(...shown.map((r) => {
      const li = document.createElement('li');
      for (const text of ['+' + r.points, r.label, r.source || '']) {
        const span = document.createElement('span');
        span.textContent = text;
        li.append(span);
      }
      li.firstChild.className = 'num';
      li.lastChild.className = 'num';
      return li;
    }));
  };
})();
