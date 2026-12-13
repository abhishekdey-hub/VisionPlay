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
{% assign new_apps = all_store_apps | where: "new", true | sort_natural: "name" %}

{% include category-menu.html %}

# VisionPlay

Curated accessibility apps, screen readers, TTS engines, and audio games for visually impaired and blind users—collected from trusted sources and official app stores.

<p class="store-stats" role="status">
  <strong>Store Overview:</strong> 6 Categories, {{ total_apps }} Accessible Apps
</p>

{% include search-box.html %}

{% if new_apps.size > 0 %}
---

## New Arrivals &amp; Recent Updates ({{ new_apps.size }})

<ul>
  {% for app in new_apps %}
    {% assign cat_path = "/" %}
    {% case app.category %}
      {% when "Games" %}{% assign cat_path = "/games/" %}
      {% when "OCR" %}{% assign cat_path = "/optical-character-recognition/" %}
      {% when "Screen Readers" %}{% assign cat_path = "/screen-readers/" %}
      {% when "Text-to-Speech" %}{% assign cat_path = "/text-to-speech/" %}
      {% when "Tools" %}{% assign cat_path = "/tools/" %}
      {% when "Vision" %}{% assign cat_path = "/vision/" %}
    {% endcase %}
    <li>
      <a href="{{ cat_path | relative_url }}#{{ app.name | slugify }}">
        <strong>{{ app.name }}</strong>
      </a>
      <span class="new-badge">New</span>
      <br>
      <span class="app-meta"><strong>Category:</strong> {{ app.category }}</span> — {{ app.description }}
    </li>
  {% endfor %}
</ul>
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
