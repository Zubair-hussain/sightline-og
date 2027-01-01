## What is an OG image?

An OG image (Open Graph image) is the picture that Facebook, LinkedIn, WhatsApp, Slack, Discord and X show when someone shares a link to your page. You choose it with one tag in the page's HTML, `og:image`. Without that tag, each app picks a picture itself or shows none.

## Put the picture on your page

1. Save the PNG and upload it to your website.
2. Add these lines inside `<head>`, with your own addresses:

```html
<meta property="og:title" content="48 hours in Lisbon">
<meta property="og:description" content="What to see first, and where to eat">
<meta property="og:url" content="https://example.com/lisbon">
<meta property="og:image" content="https://example.com/lisbon-og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Lisbon in 48 hours, a travel guide">
<meta name="twitter:card" content="summary_large_image">
```

3. Share the link with yourself, or run it through [Sightline's free OG checker](https://sightaud.com/tools/og-checker).

The [OG image size guide](og-image-size/) has the size and file limit for each app.

## How does it choose a design?

A small model, Sightline OG, reads your title. It picks one of 20 topics, one of 8 feelings and any colour you name. Code then draws the background, the illustration and your exact words. The model doesn't paint the picture, so it never misspells your title.

On 160 test titles it found the right topic __RIGHT__ of the time. When it gets yours wrong, choose the topic yourself. [See how it works](how-it-works/).

## Questions

### Is it free?

Yes. There is no account, no watermark and no limit. The code is open source under the MIT licence.

### Are my words uploaded?

No. The model and the drawing both run in your browser.

### Does it work in other languages?

Your title can be in any language. The model reads English only, so choose the topic yourself for the others.

### Can I make them in bulk?

Yes, from the command line. The [code on GitHub](https://github.com/Zubair-hussain/sightline-og) has a command that saves a PNG or SVG for each title.
