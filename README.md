<a href="https://kyanitehq.github.io/safe-contact/">
<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset=".github/banner-phone-dark.svg">
  <source media="(max-width: 600px)" srcset=".github/banner-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset=".github/banner-dark.svg">
  <img alt="safe-contact by KyaniteLabs. Two stacked plates: the lit upper plate for people shows the real email address, and the lower plate for bots shows a made-up address copied letter by letter." src=".github/banner-light.svg">
</picture>
</a>

# safe-contact

Show your email address and phone number to people, not to spam bots.

Bots scrape web pages for addresses and sell them to spammers. `safe-contact` keeps the address out of your page's code: the HTML holds a made-up one, so a bot that takes it gets a wrong address. People see the real address as soon as the page is on screen, and the moment they point at it, focus it or tap it, the link becomes a real `mailto:` link. It looks and works like a normal link, and one click opens the mail app.

**[Live demo](https://kyanitehq.github.io/safe-contact/)** · 0.6 KB browser script · no CSS · works with a strict Content Security Policy · React, plain HTML or a CLI

```html
<!-- What bots see in the HTML: a made-up address -->
<a href="#" data-safe-contact="bW9jLmV0aXNy…" aria-label="Email address, activate to show"><span aria-hidden="true">ian@mint-elm.net</span></a>

<!-- What people see once the page is on screen: you@yoursite.com. The page text still holds the decoy. -->
<a href="#" data-safe-contact="bW9jLmV0aXNy…" aria-label="Email address, activate to show"><span aria-hidden="true">ian@mint-elm.net</span></a>

<!-- After they hover, focus or tap it: -->
<a href="mailto:you@yoursite.com">you@yoursite.com</a>
```

## Pick your setup

| Your site | Use | Address reaches the browser? |
|---|---|---|
| React with server components (Next.js App Router, or another React Server Components framework) | [`<Email>`, `<Phone>`, `<Sms>`](#react-with-server-components) | No |
| React, client-only (Vite, CRA) or data passed as props from the server (Next.js Pages Router, Remix loaders) | [`<SafeContact data>`](#react-client-side) | No |
| Any HTML page (static site, WordPress, Webflow, hand-written HTML) | [The CLI and a script tag](#any-html-page) | No |
| HTML built on a server or at build time (Astro, Eleventy, Express, SvelteKit, Vue SSR) | [`render()` and a script tag](#html-built-by-your-code) | No |

## Install

```sh
npm install safe-contact
```

## React with server components

Use `<Email>`, `<Phone>` and `<Sms>` in a **server component** (a file without `"use client"`). They scramble the address on the server; only the scrambled value is sent to the browser.

```tsx
import { Email, Phone, Sms } from "safe-contact/react";

export default function ContactPage() {
  return (
    <p>
      Write to <Email address="you@yoursite.com" />,
      call <Phone number="+1 555 0100" />,
      or <Sms number="+1 555 0100" body="Hi!">send a text</Sms>.
      <Email address="you@yoursite.com" subject="Hello" className="button">Email us</Email>
    </p>
  );
}
```

Nothing else to set up: no provider, no script tag, no CSS.

## React, client-side

If the component runs in the browser (a `"use client"` file, a Vite app, or a Next.js Pages Router page), an address written in the code or passed as a prop ends up in your JavaScript or in the page's JSON. Pass a scrambled value instead.

Scramble once, on your machine:

```sh
npx safe-contact you@yoursite.com --data
# bW9jLmV0aXNydW95QHVveTpvdGxpYW0KbW9jLmV0aXNydW95QHVveQ==
```

```tsx
import { SafeContact } from "safe-contact/react";

<SafeContact data="bW9jLmV0aXNydW95QHVveTpvdGxpYW0KbW9jLmV0aXNydW95QHVveQ==" />
<SafeContact data="bW9jLmV0aXNydW95…">Email us</SafeContact>
```

Or scramble on the server and pass the result as a prop (for example in `getStaticProps` or a loader):

```ts
import { encode, mailto } from "safe-contact";

export function getStaticProps() {
  return { props: { contact: encode(mailto("you@yoursite.com")) } }; // never the plain address
}
```

## Any HTML page

Print the HTML for your link:

```sh
npx safe-contact you@yoursite.com
npx safe-contact you@yoursite.com --label "Email us" --subject "Hello"
npx safe-contact you@yoursite.com --label "Email us" --placeholder-href "#email-note"
npx safe-contact "+1 555 0100"
npx safe-contact "+1 555 0100" --sms --body "Hi!"
```

Paste the printed `<a …>` where the link should go. Then add this once per page, anywhere:

```html
<script src="https://unpkg.com/safe-contact/dist/auto.js" defer></script>
```

## HTML built by your code

On the server or at build time, `render()` returns the same HTML the CLI prints:

```js
import { render, mailto, tel, sms } from "safe-contact";

render(mailto("you@yoursite.com"));
render(mailto("you@yoursite.com", { subject: "Hello" }), { label: "Email us" });
render(tel("+1 555 0100"));
render(sms("+1 555 0100", "Hi!"));
render(mailto("you@yoursite.com"), { label: "Email us", placeholderHref: "#email-note" });
```

Insert the string as raw HTML (it is already escaped), and load the browser part once per page: the script tag above, or `import "safe-contact/auto";` in your client bundle.

Before the reveal the link points at `#`. Give `placeholderHref` an in-page link instead, such as a note that tells visitors without JavaScript why there is no address, and a click lands there. It must start with `#`; anything else throws a `TypeError`. React's components take the same `placeholderHref` prop.

## Rules that keep the address hidden

These matter more than which setup you pick. They are the usual mistakes:

1. **Write the plain address only in server-side code.** Not in a `"use client"` file, not in props that are sent to the browser, not in `getStaticProps` or loader data, not in client-side environment variables.
2. **Don't leave it anywhere else on the page.** Check the `<title>`, meta tags, JSON-LD (`"email": …`), `alt` text, footer, and `mailto:` links elsewhere. One plain copy defeats the rest.
3. **Load the browser part once per page when you use `render()` or the CLI.** Without it people see the decoy, and clicking only jumps to the top of the page, or to the `placeholderHref` you set. React components need no script.
4. **In React, use the components, not the printed HTML.** `<SafeContact data>` gives the same result and handles the reveal inside React.

## How it works

1. The HTML holds a decoy in place of the address: a common name at a made-up two-word or word-and-number domain ending in .com, .net or .org (`ian@mint-elm.net`), so it looks ordinary. For a phone number it is random digits after `+0`, a country code that does not exist. A bot that harvests the HTML gets a wrong address.
2. As soon as the page is on screen, the script draws the real address over the decoy in a closed shadow root, a part of the page that page scripts and text searches do not see. People read it normally; the page text still holds the decoy, so a bot that runs the page and reads its text finds the decoy too.
3. The real link is scrambled in the `data-safe-contact` attribute (the address and link, reversed, then base64). The `href` is `#` (or your `placeholderHref`), so there's no `mailto:` link to find, yet browsers and your CSS treat it as a normal link.
4. When someone hovers, focuses, taps or clicks, it becomes a real `mailto:`, `tel:` or `sms:` link just before the click lands. Copying the text copies the real address.

The decoy is derived from the address, so the same address always gets the same decoy (server and client render alike, builds stay reproducible), and it is as long as the real text, so nothing moves when the real one is drawn.

**Accessibility.** Screen readers hear "Email address, activate to show" or "Phone number, activate to show" (set your own with `hint`, e.g. for other languages). Keyboard users can tab to the link; focusing it reveals it.

**Styling.** Hidden and revealed links are both `<a href>`, so your link styles apply to both. Target hidden ones with `a[data-safe-contact]`.

**Without JavaScript** the decoy stays on screen, and clicking it only jumps to the top of the page, or to your `placeholderHref`.

**Limits.** No trick stops a bot built to beat it. Most harvesters read raw HTML, and take home the decoy; some run the page in a headless browser, and find the decoy too; very few hover over every link. This stops all but the last kind. It hides addresses from harvesters. It does not filter spam or hide an address that is already public elsewhere.

## API

### `safe-contact/react`

```ts
<Email address: string subject?: string body?: string cc?: string | string[] bcc?: string | string[] {...LinkProps} />
<Phone number: string {...LinkProps} />
<Sms number: string body?: string {...LinkProps} />
<SafeContact data: string {...LinkProps} />   // data from encode() or `npx safe-contact <address> --data`

LinkProps = every <a> prop except href, plus:
  children?: ReactNode   // shown instead of the address, e.g. "Email us"
  hint?: string          // what screen readers hear before the reveal
  placeholderHref?: `#${string}`  // where the link points before the reveal, e.g. "#email-note"
```

`<Email>`, `<Phone>` and `<Sms>` throw a `TypeError` for an invalid address or number. `<SafeContact>` throws one for a `data` value that did not come from `encode()`.

### `safe-contact`

```ts
mailto(address: string, fields?: { subject?, body?, cc?, bcc? }): Contact   // throws TypeError if not an address
tel(number: string): Contact                                              // throws TypeError if under 3 digits
sms(number: string, body?: string): Contact

render(contact: Contact, options?: { label?: string; hint?: string; className?: string; placeholderHref?: `#${string}` }): string
encode(contact: Contact): string             // the value for <SafeContact data> and data-safe-contact
decode(data: string): Contact | null         // null unless it is a mailto:, tel: or sms: contact

listen(document?: Document): void            // browser: draw hidden links for people, reveal them on hover, focus, press or click; safe to call twice
draw(link: Element): void                    // browser: show one link's real address now (the decoy stays in the page text), keeping it hidden from bots
reveal(link: Element): string | null         // browser: reveal one link now; returns its real href

type Contact = { text: string; href: string } // text: what the link shows; href: the mailto:/tel:/sms: URL
```

### `safe-contact/auto`

The browser script: calls `listen()`. Use it as `<script src="https://unpkg.com/safe-contact/dist/auto.js" defer>` or `import "safe-contact/auto"`.

### CLI

```
npx safe-contact <email or phone number> [options]

  --label <text>    show this text instead of the address, e.g. "Email us"
  --subject <text>  email subject
  --body <text>     email body, or the message with --sms
  --sms             a text-message link instead of a call link (phone numbers only)
  --hint <text>     what screen readers hear before the reveal
  --class <names>   class names for the link
  --placeholder-href <#id>
                    where the link points before the reveal; quote it: "#email-note"
  --data            print only the scrambled value, for <SafeContact data>
```

A value containing `@` is treated as an email address; anything else as a phone number.

## Compatibility

Every current browser; tested in Chromium, Firefox and WebKit on every change. React 18 and 19. Node 18 or later for the CLI and `render()`.

## License

MIT © KyaniteHQ
