---
layout: default
title: Submit an App - VisionPlay
description: Suggest an accessible Android app, screen reader, TTS engine, or audio game to be added to VisionPlay.
permalink: /submit-app/
language: en
---

# Submit an App to VisionPlay

Know an accessible Android app, screen reader, TTS voice engine, or audio game that helps blind and visually impaired users? Fill out the form below to suggest it for VisionPlay.

{% include category-menu.html %}

<form id="submit-app-form" class="search-section" aria-label="Submit an Application">
  <p>
    <label for="sub-app-name"><strong>App Name (Required):</strong></label>
    <input type="text" id="sub-app-name" required placeholder="e.g., Audio Game Hub">
  </p>

  <p>
    <label for="sub-app-category"><strong>Category (Required):</strong></label>
    <select id="sub-app-category" required>
      <option value="Games">Games</option>
      <option value="OCR">OCR</option>
      <option value="Screen Readers">Screen Readers</option>
      <option value="Text-to-Speech">Text-to-Speech</option>
      <option value="Tools">Tools</option>
      <option value="Vision">Vision</option>
    </select>
  </p>

  <p>
    <label for="sub-app-url"><strong>Play Store or GitHub Link (Required):</strong></label>
    <input type="url" id="sub-app-url" required placeholder="https://play.google.com/store/apps/details?id=...">
  </p>

  <p>
    <label for="sub-app-desc"><strong>Short Description &amp; Accessibility Notes (Required):</strong></label>
    <textarea id="sub-app-desc" rows="4" required placeholder="Briefly describe what the app does and how well it works with TalkBack or other screen readers."></textarea>
  </p>

  <p>
    <label for="sub-sender-name"><strong>Your Name (Optional):</strong></label>
    <input type="text" id="sub-sender-name" placeholder="Your name">
  </p>

  <button type="submit" class="voice-btn">Send App Suggestion via Email</button>
  <p id="submit-status" role="status" aria-live="polite"></p>
</form>

<script>
document.getElementById("submit-app-form").addEventListener("submit", function (e) {
  e.preventDefault();

  var name = document.getElementById("sub-app-name").value.trim().replace(/\s+/g, " ");
  var category = document.getElementById("sub-app-category").value;
  var url = document.getElementById("sub-app-url").value.trim();
  var desc = document.getElementById("sub-app-desc").value.trim().replace(/\s+/g, " ");
  var sender = document.getElementById("sub-sender-name").value.trim() || "A VisionPlay User";

  var safeName = name.replace(/"/g, '\\"');
  var safeDesc = desc.replace(/"/g, '\\"');

  var now = new Date();
  var today =
    now.getFullYear() + "-" +
    String(now.getMonth() + 1).padStart(2, "0") + "-" +
    String(now.getDate()).padStart(2, "0");

  var yamlEntry =
    '- name: "' + safeName + '"\n' +
    '  category: "' + category + '"\n' +
    '  description: "' + safeDesc + '"\n';

  if (url.indexOf("play.google.com") !== -1) {
    yamlEntry += '  playstore_url: "' + url + '"\n';
  } else {
    yamlEntry += '  apk_url: "' + url + '"\n';
    var ghMatch = url.match(/^https?:\/\/github\.com\/([^\/]+\/[^\/]+)/i);
    if (ghMatch && ghMatch[1]) {
      yamlEntry += '  github_repo: "' + ghMatch[1] + '"\n';
    }
  }

  yamlEntry +=
    '  new: true\n' +
    '  added_date: "' + today + '"';

  var subject = "New App Submission for VisionPlay: " + name;
  var body =
    "Hi Abhishek,\n\n" +
    "I would like to suggest a new app for VisionPlay:\n\n" +
    yamlEntry + "\n\n" +
    "Submitted by: " + sender;

  document.getElementById("submit-status").textContent = "Opening your email app with the pre-filled submission...";
  window.location.href =
    "mailto:Abhishekdey297@yahoo.com?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);
});
</script>
