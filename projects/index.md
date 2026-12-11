---
layout: site
title: projects
description: "Projects by Grace Woods, for work and for fun, tagged work or life."
nav: projects
permalink: /projects/
---
<header>
  <h1 class="page-title"><span class="slash">/</span>projects</h1>
  <div class="page-sub">things i build, for work and for fun</div>
</header>
{% include site/filters.html %}
<div class="rows">
  {% for p in site.data.projects %}
    {% include site/item-row.html url=p.url title=p.title desc=p.desc tags=p.tags date=p.date %}
  {% endfor %}
</div>
