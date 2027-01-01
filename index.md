---
layout: default
title: VisionPlay - Home
description: Accessibility related software to meet special needs of visually impaired and blind people.
keywords: accessibility, visually impaired, games, screen readers, tts, ocr, tools, vision, Android
language: en
---

{% assign all_store_apps = "" | split: "" %}
{% if site.data.games %}{% assign all_store_apps = all_store_apps | concat: site.data.games %}{% endif %}
{% if site.data.ocr %}{% assign all_store_apps = all_store_apps | concat: site.data.ocr %}{% endif %}
{% if site.data.screen_readers %}{% assign all_store_apps = all_store_apps | concat: site.data.screen_readers %}{% endif %}
{% if site.data.tts %}{% assign all_store_apps = all_store_apps | concat: site.data.tts %}{% endif %}
{% if site.data.tools %}{% assign all_store_apps = all_store_apps | concat: site.data.tools %}{% endif %}
{% if site.data.vision %}{% assign all_store_apps = all_store_apps | concat: site.data.vision %}{% endif %}

{% assign total_apps = all_store_apps.size %}
{% assign new_apps = all_store_apps | where: "new", true | sort: "added_date" | reverse %}

# VisionPlay

Curated accessibility apps, screen readers, TTS engines, and audio games for visually impaired and blind users—collected from trusted sources and official app stores.

<p class="store-stats" role="status">
  <strong>Store Overview:</strong> 6 Categories, {{ total_apps }} Accessible Apps | <strong>Last Updated:</strong> {{ site.time | date: "%b %d, %Y" }}
</p>

{% include category-menu.html %}

{% include search-box.html %}

{% if new_apps.size > 0 %}
---

## New Arrivals &amp; Recent Updates ({{ new_apps.size }})

{% for app in new_apps limit:10 %}
  {% include app-card.html app=app index=forloop.index %}
{% endfor %}

{% if new_apps.size > 10 %}
<p>Showing the 10 most recent updates. Use the <strong>New Arrivals</strong> filter in the search bar above to view all {{ new_apps.size }} new apps.</p>
{% endif %}
{% endif %}

---

## What's New

{% if site.posts.size > 0 %}
<ul>
  {% for post in site.posts limit:5 %}
    <li>
      <strong>{{ post.date | date: "%B %d, %Y" }}:</strong>
      <a href="{{ post.url | relative_url }}">{{ post.title }}</a>
    </li>
  {% endfor %}
</ul>
{% else %}
<p>No recent updates yet.</p>
{% endif %}
