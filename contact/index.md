---
layout: site
title: contact
description: "How to reach Grace Woods: LinkedIn, Twitter, GitHub, or email, for projects, working together, or something she wrote."
nav: contact
permalink: /contact/
---
<header>
  <h1 class="page-title"><span class="slash">/</span>contact</h1>
  <div class="page-sub">reach out if you're</div>
  <ul class="reasons">
    <li><span class="slash">/</span>interested in a project i've built</li>
    <li><span class="slash">/</span>interested in working together</li>
    <li><span class="slash">/</span>want to talk about something i'm thinking or writing about</li>
  </ul>
</header>
{% assign L = site.data.links %}
<div class="contact-rows">
  {% if L.linkedin != "" %}<a class="contact-row" href="{{ L.linkedin }}"><span class="ic">{% include site/icon-linkedin.svg %}</span><span class="name">linkedin</span><span class="handle">{{ L.linkedin | remove: "https://www." | remove: "https://" }}</span><span class="go">→</span></a>{% endif %}
  {% if L.twitter != "" %}<a class="contact-row" href="{{ L.twitter }}"><span class="ic">{% include site/icon-twitter.svg %}</span><span class="name">twitter</span><span class="handle">@{{ L.twitter | split: "/" | last }}</span><span class="go">→</span></a>{% endif %}
  {% if L.github != "" %}<a class="contact-row" href="{{ L.github }}"><span class="ic">{% include site/icon-github.svg %}</span><span class="name">github</span><span class="handle">{{ L.github | remove: "https://" }}</span><span class="go">→</span></a>{% endif %}
  {% if L.email != "" %}<a class="contact-row" href="{{ L.email }}"><span class="ic">{% include site/icon-email.svg %}</span><span class="name">email</span><span class="handle">{{ L.email | remove: "mailto:" }}</span><span class="go">→</span></a>{% endif %}
</div>
