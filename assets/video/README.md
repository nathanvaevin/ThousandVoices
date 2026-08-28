# Chapter footage

Drop clips here, then point the matching chapter at one by adding `data-src`
to its `.chapter` element in `index.html`:

```html
<section class="chapter" id="ch1" data-src="assets/video/ch1.mp4">
```

The video fades over the procedural canvas once it can play. The camera keeps
running underneath, so the grade and every transition are unaffected — chapters
can be swapped in one at a time.

| File | Chapter | Shot |
| --- | --- | --- |
| `ch1.mp4` | 1 | Fire, full and alive, dark surroundings, close and warm |
| `ch2.mp4` | 2 | The same pit, cold — grey ash, no flame |
| `ch3.mp4` | 3 | Close-up ember glow |
| `ch4.mp4` | 4 | The ember centred, small and dim |
| `ch5.mp4` | 5 | Wide, people gathered around a full fire |
| `ch6.mp4` | 6 | A single face lit by firelight |
| `introduction.mp4` | — | The 60–90s introduction film on the main site |

Seamless 5–15s loops, muted, H.264 MP4. Keep them small — they autoplay on
mobile data. Aim under 3 MB each; 1080p at a low-ish bitrate is plenty, since
every chapter is heavily graded and vignetted on top.
