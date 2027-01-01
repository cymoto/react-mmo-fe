# The new game book's story

The big book that will open when a new game starts (for now only a preview, see *Seeing it*) tells a short story, then has you write your
character's and your kingdom's names. The story is a plain list of pages in
[`newGameBook.ts`](newGameBook.ts) (`NEW_GAME_BOOK_PAGES`). **Adding a page means adding one entry
to that list, and nothing else.** The book works out the rest by itself
(`src/ui/info/previews/newGameBook.ts`):

- the pages go two to an open spread, left then right, in the order they're listed;
- page numbers count up from 1 on the first left page;
- Next / Back, the arrow keys and the page-turn animation go through every spread;
- if the last story page lands on the left, it gets a blank page facing it (no number printed);
- the names spread always comes last, after the story.

## How to add one: a page

Copy this into `NEW_GAME_BOOK_PAGES`, where you want it in the story:

```ts
  {
    title: 'The Old Road', // optional: a heading at the top of the page
    paragraphs: [
      'The first paragraph.',
      'The second paragraph. Add as many as fit.',
    ],
    picture: '/art/book/old-road.png', // optional: the file public/art/book/old-road.png
  },
```

Only `paragraphs` is needed; leave `title` and `picture` out when the page has none (the same example is in a comment above `NEW_GAME_BOOK_PAGES`):

```ts
  { paragraphs: ['Just words on this page.'] },
```

A picture is drawn above the words, centred, up to 35% of the page's height, with hard pixel
edges (any size of PNG works; a pixel-art picture about 160 x 90 looks right). Put the file in
`public/art/book/` and give its path from the site's root (`public/` is the root, so
`public/art/book/old-road.png` is `'/art/book/old-road.png'`).

## How much fits on a page

A page holds at most **550 letters** (`STORY_PAGE_MAX_LETTERS` in `newGameBook.ts`). Spaces and
punctuation count. A title takes the room of 60 letters (`STORY_TITLE_LETTERS`) and a picture the
room of 220 (`STORY_PICTURE_LETTERS`), so a page with both has 270 letters left for its paragraphs.
These are guesses for the book at its full width (about 16 lines of 42 letters), kept a little
under that because the book shrinks on smaller screens. If a page runs over, split it into two.

## The check

`npm run check-content` (just the content, in a few seconds) and `npm test` run the story book check (`src/ui/info/previews/tests/storyBookCheck.test.ts`, rules in
`src/ui/info/previews/storyBookCheck.ts`). It fails with a clear message naming the page when:

- the story has no pages,
- a page has no paragraphs, an empty paragraph or an empty title,
- a page is too long to fit (it says how long it is and the limit),
- a page's picture has no file (it says where to put it).

## Seeing it

Info > Previews > New game book (admins only). Open the book with "Open the book" and turn the
pages with Next / Back or the arrow keys. It's only a preview for now and saves nothing.

The cover's title and subtitle are `NEW_GAME_BOOK_TITLE` and `NEW_GAME_BOOK_SUBTITLE` in the same
file. The names spread's words are in `src/ui/info/previews/NewGameBookPreview.tsx`.
