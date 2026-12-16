---
published: true
name: re-collect
description: personal visual inspiration library
thumbnail: recollect1.png
images: [recollect1.png, recollect2.png, recollect3.png, recollect4.png, recollect5.png]
github: https://github.com/refact0r/re-collect
website: https://collect.refact0r.dev
date: 2026-02-19
---

<script>
    import CaptionImage from '#lib/components/CaptionImage.svelte';
</script>

re-collect is a personal visual inspiration library. It's inspired by [Are.na](https://are.na), and built on SvelteKit + Convex + R2 + Workers.

## why

For many years, I've maintained a Google Keep list of websites I think have cool designs. I wanted a more organized way to access and view them. I tried Are.na, but the free tier is quite limited. So I decided to build my own. The original idea was for web design inspiration, but the app worked for any kind of visual content, so I naturally extended the scope.

Part of the appeal was wanting to refine my aesthetic taste. Having everything in one place makes it easier to revisit inspiration (hence the name, re-collect). It also was a good excuse to pick up some new tech (Convex, R2) and experiment with new agentic coding tools.

## the app

The app is a pretty standard SvelteKit SPA. I heard good things about Convex, so I decided to go with it over Supabase. The realtime features are maybe a bit overkill for this type of app, but overall the dev experience was really good. Part of that is because Convex keeps a lot of the database functions in your codebase, so AI agents are effective at using it.

For image storage, I went with R2 because of zero egress fees and explicit Convex support. At first I kept the bucket private, which meant image URLs changed every time you fetched them, and I had to build a cache system on the frontend to avoid constantly reloading images. Now images are served from a public domain with permanent URLs, so the browser handles caching on its own.

One of the best features of Are.na is that it automatically screenshots links you paste. To replicate this feature, I built a Cloudflare Worker that uses Puppeteer to visit the website and take a screenshot. It works, but there are some challenges I have yet to figure out. For one, I would like to detect when a website's loading animation finishes so I can take the screenshot faster, instead of waiting a long fixed timeout every time. I also want to be able to automatically close cookie popups for a cleaner screenshot.

## evil masonry grids

Probably the hardest part of the project was building a masonry image grid that supported drag and drop reordering, kinda like what Pinterest has. It's a deceptively difficult problem because the rigid rules of a masonry layout are at odds with unpredictable user intent. Masonry layouts work by placing the next item into the shortest available column. This immediately creates a challenge: you cannot know the true height of an item until it is rendered to the DOM, so you have to estimate it.

My first version estimated everything. Images are easy, since their dimensions are stored in the database, but for text cards I was literally guessing how many characters fit on a line. Later I switched to [Pretext](https://github.com/chenglou/pretext), which calculates the height of text without touching the DOM. It was much more accurate, but I still had to mirror every bit of padding, border, and line height from the CSS in my layout code.

The current version just measures the real thing. Every card is absolutely positioned in one big list, and a single `ResizeObserver` reports their actual heights. A rough estimate fills in until a card has been measured, which usually takes less than a frame. This fixed another problem too: each column used to be its own list, so a card that switched columns was destroyed and recreated, image and all. Now it's the same element with a new position, which also means it can be animated.

But the bigger issue is the drag and drop UX. When you drag an item to a certain spot, you expect it to end up there. But you can't simply move it to a different column, because the layout decides the columns, and all you control is the order of the items. Changing the order makes the items after it reflow, so the items surrounding the spot you were aiming for could change, and the one you dropped might not even land there. You have to find the place in the order that puts the item where the user wants it after everything has reflowed.

My initial approach calculated the drop position spatially, but the resulting drop preview rarely matched the final sorted layout. The best solution I found was to run the full layout algorithm every time the drop target changes, injecting a placeholder item to calculate the exact future state. While this guarantees the preview matches the end result, it means you physically cannot drop items into certain visual spaces, because the layout algorithm forbids those arrangements.

Some smaller details made it feel a lot better. The drop target follows the edges of the card you're dragging instead of your cursor, so it doesn't matter where you grabbed it. The other cards glide to their new spots, so you can actually follow what moved. Ultimately, I don't think there is an elegant solution to this problem. Even Pinterest's implementation feels janky a lot of the time.

## atlas and patterns

I wanted to see my whole library at once and get a different perspective on how everything in it relates. Collections only show how I think things should be categorized. The atlas ignores them and arranges everything by how it looks, on one big map you can pan and zoom.

Every image goes through an embedding model (EmbeddingGemma 2 on Workers AI), which turns it into a vector of 768 numbers. Images that look alike end up with similar vectors. Then [UMAP](https://umap-learn.readthedocs.io) squashes those 768 dimensions down to 2 while trying to keep neighbors together, and that's the map. The same embeddings are also used to power search, so you can find things that match the semantic meaning of a query.

The annoying thing about UMAP is that only relative distances matter. If you add a single item, you could get almost the same map, but rotated or flipped. That's a bad experience because you won't be able to remember where things are. So every new layout gets aligned to the previous one with a Procrustes transform, which finds the rotation, reflection, and scale that best line up the items they have in common.

The labels on the map come from k-means clustering and the style tags an LLM adds to each item when it's saved. Naming each region after its most common styles doesn't really work, because half of them would be called "minimalist". Instead, it looks for styles that are more common in that region than in the rest of the library, which gives better names like "brutalist · swiss" or "monochrome · terminal".

<CaptionImage image="recollect-atlas.webp" alt="the &quot;post-internet · constructivist&quot; region of my atlas, with its 16 items outlined." sizes="50rem" loading="lazy" />

You can filter the map by color, style, collection, or date. You can also rearrange the whole thing into a color wheel, or hit play and watch the library replay the items you added over time.

The patterns page takes the same data and presents a more organized summary of taste. It shows your main regions, recent trends, and a force-directed graph of which styles tend to appear together. It also lists the typefaces used by the sites you've saved (the screenshot worker also reads pages' fonts).

## discover

The discover feed is for finding new things to save. It's pretty simple right now: every six hours, a cron job checks 16 hand-picked sources, such as Awwwards, Siteinspire, Typographic Posters, and a bunch of Are.na channels. Sorting only by date would let busy sources dominate, so the feed alternates between sources. When you add something, its image gets copied to R2 and it becomes a normal item in your library.

## thoughts

With AI making it increasingly easy to build things, I've been thinking a lot about the importance of good taste and how to develop it. I think a lot of it comes from exposure to good examples, but I've also wanted to be more deliberate about understanding what I like and why.

In that sense, the atlas and patterns pages have been particularly interesting to play around with. In the past, if you asked me to describe my aesthetic preferences, it would have been hard for me to put it into words. So these pages have given me a better understanding of what I like. I'm curious to see how that changes as I collect more things over time.

It's also been nice to have a personal project where I can freely indulge every feature idea I have. I started out wanting a better way to organize some bookmarks and somehow ended up learning about dimensionality reduction algorithms.
