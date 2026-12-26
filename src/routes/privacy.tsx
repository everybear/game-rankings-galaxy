import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PrivacyRequestForm } from "@/components/PrivacyRequestForm";

const title = "Privacy policy — gameode";
const description = "What gameode records when you read, rate games or suggest a game, what stays in your browser, and how to ask us to delete it.";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Section({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10 scroll-mt-32">
      <h2 id={id} className="font-display text-2xl uppercase">{heading}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-foreground/85">{children}</div>
    </section>
  );
}

const list = "list-disc space-y-2 pl-5";
const link = "text-link underline visited:text-link-visited";

function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 md:py-16">
      <p className="text-xs font-bold uppercase tracking-[.25em] text-primary">The small print, kept short</p>
      <h1 className="mt-3 font-display text-4xl uppercase md:text-5xl">Privacy policy</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated December 26, 2026</p>
      <p className="mt-6 leading-relaxed text-foreground/85">
        gameode publishes best-of game lists and is run from Latvia. You can read everything without an account or a real name. A free account is optional and only needed to rate games, suggest games, save favorites and make your own lists. The Contact form requires a reply email; the privacy request form does not. This page says what we record, and why.
      </p>

      <Section id="contact" heading="Who to contact">
        <p>
          For any question about your data, or to ask us to show, correct or delete it, use the{" "}
          <a href="#request" className={link}>request form at the bottom of this page</a>. It goes straight to the people who run gameode. We have no privacy email address.
        </p>
      </Section>

      <Section id="contact-messages" heading="When you contact us">
        <p>The <Link to="/contact" className={link}>Contact form</Link> requires and saves your reply email along with your subject, message and the time. A gamer username is optional. We use this information to read and handle your message, and to reply. Only teammates with team-management access can read it in our private dashboard. It is not published, and no automatic email notification or confirmation is sent.</p>
        <p>Messages stay in the dashboard until a team manager removes them. You can use the privacy request form below to ask us to correct or delete a contact message; tell us enough to identify it without sharing sensitive information.</p>
      </Section>

      <Section id="game-ratings" heading="When you rate a game on its page or in your lists">
        <ul className={list}>
          <li>This needs a free account with a username. We save one rating per game for your account: your 1 to 5 stars, your optional comment, whether you chose to share it, and the time.</li>
          <li>A rating is private unless you tick the box to share it. A shared rating and comment appear with your username on the game's page and next to that game in your public game lists, and count toward the game's community score, Community Favorites and Trending Now.</li>
          <li>Trending Now also counts favorites saved by members with a public profile. Private ratings are never shown or counted.</li>
          <li>Game recommendations on the search page are worked out from the genres of your own favorite games each time you open it. Nothing extra is saved, and nobody else sees them.</li>
          <li>You can change, unshare or remove a rating at any time from the same window. Members with a username can report a shared rating or comment, and editors can hide ones that break the rules.</li>
        </ul>
      </Section>

      <Section id="friends" heading="When you add friends and comment">
        <ul className={list}>
          <li>Members with a username can send each other friend requests. We save who asked whom, whether the request was accepted and the times. Only the two of you can see it. Either of you can cancel, decline or end it at any time, which deletes it.</li>
          <li>Your Friends page shows what your accepted friends already share: their shared game lists and ratings, their favorite games and their achievements. Private lists and ratings never appear there. Nothing extra is saved to build it.</li>
          <li>You and your accepted friends can comment under your shared game lists and shared ratings. We save the comment text, who wrote it, what it is under and the time. Signed-in members who can see the list or rating can read its comments; visitors without an account cannot.</li>
          <li>You can delete your own comments, and any comment under your own lists and ratings. Members can report a comment, which saves the report, its reason and the time for editors, who can hide comments that break the rules.</li>
          <li>Blocking a member ends the friendship and hides your comments from each other. Deleting your profile deletes your friendships and comments.</li>
        </ul>
      </Section>

      <Section id="ratings" heading="When you rate a game inside a Best-of list">
        <ul className={list}>
          <li>Rating a game needs a free account. We save your star rating, the game and list it belongs to, the time and the account that gave it, so each account counts once per game.</li>
          <li>Your browser creates a random number that is saved in your browser and sent with each rating. It says nothing about who you are.</li>
          <li>Ratings given before December 22, 2026 did not need an account. For those we keep a scrambled marker made from the network address, which cannot be turned back into the address. We no longer create that marker for ratings.</li>
          <li>Nobody sees these individual list ratings. Lists show only the average and the number of readers who rated.</li>
          <li>You can also rate a whole list from 1 to 5 stars, on the website and in the phone app. This needs a free account too. We save your stars, the list, the time and the account that gave them, one rating per account for each list. Nobody sees your individual rating; the list shows only the average and the number of readers who rated. Rating again changes it.</li>
          <li>When you are signed in, the stars you already gave are read back from your account, so they show on every device you use.</li>
        </ul>
      </Section>

      <Section id="suggestions" heading="When you suggest a game">
        <ul className={list}>
          <li>We save the game you name. Suggestions sent before December 24, 2026 also asked for a reason, and optionally platforms and a gamer username; we keep those as they were sent.</li>
          <li>Suggesting a game needs a free account. The suggestion is linked to your account, which limits how many one person can send in a day, and we save your browser's random rating number with it. Suggestions sent before December 23, 2026 did not need an account; for those we keep a scrambled sender marker, which we no longer create for suggestions.</li>
          <li>Our editors read your suggestion. If they approve it, the game appears on the list with your gameode username, or "a reader" if you have not chosen one. A game that is not in our game directory yet also gets its own directory page.</li>
          <li>You can also ask for a game that is missing from our game directory. That needs a free account too. We save the game's name with your account and your gameode username, only our team can read it, and the site owner gets the same kind of notification. A day's requests per account are limited.</li>
          <li>An approval shows you a notice on the site and in the app, and adds an achievement to your account. We save the time you close that notice so it is not shown again.</li>
          <li>New suggestions also send a notification through Lovable to the site owner's inbox. It includes the list, the game and your gameode username, but no account ID, browser number or sender marker.</li>
        </ul>
      </Section>

      <Section id="requests" heading="When you send a privacy request">
        <ul className={list}>
          <li>We save the kind of request, your message, the time, and a way to reply if you give one. We use the reply details only to answer that request.</li>
          <li>If you leave the box ticked, we also save your browser's random rating number, so we can find and delete the ratings and suggestions made from that browser.</li>
          <li>We save the same scrambled sender marker as for ratings, to limit how many requests one sender can make. A signed-in account can send up to three a day, counted for that account alone. Without an account we take up to twenty a day from one internet connection; any beyond that are not saved.</li>
          <li>Only the people who manage the gameode team can read requests. Our activity log notes that a request was handled, never what it said.</li>
        </ul>
      </Section>

      <Section id="accounts" heading="Reader accounts">
        <p>Creating an account is optional. If you register, we keep your email address, a password that is stored in scrambled form, and the name you typed when registering. We use the email only to sign you in, confirm the account and send password-reset links you ask for. Signing in saves a sign-in token in your browser until you sign out.</p>
        <p>Team managers can monitor registered accounts in a private dashboard. This shows your email, gamer username if chosen, signup date, email confirmation status, last sign-in date, and counts of your favorites, personal lists and achievements. It helps us manage accounts and understand account use. The report does not show passwords or the content of private lists, and other readers and editors without team-management access cannot see it.</p>
        <ul className={list}>
          <li>The games and best-of lists you heart are saved with the time. Until you choose a username they are visible only to you.</li>
          <li>Choosing a gamer username creates a public profile. It shows your username, your bio, your profile picture if you upload one, your favorites, your achievements and the lists you tick to show. Lists stay private unless you tick that box. Please use a custom username, not your real name.</li>
          <li>Profile pictures can be JPG, PNG or WebP images up to 2 MB. They are stored privately and shown through short-lived picture addresses only on your public profile. Uploading another picture replaces the first, and you can remove it yourself.</li>
          <li>Achievements you earn while signed in are saved once to your account with the time. They recognize profile setup, favorites, personal lists, game suggestions, reader ratings and hitting Santa in late December. Santa achievements are shown only to you, not on your public profile. Ratings and suggestions are linked to your account to recognize these actions. Achievement posts do not reveal the contents of private lists. Until you choose a username they are visible only to you.</li>
          <li>You can delete your profile, picture, lists, favorites, achievements and Steam and Twitch connections yourself, at once, from your own page. To delete the account itself, including your email, use the request form below. Team managers may remove a public list that breaks the law or abuses others.</li>
        </ul>
      </Section>

      <Section id="steam" heading="Connecting a Steam account">
        <p>Connecting Steam is optional and only possible when you are signed in. You sign in on Steam's own site, and Steam tells us only your Steam account number. We never see or store your Steam password.</p>
        <ul className={list}>
          <li>We save your Steam account number, your Steam name and picture, and the time of your last refresh.</li>
          <li>We save which games you own and how long you played them, and which games in the gameode directory are on your Steam wishlist. Games you own that gameode does not list yet are saved for your lists by their title and Steam page, with nothing that connects them to you. They join our public game directory only after an editor approves them; approved games stay in the directory if you later disconnect.</li>
          <li>We also look up public game genres and gameplay tags from Steam's store for directory stickers and filters. These lookups send game numbers only, never your account number or library.</li>
          <li>We ask Steam for this through Valve's official Steam Web API, only when you connect and when you press Refresh, never in the background. Steam shares only what your Steam privacy settings make public.</li>
          <li>Only you can see your Steam games and hours. Your Steam name, picture and a link to your Steam profile appear on your public gameode profile only if you tick the box to show a Steam badge. It is off unless you tick it.</li>
          <li>Steam achievements are saved only if you choose to import them, for games you played in the last two weeks or for up to 25 games you pick. We save each unlocked achievement's game, name, description and unlock date, and ask Steam for them only when you press the import or update button. Steam shares them only from a public Steam profile. Only you can see them unless you tick the box to show them on your public profile, or tick the box on one of your lists, which shows them to anyone who can see that list. You can delete them at any time with the remove button.</li>
          <li>We use this to show which games are already in your library or on your wishlist and to let you add your games to a list. We do not use it for advertising or marketing messages, and we do not pass it on.</li>
          <li>Disconnecting Steam from your own page deletes your Steam details, saved Steam games and Steam achievements at once. Lists you made from them stay until you delete them.</li>
          <li>This data is stored with the rest of our database in Germany, in the European Union.</li>
        </ul>
        <p>Steam information is provided as is, with no guarantee that it is complete or current. gameode is not associated with or endorsed by Valve Corp. Steam is a trademark of Valve Corporation.</p>
      </Section>

      <Section id="twitch" heading="Connecting a Twitch account">
        <p>Connecting Twitch is optional and only possible when you are signed in. You authorize the connection on Twitch's own site. gameode never sees your Twitch password.</p>
        <ul className={list}>
          <li>We save only your Twitch account ID, username, display name and connection time. We do not save your Twitch email, access token, refresh token, followers, chat, live status or password.</li>
          <li>Your Twitch details stay private unless you tick the box to show a Twitch badge on your public gameode profile. The badge shows your Twitch name and a link to your channel. It is off unless you tick it.</li>
          <li>We use the connection only to confirm and display that account link. We do not use it for advertising, marketing messages or reading your Twitch activity.</li>
          <li>Disconnecting Twitch from your own page deletes your Twitch details from gameode at once. Your gameode profile and lists stay.</li>
          <li>This data is stored with the rest of our database in Germany, in the European Union.</li>
        </ul>
      </Section>

      <Section id="phone-app" heading="The gameode phone app">
        <p>The gameode app for iPhone and Android shows the same lists and games as this site and uses the same account. Browsing in the app needs no account.</p>
        <ul className={list}>
          <li>Signing in saves a sign-in token on your phone, locked with a key in the phone's secure storage, until you sign out. Hearts, your gamer username, your game lists, your friends and your comments are saved to the same account as on this site, under the rules described above. The app also lets you report a comment and block a member.</li>
          <li>With each request the app tells our server its version and whether it runs on iPhone or Android, so we can keep older versions working. What you type in the app's search is sent to find matches and is not saved.</li>
          <li>Game pictures load straight from each game's store, and classic box art from the libretro-thumbnails collection on GitHub, as they do on this site.</li>
          <li>The app shows no ads, uses no advertising or tracking tools, and asks for no access to your camera, photos, contacts or location.</li>
          <li>You can delete your whole account from the app's Me tab. That removes your sign-in, profile and picture, hearts, game lists, ratings, achievements and any linked Steam or Twitch details at once. Ratings you gave inside best-of lists stay as anonymous scores, and suggestions you sent stay without your account attached.</li>
        </ul>
      </Section>

      <Section id="team" heading="Team accounts">
        <p>Writers and editors join by invitation only, either by an invited email or a private link a team manager creates. Private links expire after 7 days, and joining is recorded in the team activity feed. Writer profiles can be public; their dashboard and invite controls are private. For them we keep an email address, a password that is stored in scrambled form, a username, their permissions, their chosen dashboard color, and a record of the changes they make to lists and team access. Signing in saves a sign-in token in the browser until they sign out.</p>
      </Section>

      <Section id="statistics" heading="Visitor statistics">
        <p>
          We use Lovable's built-in visitor analytics. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. Lovable collects this data for us.{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noopener" className={link}>Lovable's privacy policy</a> explains how it handles it.
        </p>
        <p>On this site it records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. When someone searches our lists or games, we also record that a search happened, how many characters it had and whether it found nothing. We do not record the search text.</p>
        <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.</p>
        <p>Detailed data is kept for 90 days and daily summaries for a year.</p>
        <p>Every page also loads Google Tag Manager, which we use to run Google's analytics. Loading it sends Google your network address and browser details. Where consent is required, Google's analytics sets no cookies and keeps no identifier for you until you allow analytics in <strong>Cookie settings</strong>; your browser's Global Privacy Control signal also keeps it off. If you allow it, Google records the pages you visit, where you came from, your device and browser, your approximate location and what you do on the site, using cookies that tell one visitor from another. Outside these regions it runs unless you turn analytics off in Cookie settings.</p>
      </Section>

      <Section id="advertising" heading="Advertising and your choices">
        <p>If manual ads are enabled, Google AdSense may receive your network address, browser and device information, and interactions with ads. Google and its advertising partners may use cookies or similar storage to deliver and measure ads, limit how often you see them, and personalize them where permitted.</p>
        <p>Where consent is required, gameode does not load AdSense until you allow advertising. You can reject or change your choice at any time through <strong>Cookie settings</strong> at the bottom of every page. Your browser's Global Privacy Control signal also keeps optional advertising off. Outside these regions, ads may load without a separate banner, subject to those choices.</p>
        <p><a href="https://policies.google.com/privacy" target="_blank" rel="noopener" className={link}>Google's privacy policy</a> explains how Google handles information.</p>
      </Section>

      <Section id="storage" heading="Cookies and what stays in your browser">
        <ul className={list}>
          <li>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</li>
          <li>If you rate or suggest a game, your browser keeps the random number described above and the ratings you gave, so the stars stay filled in when you come back. Clearing your browser's site data removes them.</li>
          <li>Your analytics and advertising choices are saved in your browser with the time you made them. Acceptance lasts up to a year; a refusal lasts 183 days before we ask again.</li>
          <li>If you allow analytics, Google's analytics sets cookies that tell one visitor from another. Rejecting analytics keeps those cookies off.</li>
          <li>If you allow advertising, Google AdSense and its partners may set advertising cookies or use similar storage. Rejecting advertising keeps AdSense from loading in regions where consent is required.</li>
        </ul>
      </Section>

      <Section id="others" heading="Other companies that receive data">
        <ul className={list}>
          <li><strong>Lovable</strong> hosts the site and the database that holds ratings, suggestions, contact messages, privacy requests and team accounts.</li>
          <li><strong>Valve (Steam).</strong> If you connect a Steam account, you sign in on Steam's site, so Valve knows you connected it to gameode. When you connect or refresh, our server sends your Steam account number to Valve to read your public Steam details. Your Steam picture loads from Steam's servers.</li>
          <li><strong>Twitch.</strong> If you connect a Twitch account, you authorize it on Twitch's site, so Twitch knows you connected it to gameode. Our server receives your basic Twitch account details once to confirm the link. gameode does not keep the access token.</li>
          <li><strong>Google Tag Manager and Google's analytics.</strong> Google receives your network address and browser details on every page, and the visit information described under Visitor statistics if your consent choice allows analytics.</li>
          <li><strong>Google AdSense.</strong> If manual ads are enabled and your consent choice allows them to load, Google receives the advertising information described above. Advertising cookies and personalization are off where consent is required until you accept.</li>
          <li><strong>Game stores and publishers.</strong> Game images load directly from the official store or publisher of each game, such as Steam, Nintendo, PlayStation or Epic Games. When your browser fetches an image, that company receives your network address and browser details, as with any website you visit.</li>
          <li><strong>GitHub (classic box art).</strong> Box art for classic console games loads directly from the libretro-thumbnails picture collection, which is hosted by GitHub. When your browser fetches one of these pictures, GitHub receives your network address and browser details.</li>
          <li><strong>Google Fonts.</strong> Our typefaces load from Google, which receives your network address and browser details when your browser fetches them.</li>
          <li><strong>Store links.</strong> Links to buy a game take you to another site with its own privacy policy. Some are affiliate links: the store may record that you arrived from gameode so we can earn a commission. We mark pages that contain them.</li>
        </ul>
      </Section>

      <Section id="keeping" heading="How long we keep things">
        <p>Ratings and suggestions are kept for as long as the list they belong to exists, so that rankings stay stable. They are removed when a list is deleted, or sooner if you ask us. Reader accounts, favorites, lists and achievements are kept until you delete them or ask us to. Profile pictures are kept until you replace or remove them, delete your profile or ask us to. Steam details, saved Steam games and imported Steam achievements are kept until you disconnect Steam, delete your profile or ask us to. Twitch account details are kept until you disconnect Twitch, delete your profile or ask us to. Team accounts are kept until they are removed from the team. Privacy requests are deleted a year after we handle them, or earlier once nothing more needs doing.</p>
      </Section>

      <Section id="rights" heading="Your rights">
        <p>Under EU data protection law you can ask us for a copy of your data, to correct it, to delete it, or to stop using it. You can make the request from the browser you rated or suggested with and leave the box ticked that attaches its rating number. If you can't, tell us which game and list you rated or suggested, and roughly when. We answer within one month.</p>
        <p>
          If you think we have handled your data wrongly, you can complain to Latvia's data protection authority, the Data State Inspectorate (Datu valsts inspekcija), at{" "}
          <a href="https://www.dvi.gov.lv" target="_blank" rel="noopener" className={link}>dvi.gov.lv</a>.
        </p>
      </Section>

      <Section id="changes" heading="Changes to this page">
        <p>When what we record changes, we update this page and the date at the top.</p>
      </Section>

      <Section id="request" heading="Send a privacy request">
        <p>No account or email address needed.</p>
        <PrivacyRequestForm />
      </Section>

      <p className="mt-12 text-sm font-bold">
        <Link to="/editorial" className={link}>Back to the lists</Link>
      </p>
    </div>
  );
}
