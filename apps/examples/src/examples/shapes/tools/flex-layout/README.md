---
title: Flex layout shape
component: ./FlexLayoutExample.tsx
category: shapes/tools
priority: 2
keywords: [custom shape, flexbox, layout, frame, children, BaseFrameLikeShapeUtil]
---

A custom frame-like shape that lays out children with CSS flexbox.

---

This example shows a custom shape that can contain child shapes and arrange them with the browser's flexbox layout engine. The only editable layout option is the direction: horizontal or vertical.

The layout shape grows and shrinks to fit its children. When you drag shapes over the layout, it behaves like a frame: the shape is only reparented on pointer-up, while the layout shows a blue hint and an insertion line. Dragging a child out shows an exit line and drops it back onto the page on pointer-up.
