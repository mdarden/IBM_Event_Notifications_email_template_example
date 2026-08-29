# Testing an Email Template in IBM Cloud Event Notifications



<hr><hr>
This repo is the code to accompany my blog post [Testing an Email Template in IBM Cloud Event Notifications](https://community.ibm.com/community/user/blogs/mike-darden/2026/08/31/testing-an-email-template-in-ibm-cloud-event-notif).  The post is duplicated below along with a large "Build Details and Notes" section with more in-depth discussion of the template and lessons learned in creating this example.  The focus here is using [IBM Cloud Event Notications](https://cloud.ibm.com/catalog/services/event-notifications) to send templated transaction email.
<hr><hr>

My [Producing Email Templates](https://community.ibm.com/community/user/blogs/mike-darden/2026/08/28/producing-email-templates-what-actually-works) post asserted that MJML is the safest default for producing email templates. This post shows how to build an MJML template and test it by sending to your seed list through IBM Cloud Event Notifications.   It includes an examination of how json data from Event Notifications events is substituted into the template, and step-by-step instructions for setting up test routes.  In addition, a test generator is offered up for producing test events on demand.

We're building an **order confirmation** email from a fictitious retailer Northgate Supply. It's a good subject because it exercises nearly everything a real template needs: a logo header, a personalized greeting, a variable-length list of line items, a right-aligned totals block, a call-to-action button, a two-column address panel that has to stack on mobile, a footer with the required links, dark mode handling, and merge tags for a templating engine. If you can build this one, the marketing newsletter is easy.

An email sent using the template will look like this when rendered in Outlook:

<img src="./images/finished_email.png" width="300" height="530" alt="Finished email as it appears in Outlook">


Code for this example is located in [this GitHub repo](https://github.com/mdarden/IBM_Event_Notifications_email_template_example).





## Structure Overview

```
IBM_Event_Notifications_email_template_example/
├── README.md                 # documentation
├── package.json              # build/verify/preview scripts
├── render.js                 # fills the template with sample data
├── sample-data.json          # the data contract, as a working payload
├── src/
│   ├── order-confirmation.mjml
│   └── partials/
│       ├── head.mjml
│       ├── header.mjml
│       └── footer.mjml
├── images/                   # images for README
├── test/                     # test event json
├── build/                    # generated — readable HTML + filled preview
└── dist/                     # generated — minified artifact for upload
```

The `src/` source code directory is organized into re-usable components.  The primary customized content is found in `order-confirmation.mjml`, while re-usable components like headers and footers are found in `partials/`.

`build/` and `dist/` directories will not be present until you build and and minify the code, respectively.


## Building the template
Clone the [repo](https://github.com/mdarden/IBM_Event_Notifications_email_template_example).

`cd` into the cloned repo, and then

```
npm init -y
npm install mjml handlebars
```

 `npm run build` - uses MJML to combine these into a single HTML template which is saved to the `build/` directory as `order-confirmation.html`

Open `order-confirmation.html` to see the generated template.

  `npm run preview` - runs `render.js` to populate the compiled template with `sample-data.json` into a single HTML template which is saved to the `build/` directory as `preview.html`.
  
Open `preview.html` and ensure the sample data was substituted.

At this point, viewing the email in a mailbox client is the only way to ensure it looks as expected.  To do this, copy the contents of `order-confirmation.html`, paste into a new Event Notification template, add the template to a test subscription, and trigger a test event to send an email to a test address.  

  `npm run build:min` - minfies the compiled template and saves to the `dist/` directory as  `order-confirmation.html`

## How substitution takes place
Email service providers use various template engines to substitute values from incoming events into your template.  Liquid, Handlebars, Razor, and Pug are all common template engines.  In this example, we are using [IBM Cloud Event Notifications](https://cloud.ibm.com/catalog/services/event-notifications), and this service uses Handlebars.  Handlebars can not only substitute values by name, but also has conditional and looping capability.  Read more [here](https://cloud.ibm.com/docs/event-notifications?topic=event-notifications-en-create-en-template).

An incoming json event for our order confirmation example is shown below.  Lines 2-9 are required attributes for all Event Notifications events. To make this event work, you'll need to copy the source ID from the custom API source you configured in Event Notifications when you set up your email route, and paste the ID into line 7.

Line 10 is an optional data section not used here.

Lines 11-48 are the data items that will be substituted into the template to produce the final email. Careful inspection of `order-confirmation.html` and the partial files will show Handlebars substitutions for each attribute found in the event.  For example, you will find`{{ order.number }}`in the template, and in final email, this appears as "NG-41289" as per the incoming event json.

<img src="./images/test_event.png" width="600" height="900" alt="Example test event json">

One interesting feature here is handling the order items.  Unlike order number, each order has a variable number of items, so we must have a way to iterate through them and dynamically populate the template.

How this is done:  Items are contained in an array in the incoming json event, and Handlebars uses `#each` to iterate through them.  The code snippet in `order-confirmation.html` that accomplishes this is shown below.

<img src="./images/handlebars_each_snippet.png" width="700" height="170" alt="Handlebars iteration snippet">

## Testing the Template
You can see if values were substituted into template properly by running `npm run preview` and viewing the resulting `build/preview.html`, but you will not be able to confirm the template gives the desired appearance without viewing actual emails sent to various email clients.  

You can do this using IBM Cloud Event Notifications.  If you have not yet set up Event Notifications as an SMTP provider for your domain, you can create a new custom domain destination in sandbox mode to deliver you test emails.  You can then send test emails to Event Notifications either from your own application or using the Event Notifications test event generator app.  More on this below.

###Configure Event Notifications Email in Sandbox Mode
 
1. Log in to your IBM Cloud account.
2. If you don't have an instance of Event Notifications, create one.
3. Select `Destinations` from the left nav, and create a new custom-domain email destination. As you create the destination, select `Sandbox environment (recommended for testing)`.
 Learn more about setting up Event Notifications destinations in sandbox mode [here](https://cloud.ibm.com/docs/event-notifications?topic=event-notifications-en-destinations-custom-email). 
 
###Add Your Template to Event Notifications

1. Select the `Templates` item from the Event Notifications left nav.
2. Create a new user-defined template.
3. Copy the contents of `build/order-confirmation.html`, paste it into a new user-defined template, and save.

</style>
<blockquote>
<p><span style="font-size: 10
pt;">ℹ️ By default, all Event Notifications templates are required to have an unsubscribe link, so if you encounter this error:  `Placeholder for inserting the unsubscription URL is missing. Use {{ibmen_unsubscription}} as the placeholder.`

 simply add `{{ibmen_unsubscription}}` anywhere in your template.</p>
</blockquote>

After the template is stored in Event Notifcations, you can select it when setting up a subscription to any custom-domain email destination. See [Event Notifications email docs](https://cloud.ibm.com/docs/event-notifications?topic=event-notifications-en-destinations-email) for more information.

###Set Up an Event Notifications Source for the Test Event Generator
The test event generator will appear to Event Notifications as a custom API source.

1. Select `Sources` from the Event Notifications left nav.
2. Select `Create`, and then select the `API source` radio button.
3. Note there is an Event Notifications URL.  You will need to copy this and paste it into the test event generator when the time comes.
4. Name the source and save.

Your new source will appear in the Sources table.  Expand the row containing your new source.  You will see a source ID, which you will need to configure the test event generator along with the above URL.

###Add a Test Subscription
Subscriptions reside with Event Notifications topics, so we will create a topic to connect your API source to your sandbox destination through a test subscription.

6. Select `Topics` from the left nav.
7. Select `Create`.
8. Name the topic and select `Next`.
9. Select `Create filter`, name the filter, select the custom API source you created above, select the `Allow all events` radio button, and click `Create filter`. 
10. You'll see your new filter in the filter table.  Click `Next` to see the Subscriptions page.
11. Click `Create`, name the subscription, select destination type `Custom Email (Sandbox)`, select the sandbox destination you created above to reveal subscription details.
12. In subscription details, select the template you loaded above as the `Notification template`, add a reply-to name and email, then add test email addresses as recipients.
13. Click `Create subscription`.  The subscription will be saved, and invitation emails will be sent to all test recipients.  
14. Recipients will need to open the emails and click `Confirm Subscription` to begin recieving test emails.

###Generate Test Events

For this example, we will use a custom application to generate Event Notifications test events.

1. Download the Event Notifications test event generator from [this repo](https://github.com/mdarden/IBM_Cloud_Event_Notifications_Test_Event_Generator) and run it.
2. Copy the URL and source ID from the custom API source you created above, and paste these into the event generator.  You will need to edit the API source in Event Notifications to find the URL.
3. Create a new IBM Cloud API key and paste this into the event generator. (From IBM Cloud console top bar: `Manage` > `Access (IAM)` > `API Keys`.)
4. Copy the contents of `test/mjml_test_event.json` and paste them into the custom event section of the event generator.  You'll need to paste your source ID as the `ibmensourceid` value in the test event json.
5. Click the `Send custom event` button, and check the monitoring window in the event generator app to ensure the event was sent successfully.  

If the event was sent successfully, check your email to see the your fully rendered template.

---

## Build Details and Notes
For this example I built a complete, production-shaped template.  The information below shows what actually happened at each step — including three places where the tooling silently did the wrong thing and still reported success.  Hopefully, this will preempt mistakes as you build your own.

Every template sample was compiled with MJML 5.4.0 on Node 22, and every script was run. The numbers quoted are measurements, not estimates.

Four things there are load-bearing, and each one has bitten me:

| Requirement | What happens without it |
| --- | --- |
| Node 20+ | MJML 5 won't install |
| `--config.allowIncludes true` | Partials silently stripped, exit code still 0 |
| `build/` directory exists | Hard error, no output (the npm scripts `mkdir -p` for you; a bare `npx` call does not) |
| `src/partials/` beside the template | Includes fail to resolve |

Everything past this point is explanation.

---

## Setup

MJML 5 shipped in 2026 and is the current line. Version 4 still works and has a very large installed base, but it is now in maintenance mode — critical fixes only. A few things changed that will bite you if you're following an older tutorial:

- **Node 20 or newer is required.** CI runs against Node 20, 22, and 24. Node 16 and 18 are out.
- **`mj-include` handling got stricter** for security reasons. This is the big one, and we'll hit it shortly.
- **The minifier changed** from `html-minifier` to `htmlnano` + `cssnano`, so your minified output will differ byte-for-byte from a v4 build.
- **The `<body>` tag is now driven by `mj-body`** rather than a global skeleton.
- **`mjml-migrate` is gone.** If you have MJML 3.x or early 4.x syntax lying around, migrate it with v4 tooling *before* upgrading, because v5 will no longer fix it on the fly.

Structure it for reuse from the beginning. You will not have exactly one template for long:

```
northgate-email/
├── package.json              # build/verify/preview scripts
├── render.js                 # fills the template with sample data
├── sample-data.json          # the data contract, as a working payload
├── src/
│   ├── order-confirmation.mjml
│   └── partials/
│       ├── head.mjml
│       ├── header.mjml
│       └── footer.mjml
├── build/                    # generated — readable HTML + filled preview
└── dist/                     # generated — minified artifact for upload
```

Only `src/` is hand-written. `build/` and `dist/` are created by the scripts and should be in `.gitignore`; the three root files sit beside `package.json`, not inside `src/`.

Keep the `src/` layout if you're using the source files from this post as-is. The `mj-include` paths are relative to the file doing the including, so `order-confirmation.mjml` expects to find `./partials/` as a sibling directory. Move either piece and the includes fail — and, as we'll see shortly, they fail quietly.

---

## Step 1: The head, as a design system

Resist the urge to start with the visible content. The head is where you make every later decision cheap, and it's the file you'll reuse across every template you ever write.

`src/partials/head.mjml`:

```xml
<mj-head>
  <mj-title>Your Northgate order is confirmed</mj-title>
  <mj-preview>Order {{ order.number }} is confirmed — arriving {{ order.eta }}.</mj-preview>

  <mj-breakpoint width="480px" />

  <mj-font name="Inter" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700" />

  <mj-attributes>
    <mj-all font-family="Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" />
    <mj-text font-size="16px" line-height="24px" color="#1f2937" />
    <mj-section background-color="#ffffff" padding="0px" />
    <mj-column padding="0px" />
    <mj-button background-color="#0f4c5c" color="#ffffff" font-size="16px" font-weight="600"
               inner-padding="14px 28px" border-radius="6px" />
    <mj-divider border-color="#e5e7eb" border-width="1px" padding="0px" />
    <mj-class name="muted" color="#6b7280" font-size="14px" line-height="20px" />
    <mj-class name="h1" font-size="26px" line-height="32px" font-weight="700" />
  </mj-attributes>

  <mj-style>
    a { color: #0f4c5c; }
    .lineitem td { padding: 12px 0; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
    .lineitem .qty { color: #6b7280; font-size: 14px; }
    .totals td { padding: 6px 0; }
    .totals .grand { font-weight: 700; font-size: 18px; border-top: 2px solid #1f2937; padding-top: 12px; }
  </mj-style>

  <mj-style>
    @media (prefers-color-scheme: dark) {
      .dm-bg { background-color: #1a1a1a !important; }
      .dm-text, .dm-text * { color: #e8e8e8 !important; }
      .dm-muted, .dm-muted * { color: #a3a3a3 !important; }
      .lineitem td { border-bottom-color: #3a3a3a !important; }
    }
  </mj-style>
</mj-head>
```

Three things doing real work here.

**`mj-attributes` is your design token layer.** `<mj-all>` sets the font stack once for every component. `<mj-text>`, `<mj-button>`, and friends set per-component defaults. `<mj-class>` defines named styles you apply with `mj-class="muted"`. When the brand color changes, you edit one line here rather than forty inline attributes across a dozen templates. This is the single highest-leverage thing in MJML and the part people most often skip.

**`mj-preview` is the preheader.** MJML generates the hidden, padded preview block for you, which is a genuinely fiddly piece of markup to hand-write. Note that merge tags work inside it — verified in the compiled output, the Handlebars tokens pass through untouched.

**Dark mode is your problem, not MJML's.** MJML has no dark mode feature. What it gives you is `css-class`, which lets you attach hooks like `dm-bg` and `dm-text` to components, and `mj-style`, which emits a raw `<style>` block. That's enough. It is not enough for clients that force full inversion — nothing is — but it covers Apple Mail and the clients that honor `prefers-color-scheme`.

A note on the two separate `<mj-style>` blocks: that's deliberate readability, not a requirement. Keep the media query separate so nobody accidentally nests a rule inside it.

---

## Step 2: The header partial

`src/partials/header.mjml`:

```xml
<mj-section css-class="dm-bg" padding="24px 24px 8px 24px">
  <mj-column>
    <mj-image src="https://assets.example.com/northgate/logo-2x.png"
              alt="Northgate Supply Co."
              width="150px"
              align="left"
              padding="0px" />
  </mj-column>
</mj-section>
```

Two details that matter more than they look. The `alt` text is the company name, not "logo" — when images are blocked, the recipient should still see who sent this. And `width="150px"` on a 2x asset means you're serving a 300px-wide image displayed at 150px, which stays crisp on retina screens.

---

## Step 3: The greeting

In `src/order-confirmation.mjml`:

```xml
<mj-section css-class="dm-bg" padding="8px 24px 0 24px">
  <mj-column>
    <mj-text mj-class="h1" css-class="dm-text" padding="0 0 8px 0">
      Thanks, {{ customer.first_name }} — your order is confirmed.
    </mj-text>
    <mj-text mj-class="muted" css-class="dm-muted" padding="0 0 24px 0">
      Order {{ order.number }} &middot; Placed {{ order.placed_at }} &middot; Arriving {{ order.eta }}
    </mj-text>
  </mj-column>
</mj-section>
```

Notice the pattern that repeats through the whole template: `mj-class` for the design token, `css-class` for the dark mode hook. Keeping those two concerns in separate attributes makes both of them greppable later.

---

## Step 4: Line items — the first real decision

Here's where you hit MJML's grain. You have a variable-length list of products, each with a thumbnail, a name, a quantity, and a price. There are two ways to build it and they behave very differently.

**Option A: `mj-column` per field.** Fully MJML-native, and it stacks on mobile. That stacking is the problem — your product thumbnail, name, and price each become a full-width block, and one order turns into a very long scroll.

**Option B: `mj-table` with a raw `<table>` inside.** Doesn't stack, keeps the row reading as a row on every screen, and lets your templating engine loop over `<tr>` elements naturally.

For line items, Option B is right. A product row is tabular data that should stay tabular — in `src/order-confirmation.mjml`:

```xml
<mj-section css-class="dm-bg" padding="0 24px">
  <mj-column>
    <mj-table css-class="lineitem dm-text" padding="0" font-size="16px" color="#1f2937">
      {{#each order.items as |item|}}
      <tr>
        <td width="64">
          <img src="{{ item.image_url }}" alt="" width="56" height="56"
               style="display:block;border-radius:4px;" />
        </td>
        <td>
          {{ item.name }}<br />
          <span class="qty">Qty {{ item.quantity }}</span>
        </td>
        <td align="right" width="90">{{ item.line_total }}</td>
      </tr>
      {{/each}}
    </mj-table>
  </mj-column>
</mj-section>
```

The product thumbnail gets `alt=""` deliberately. The product name is right there in the adjacent cell, so alt text would make a screen reader announce the name twice. Empty alt marks it decorative — which is different from omitting the attribute entirely.

One subtlety worth knowing: `css-class` on `mj-table` lands on the *wrapping* `<td>`, not on the inner `<table>`. That's why the selector is `.lineitem td` rather than `.lineitem > tr > td`. Check the compiled output when you write these selectors instead of assuming.

---

## Step 5: Totals — and a trap I walked into

My first attempt at right-aligning the totals used an empty spacer column:

```xml
<!-- Don't do this -->
<mj-column width="50%">
  <mj-text padding="0">&nbsp;</mj-text>
</mj-column>
<mj-column width="50%">
  ...totals...
</mj-column>
```

It looks fine on desktop. On mobile, MJML stacks the columns as designed, and that empty spacer becomes a blank gap sitting above your totals for no reason. Empty columns are a smell in email exactly as they are on the web.

The fix is a single full-width column with right-aligned cells, in `src/order-confirmation.mjml`:

```xml
<mj-section css-class="dm-bg" padding="16px 24px 0 24px">
  <mj-column>
    <mj-table css-class="totals dm-text" padding="0" font-size="16px" color="#1f2937" width="100%">
      <tr><td align="right">Subtotal</td><td align="right" width="100">{{ order.subtotal }}</td></tr>
      <tr><td align="right">Shipping</td><td align="right" width="100">{{ order.shipping }}</td></tr>
      <tr><td align="right">Tax</td><td align="right" width="100">{{ order.tax }}</td></tr>
      <tr><td align="right" class="grand">Total</td><td align="right" width="100" class="grand">{{ order.total }}</td></tr>
    </mj-table>
  </mj-column>
</mj-section>
```

Same visual result, no mobile artifact, less markup.

---

## Step 6: The button

In `src/order-confirmation.mjml`:

```xml
<mj-section css-class="dm-bg" padding="28px 24px">
  <mj-column>
    <mj-button href="{{ order.tracking_url }}" align="left">
      Track your order
    </mj-button>
  </mj-column>
</mj-section>
```

That's the whole thing, because the styling already lives in `mj-attributes`. `mj-button` produces a table-based, padded, bulletproof button with the Outlook handling built in — this is the single component that most justifies using MJML at all. Merge tags work fine inside `href`; the compiled output preserved `{{ order.tracking_url }}` intact.

---

## Step 7: The two-column address panel

In `src/order-confirmation.mjml`:

```xml
<mj-section css-class="dm-bg" padding="0 24px 8px 24px">
  <mj-column width="50%" padding="0 12px 0 0">
    <mj-text css-class="dm-text" font-weight="600" padding="0 0 4px 0">Shipping to</mj-text>
    <mj-text mj-class="muted" css-class="dm-muted" padding="0">
      {{newlineToBr order.shipping_address}}
    </mj-text>
  </mj-column>
  <mj-column width="50%" padding="0 0 0 12px">
    <mj-text css-class="dm-text" font-weight="600" padding="0 0 4px 0">Payment</mj-text>
    <mj-text mj-class="muted" css-class="dm-muted" padding="0">
      {{ order.card_brand }} ending {{ order.card_last4 }}
    </mj-text>
  </mj-column>
</mj-section>
```

*This* is where `mj-column` earns its place. Two roughly equal blocks of text that read perfectly well stacked on a narrow screen. MJML emits the media queries and the Outlook conditional table wrappers to make it work. Use columns for layout that should stack; use tables for data that shouldn't.

---

## Step 8: The footer

`src/partials/footer.mjml`:

```xml
<mj-section css-class="dm-bg" padding="8px 24px 32px 24px">
  <mj-column>
    <mj-divider padding="0 0 20px 0" />
    <mj-text mj-class="muted" css-class="dm-muted" padding="0 0 8px 0">
      Northgate Supply Co., 118 Harbor Road, Suite 400, Seattle, WA 98101
    </mj-text>
    <mj-text mj-class="muted" css-class="dm-muted" padding="0 0 8px 0">
      You're receiving this because you placed an order with us. Order confirmations
      are transactional and can't be unsubscribed, but you can
      <a href="{{ preferences_url }}">manage marketing email preferences</a>.
    </mj-text>
    <mj-text mj-class="muted" css-class="dm-muted" padding="0">
      <a href="{{ view_in_browser_url }}">View in browser</a>
    </mj-text>
  </mj-column>
</mj-section>
```

Worth being precise about the compliance point here, because it's commonly gotten wrong in both directions. A genuine order confirmation is transactional and doesn't require an unsubscribe mechanism. But the moment you add a "you might also like" product block, it's arguably a marketing message, and the one-click unsubscribe headers from the previous post come into scope. If you're unsure which side of the line you're on, add the headers — there is no penalty for offering an opt-out on a message that didn't need one.

---

## Step 9: Assembling and building

`src/order-confirmation.mjml` pulls the partials together:

```xml
<mjml lang="en" dir="ltr">
  <mj-include path="./partials/head.mjml" />

  <mj-body background-color="#f4f5f7" css-class="dm-bg" width="600px">
    <mj-include path="./partials/header.mjml" />
    <!-- ...content sections... -->
    <mj-include path="./partials/footer.mjml" />
  </mj-body>
</mjml>
```

Setting `lang` and `dir` on the root `<mjml>` element propagates them to the output `<html>` tag, which screen readers need. Compiled output:

```html
<html lang="en" dir="ltr" xmlns="http://www.w3.org/1999/xhtml" ...>
```

Now build it:

```bash
npx mjml src/order-confirmation.mjml -o build/order-confirmation.html
```

And here's the first trap:

```
[MJML] mj-include tags were found but includes are disabled by default.
  Files: src/order-confirmation.mjml
  To enable includes, add --config.allowIncludes true to your command.
```

This is MJML 5's stricter include handling. In v4, includes just worked. Now you have to opt in:

```bash
npx mjml src/order-confirmation.mjml -o build/order-confirmation.html \
  --config.allowIncludes true --config.validationLevel strict
```

### The trap underneath the trap

I tried moving that setting into a `.mjmlconfig.js` file, the way you would for minification options:

```js
module.exports = { allowIncludes: true, validationLevel: 'strict', minify: true };
```

It doesn't work. `allowIncludes` is not picked up from the config file — you have to pass it on the command line. That alone would be a minor annoyance. What makes it dangerous is the failure mode: MJML prints the warning to stdout, **strips every included partial**, writes the file anyway, and **exits 0**.

The evidence, from the actual builds:

| Build | Size | Contains header/footer? |
|---|---|---|
| Config file only | 15,982 bytes | **No** |
| With `--config.allowIncludes true` | 26,876 bytes | Yes |

A CI pipeline checking only the exit code would happily ship an order confirmation with no logo, no company address, and no preferences link. If you take one thing from this post, take this: **assert on your build output, not on the exit code.**

A word on what follows: a `scripts` block is a set of *definitions*, not a running order. JSON object keys carry no execution semantics — npm runs whichever one you name. To avoid implying an order that doesn't exist, these are listed in the order you'd actually invoke them, matching the condensed workflow at the end of the post.

```json
{
  "scripts": {
    "watch": "mkdir -p build && mjml -w src/order-confirmation.mjml -o build/order-confirmation.html --config.allowIncludes true",
    "build": "mkdir -p build && mjml src/*.mjml -o build/ --config.allowIncludes true --config.validationLevel strict",
    "verify": "grep -q 'Northgate Supply Co' build/order-confirmation.html && grep -q 'preferences_url' build/order-confirmation.html",
    "preview": "node render.js build/order-confirmation.html sample-data.json build/preview.html",
    "build:min": "mkdir -p dist && mjml src/*.mjml -o dist/ --config.allowIncludes true --config.minify true"
  }
}
```

Four deliberate choices in there.

**`build` and `build:min` write to different directories.** An earlier version of these scripts sent both to `build/`, which meant running `build:min` silently overwrote the readable build with the minified one — same filename, no warning. Readable output goes to `build/` for inspection and diffing; the shippable artifact goes to `dist/`.

**The build scripts start with `mkdir -p`.** MJML errors out if the output directory is missing and won't create it, so this removes a step you'd otherwise have to remember on a fresh clone or in CI. (`preview` doesn't need it — `render.js` creates its own output directory.)

**`verify` is crude on purpose.** It greps for a string from the header partial and one from the footer partial. That's it. It exists solely to catch the silent-include failure above, and it does: with the partials stripped, `mjml` exits 0 while `verify` exits 1. Crude and present beats elegant and hypothetical — replace it with proper assertions when you have time, but have something in the meantime.

**`preview` runs against the compiled HTML, not the `.mjml` source.** Order matters: `build` first, then `preview`. Filling the template before MJML has compiled it would hand Handlebars a document full of `mj-` tags.

The `src/*.mjml` glob picks up templates only, not partials, because partials live one level down in `src/partials/`. That's another reason for the directory layout.

---

## Step 10: The templating layer

MJML is not a templating engine. It compiles markup to HTML; it does not fill in values. The order of operations is:

1. **Build time:** MJML compiles `.mjml` → `.html`, merge tags passing through as literal text.
2. **Deploy time:** the compiled HTML is uploaded to your sending platform as a template.
3. **Send time:** your ESP or templating engine (Handlebars here; Liquid, Twig and Jinja work the same way) substitutes real values per recipient.

This matters because MJML 5 added **templating syntax sanitization** — it detects your merge tags, protects them from the PostCSS and minification passes, and restores them afterward. In v4, tokens placed inside CSS or `style` attributes could get mangled. This is a real improvement, but it's also the thing most likely to behave differently after you upgrade, so if you're moving a v4 project across, compile every template and diff the output before you trust it.

I verified the pass-through on this template. All eighteen distinct tokens survived, including the loop and — the case most likely to break — a token carrying a pipe filter:

```
{% for item in order.items %}                    ✓
{% endfor %}                                     ✓
{{ customer.first_name }}                        ✓
{{ order.tracking_url }}                         ✓   (inside an href)
{{ order.number }}                               ✓   (inside mj-preview)
{{newlineToBr order.shipping_address}}     ✓   (with a filter)
```

### The complete data contract

Every value the template needs: seventeen value tokens, one helper call, and one collection consumed by `{{#each}}` — miss any of them and you ship an email with `{{ order.total }}` printed in it.

**Top level**

| Token | Example | Notes |
| --- | --- | --- |
| `customer.first_name` | `Dana` | Appears in the H1 |
| `preferences_url` | `https://…/preferences?t=abc123` | Footer link |
| `view_in_browser_url` | `https://…/e/NG-48219` | Footer link |

**Order**

| Token | Example | Notes |
| --- | --- | --- |
| `order.number` | `NG-48219` | Also used in the preheader |
| `order.placed_at` | `August 26, 2026` | Pre-formatted string, not a date object |
| `order.eta` | `September 2` | Also used in the preheader |
| `order.items` | array | Loop collection, consumed by `{{#each}}` |
| `order.subtotal` | `$151.00` | Pre-formatted with currency symbol |
| `order.shipping` | `$8.50` | |
| `order.tax` | `$14.72` | |
| `order.total` | `$174.22` | |
| `order.tracking_url` | `https://…/track` | Button `href` |
| `order.shipping_address` | multi-line string | Newlines converted by the `newlineToBr` helper |
| `order.card_brand` | `Visa` | |
| `order.card_last4` | `4242` | String, not a number — preserves leading zeros |

**Per item, inside the loop**

| Token | Example | Notes |
| --- | --- | --- |
| `item.name` | `Harbormaster Canvas Tote` | |
| `item.quantity` | `2` | |
| `item.line_total` | `$44.00` | Line total, not unit price |
| `item.image_url` | `https://…/tote.jpg` | Rendered at 56×56 |

Two conventions worth noting. **Money and dates arrive pre-formatted as strings.** The template does no formatting, which keeps locale and currency decisions in application code where they belong. And **`card_last4` is a string** — store `0042` as a number and you'll mail somebody a receipt for a card ending 42.

### Proving the contract is complete

Don't take the table on trust; assert it. This harness renders the compiled template with sample data and fails loudly on anything missing:

```js
// render.js — the parts that differ from a Liquid harness
const Handlebars = require('handlebars');

// Handlebars escapes {{ }} output by default, so a helper emitting markup must
// return a SafeString — otherwise the tags arrive as visible &lt;br /&gt;.
// The input is escaped first so the data itself still can't inject HTML.
Handlebars.registerHelper('newlineToBr', (value) => {
  const escaped = Handlebars.Utils.escapeExpression(String(value == null ? '' : value));
  return new Handlebars.SafeString(escaped.replace(/?
/g, '<br />'));
});

// strict:true throws on any missing property — the equivalent of Liquid's
// strictVariables. Without it, missing values render as empty strings.
const template = Handlebars.compile(html, { strict: true });
const out = template(data);

const leftover = out.match(/\{\{[^}]*\}\}/g) || [];
if (leftover.length) { /* fail loudly */ }
```

The full file, with the precondition checks described below, ships alongside this post.

```bash
npm install handlebars
node render.js build/order-confirmation.html sample-data.json build/preview.html
```

Against the full sample payload:

```
rendered -> build/preview.html (28211 bytes)
unresolved {{ }}: 0
OK: no unresolved tokens
```

And with one field deleted, it fails rather than shipping a hole:

```
Render failed: "card_last4" not defined in [object Object] - 411:224
```

`strict: true` is what buys you that. Without it, Handlebars renders a missing property as an empty string and you find out from a customer. Liquid's equivalent is `strictVariables`; most engines have one. Turn it on in your preview harness even if production is lenient.

### Handlebars escapes by default, and for email that's a feature

This is the one behavioral difference between the engines that will actually change what lands in an inbox. Given a product named `Salt & Pepper Mill <Deluxe>`, the two produce different output from the identical template:

```
Handlebars:  Salt &amp; Pepper Mill &lt;Deluxe&gt;
Liquid:      Salt & Pepper Mill <Deluxe>
```

Handlebars escapes `{{ }}` output automatically. Liquid does not. That raw `<Deluxe>` is an unknown tag as far as the mail client is concerned, and it will be swallowed — the customer sees "Salt & Pepper Mill" with the variant silently missing. A bare `&` is technically invalid too, and Outlook is less forgiving about it than a browser.

Since product names, customer names, and addresses are all user-supplied strings that routinely contain `&`, `<`, and `'`, default escaping removes an entire category of bug. If you're coming from Liquid, this is the upgrade.

The consequence is that any helper *emitting* markup has to opt out, which is why `newlineToBr` returns a `SafeString`. Note the ordering inside that helper: it escapes the input first, then inserts `<br />` tags into the escaped result. Reverse those two steps and you've built an HTML injection hole into your address block.

If you ever need raw unescaped output for a whole value, Handlebars uses the triple-stash `{{{ }}}` — but reach for a `SafeString` helper instead. It keeps the escaping decision in one reviewable place rather than scattered through the template.

`build/preview.html` is also the file to open in a browser and send to your seed list, since it's the only version that reflects what a recipient actually receives.

### If `build/preview.html` isn't there

Three causes, each with a distinct signature:

```
npm error Missing script: "preview"
```
Your `package.json` is the stub `npm init -y` generated, not the one from this post. `npm init -y` writes a `package.json`, so if you ran it and then didn't overwrite that file, the scripts never arrived. Replace it and re-run.

```
No compiled template at 'build/order-confirmation.html'.
→ Run "npm run build" first
```
`preview` fills the *compiled* HTML, so `build` has to run first. Note that the bare `npx mjml …` command in the quickstart only builds — it doesn't produce a preview. You need `npm run preview` (or the equivalent `node render.js …`) as a separate step.

```
Can't find the 'handlebars' package.
→ Run: npm install handlebars
```
MJML alone isn't enough; the harness needs `handlebars` too.

If none of those appear and the command prints `OK: no unresolved tokens`, the file exists — check `build/`, not the project root, and note that `.gitignore` may be hiding it from your editor's file tree.

One caveat: a clean render proves every token resolved, not that the result reads well. Point the harness at the awkward cases too — a customer named O'Brien, a fourteen-item order, a product name long enough to wrap twice, a total in a currency with no decimal places.

---

## Step 11: Read the output

First, a correction to a claim I had in an earlier draft. I originally reported the compiled template at **26.4 KB** and warned that the headroom against Gmail's ~102 KB clipping threshold was "smaller than it looks." Measuring properly showed both halves of that were off.

**The compiled template is the wrong thing to measure.** It contains `{{ order.total }}`, not `$174.22`, and no line items at all — just the loop. What Gmail clips is the *filled* message. Rendering with real data at various order sizes:

| Line items | Filled size | Share of ~102 KB |
| --- | --- | --- |
| 1 | 26,898 bytes | 25.7% |
| 3 | 28,258 bytes | 27.0% |
| 10 | 33,018 bytes | 31.6% |
| 25 | 43,248 bytes | 41.4% |
| 50 | 60,298 bytes | 57.7% |

The table uses uniform synthetic items so the per-row cost is comparable; each costs about 682 bytes. Extrapolating, you'd need roughly **114 items** in a single order before clipping — so for this template the headroom is not tight at all, and my warning was unfounded. The honest guidance is narrower: measure the rendered output rather than the template, and check the largest order you realistically send. A template with a long recommendations block, many tracking pixels, or heavy per-link UTM parameters can get there far sooner than this one does.

Other things worth confirming in the generated HTML, all present here:

- **`role="presentation"` on 41 layout tables.** MJML adds these automatically, which is a meaningful accessibility win you get for free. Note it does *not* add it to `mj-table` output, correctly — that's for real tabular data. Our totals block is arguably presentational, so it's on the list for a manual pass.
- **Media queries at the right breakpoint.** `mj-breakpoint width="480px"` produced `@media only screen and (max-width:479px)` and a matching `min-width:480px` — no off-by-one gap.
- **28 Outlook conditional comments.** That's the `<!--[if mso]>` scaffolding you didn't have to write. (An earlier draft said 32; that was a count of *lines containing* the string `mso`, which is a different and less meaningful number. Be careful which one your tooling reports.)
- **The dark mode media query intact**, having survived the CSS processing pipeline.

---

## Where MJML stops helping

MJML solves layout and Outlook compatibility. It does not solve:

- **Dark mode.** You write those styles yourself, as above, and no framework can control clients that force full inversion.
- **Background images.** Supported via `background-url` on `mj-section`, but degradation in legacy Outlook remains your problem. Always set a `background-color` fallback.
- **Accessibility beyond the basics.** The `role="presentation"` attributes are free. Alt text, heading order, contrast ratios, and link text are on you.
- **Deliverability.** SPF, DKIM, DMARC, and the `List-Unsubscribe` headers are configured at the sending layer. Not one of them lives in your template.
- **Testing.** Compilation success tells you your markup was valid. It tells you nothing about how Outlook 2019 will render it.

When you need to drop below the abstraction, `mj-raw` passes markup straight through untouched — useful for Outlook conditional comments, ESP-specific block markers, or AMP fallback wrappers. Reach for it rarely. Every `mj-raw` is a piece of the compatibility problem you've taken back from the framework.

---

## The workflow, condensed

```bash
npm run watch          # live rebuild while developing
npm run build          # strict validation → build/ (readable)
npm run verify         # assert partials actually made it in
npm run preview        # fill with sample data → build/preview.html
npm run build:min      # minified artifact → dist/
# then: upload → seed send → open on real devices → ship
```

Same order as the `scripts` block above. `verify` and `preview` sit between `build` and `build:min` deliberately: there's no point minifying an artifact you haven't confirmed is both complete and fillable.

The last line is not optional. MJML shrinks the number of ways your template can break; it doesn't get the number to zero. Compile, verify, seed, *then* send.

### Before you send this one

If you're adapting the source files directly, three things are placeholders and will not work as shipped:

- **The logo URL** points at `https://assets.example.com/northgate/logo-2x.png`, which doesn't resolve. Swap in a real 2x asset on a host that isn't going to move.
- **The merge tags are Handlebars.** `{{#each}}`, `{{/each}}`, the `as |item|` block parameter, and the `newlineToBr` helper are Handlebars-specific. On Liquid you'd write `{% for item in order.items %}` and a `| newline_to_br` filter; on Twig, `{% for %}` with different filter syntax. MJML's pass-through works for all of them, but the syntax has to match your platform.
- **The footer address and preferences link** are fictional. The physical postal address is a legal requirement in most jurisdictions for marketing mail, so this isn't decorative filler.

---

### Reference

- MJML documentation: https://documentation.mjml.io
- MJML 5.0.0 release notes and breaking changes: https://github.com/mjmlio/mjml/releases/tag/v5.0.0
- MJML online playground (no install): https://mjml.io/try-it-live
- Handlebars, used by the preview harness: https://handlebarsjs.com
- Can I Email — support tables for anything MJML doesn't abstract: https://www.caniemail.com

*Built and verified with MJML 5.4.0 on Node 22.22. Version-specific behavior — particularly around includes and minification — has changed more than once in this release line, so confirm against the current release notes.*
