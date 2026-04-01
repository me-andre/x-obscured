---
layout: default
---

# `<x-obscured>`

A "shimmer spoiler" Web Component that obscures inline text with animated WebGL noise.  
*Works in React, Vue, Angular — you name it — even <x-obscured><strong>plain HTML</strong>!</x-obscured>*

- Supports multi-line and text wrapping
- Framework-agnostic, zero dependencies
- Click-to-reveal with programmatic API
- Customizable density, speed, and color

## Examples

*Click any spoiler to reveal it.*

The password is <x-obscured>hunter2</x-obscured> — don't share it.

The winner of the competition was <x-obscured>definitely not who you'd expect</x-obscured>.

In the final chapter, <x-obscured>the protagonist discovers that the mysterious stranger was their long-lost sibling, and the treasure map actually led to their childhood home all along, which was a twist nobody saw coming</x-obscured>. It was quite the ending.

Name: <x-obscured>John Doe</x-obscured> · Phone: <x-obscured>+1 (555) 012-3456</x-obscured> · SSN: <x-obscured>123-45-6789</x-obscured>

The respondent chose <x-obscured>A</x-obscured>, but the correct answer was <x-obscured>B</x-obscured>.

Slow & sparse: <x-obscured density="0.5" speed="0.3">gentle secret</x-obscured> · Fast & dense: <x-obscured density="2" speed="3">chaotic secret</x-obscured>

<p style="color: #e87c5b;">This paragraph is orange, so the spoiler <x-obscured>matches the color automatically</x-obscured>.</p>

## Installing

```bash
npm install x-obscured
```

Or use a CDN:

```html
<script type="module" src="https://unpkg.com/x-obscured"></script>
```

## Usage

```html
<script type="module">
  import "x-obscured";
</script>

<p>
  The winner was <x-obscured>definitely not who you'd expect</x-obscured>
  — to everyone's surprise.
</p>
```

Just wrap any inline text. The component preserves layout and renders animated noise over it.

### React TLDR

```typescript
import "x-obscured";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

export default function Obscured({
  children,
  revealed = false,
}: {
  children: ReactNode;
  revealed?: boolean;
}) {
  return (
    <x-obscured {...(revealed ? { revealed: "revealed" } : {})}>
      {children}
    </x-obscured>
  );
}
```

## Attributes


| Attribute  | Type    | Default | Description                                                                         |
| ---------- | ------- | ------- | ----------------------------------------------------------------------------------- |
| `revealed` | boolean | —       | Set to anything to reveal                                                           |
| `density`  | number  | `1`     | Noise density multiplier                                                            |
| `speed`    | number  | `1`     | Animation speed multiplier                                                          |
| `color`    | string  | —       | Override color (inherits from parent)                                               |
| `expand`   | string  | `.25em` | Expands the render area beyond the text bounds by the given amount in any CSS units |


```html
<x-obscured density="2" speed="0.5" color="#e87c5b">secret</x-obscured>
```

## JavaScript API

```js
const el = document.querySelector("x-obscured");

el.reveal();  // reveal the content
el.obscure(); // obscure the content
el.toggle();  // toggle between revealed/obscured
```

### Events


| Event    | Fired when           |
| -------- | -------------------- |
| `reveal`  | Content becomes visible  |
| `obscure` | Content becomes obscured |


## How it works

The text stays in the DOM but is rendered transparent. A `<canvas>` is overlaid on top, and a GPU shader draws animated particles that obscure the content. The component figures out where each line of text is and only draws noise in those areas. Everything runs on the GPU, so it's fast and smooth.

## Browser support

Requires WebGL 1.0. Works in all modern browsers (Chrome, Firefox, Safari, Edge).

## License

MIT
