---
layout: site
title: Grace Woods
nav: home
---
<header class="hero">
  <h1>Grace Woods</h1>
  <div class="lines"><span>human · neuroengineer · applied physicist</span><span>san francisco bay area, ca</span></div>
</header>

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
