// work / life filter chips on the projects and writing indexes
(function () {
  var group = document.querySelector('.filters');
  if (!group) return;
  var rows = document.querySelectorAll('.rows .row');
  group.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    group.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('is-on', c === b); });
    var f = b.dataset.filter;
    rows.forEach(function (r) { r.hidden = f !== 'all' && (' ' + r.dataset.tags + ' ').indexOf(' ' + f + ' ') < 0; });
  });
})();
