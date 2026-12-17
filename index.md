---
layout: site
title: "grace woods · neuroengineer & applied physicist"
head_title: "grace woods · neuroengineer & applied physicist"
description: "Grace Woods is a neuroengineer and applied physicist (PhD, Stanford) in the San Francisco Bay Area who likes building things and helping people."
nav: home
traces: field
---
<div class="trace-field field-a" aria-hidden="true"></div>
<header class="hero">
  <h1>Grace Woods</h1>
  <div class="lines"><span>human · neuroengineer · applied physicist</span><span>san francisco bay area, ca</span></div>
</header>

<div class="trace-field field-b" aria-hidden="true"></div>

<div class="previews">
  <section>
    <div class="label">writing</div>
    {% for post in site.posts limit: 2 %}
      {% assign d = post.date | date: "%Y.%m.%d" %}
      {% assign desc = post.description | default: post.excerpt | strip_html | truncatewords: 14 %}
      {% include site/item-row.html url=post.url title=post.title desc=desc tags=post.tags date=d %}
    {% endfor %}
  </section>
  <section>
    <div class="label">projects</div>
    {% for p in site.data.projects limit: 2 %}
      {% include site/item-row.html url=p.url title=p.title desc=p.desc tags=p.tags date=p.date %}
    {% endfor %}
  </section>
</div>

<script>
  // Mockup: ?field=a (upper right, default) or ?field=b (band under the header).
  (function () {
    var v = new URLSearchParams(location.search).get('field') === 'b' ? 'b' : 'a';
    document.body.classList.add('tf-' + v);
    document.querySelector('.field-' + v).setAttribute('data-trace-field', '');
    // ?depth=1: tilt the field into the screen.
    if (new URLSearchParams(location.search).get('depth') === '1') { document.body.setAttribute('data-traces-depth', ''); document.body.classList.add('tf-depth'); }
  })();
</script>
