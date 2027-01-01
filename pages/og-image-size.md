---
title: "OG Image Size in 2027: 1200 x 630 and Every Limit"
description: "Make your og:image 1200 x 630 pixels, PNG or JPEG, under 5 MB. Size and file limits for Facebook, LinkedIn and X, the tags to copy, and fixes that work."
---
# What size should an OG image be?

**Make it 1200 x 630 pixels, as a PNG or JPEG, under 5 MB.** That one file works for the large link preview on Facebook, LinkedIn and X.

## OG image size for each app

| App | Recommended | Smallest | Largest file |
|---|---|---|---|
| Facebook | 1200 x 630 | 200 x 200. Under 600 x 315 the picture is shown much smaller | 8 MB |
| LinkedIn | 1200 x 627 | 1200 x 627 | 5 MB |
| X, large card | 1200 x 630 | 300 x 157 | 5 MB |

The Facebook numbers are from [Meta's guide to images in link shares](https://developers.facebook.com/docs/sharing/webmasters/images) and the LinkedIn numbers from [LinkedIn's help page](https://www.linkedin.com/help/linkedin/answer/46687). The X numbers are the ones most guides repeat; we didn't find them on an X page. Checked on 1 January 2027.

Keep words and faces away from the edges. Some apps crop the picture a little, and small screens shrink it, so use few words in large letters.

## The tags to copy

```html
<meta property="og:image" content="https://example.com/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="What the picture shows, in one sentence">
<meta name="twitter:card" content="summary_large_image">
```

- Use the full address, starting with `https://`. A short path such as `/og-image.png` fails in several apps.
- Add the width and height. Facebook can then show the picture the first time a link is shared.
- X reads `og:image` too, so it only needs the `twitter:card` line.

## Why is my OG image not showing?

- **The app kept an old copy.** Facebook stores pictures by address, so give a changed picture a new file name. Then press "Scrape Again" in the [Sharing Debugger](https://developers.facebook.com/tools/debug/). LinkedIn has the [Post Inspector](https://www.linkedin.com/post-inspector/).
- **The tags are added by JavaScript.** Most link previews read only the HTML that the server sends. Put the tags there.
- **The picture can't be reached.** Open its address in a private window. A login page or an error there means the apps see it too.
- **It is the wrong kind of file.** PNG and JPEG work everywhere. SVG doesn't, and WebP is less certain.
- **It is too heavy.** Chat apps may skip large files. Under 600 KB is a safe aim.

[Sightline's free OG checker](https://sightaud.com/tools/og-checker) reads the tags of a page and shows what is missing.

## Sizes for posts and stories

These are for pictures that you upload yourself. They are not used for link previews.

| Where | Size |
|---|---|
| Square post | 1080 x 1080 |
| Portrait post | 1080 x 1350 |
| Story | 1080 x 1920 |
| Pinterest pin | 1000 x 1500 |

The [OG image generator](./) makes all of these from the same title.
