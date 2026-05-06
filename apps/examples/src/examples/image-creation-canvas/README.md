---
title: Image creation canvas
component: ./ImageCreationCanvasExample.tsx
category: use-cases
priority: 1
---

A local tldraw AI image-generation canvas with OpenAI or OpenAI-compatible API settings, prompt input, model selection, and artboard presets for official image-generation sizes, mainstream media ratios, and 2K / 4K layouts.

---

Use the provider settings to call OpenAI's Images API or a third-party OpenAI-compatible image endpoint from your local browser session. The artboard selector includes OpenAI's official generation sizes plus common publishing targets such as Instagram, TikTok / Shorts, YouTube thumbnails, social link cards, and 2K QHD and 4K UHD canvases.

OpenAI image models do not directly output 2K or 4K images. The 2K and 4K presets create high-resolution composition/export artboards and map generation requests to the nearest official OpenAI image size for the selected model.
