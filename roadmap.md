# Roadmap

## 2027 projects title section
- [x] Refine only the title and introduction, presenting projects as ambitions rather than commitments.
- [x] Check desktop and mobile presentation and confirm both project cards remain unchanged.

## Cup finished-event UI
- [x] Replace public Cup registration promotions with an event archive and thank-you.
- [x] Update Cup navigation, format context and press event invitations without changing payments or the saved draw.
- [x] Check desktop and mobile pages.
- [x] Add confirmed winners: Cup Southside FC, Plate Polonia FC, Player of the Tournament Richkov Boevi.


## Registration despite 32 teams
- [x] Keep team registration open beyond 32 without changing free-agent limits or the tournament draw.
- [x] Deploy and verify the registration form against the live capacity response (32 teams, team registration open); all five capacity tests pass.

## Admin data export
- [x] Add a passcode-protected ZIP export with a deduplicated contact list and every admin dataset.
- [x] Test contact merging and spreadsheet safety, then verify a real admin download.

## Sold-out Cup
- [x] Mark Cup promotions and pages SOLD OUT and invite spectators for free food, local musicians and poets.
- [x] Close new team checkouts without disrupting existing squads or paid sessions.
- [x] Verify desktop/mobile notices and entry closure.

## Close individual Cup registration
- [x] Remove the empty Free Agents team to leave one team place available.
- [x] Remove individual registration and block new individual checkouts.
- [x] Verify the remaining team count, public pages and closed checkout.

## Official statement
- [x] Add the exact signed manifesto near the top of the homepage.
- [x] Align organisation summaries, programme introduction, volunteer introduction and FAQs with the manifesto.
- [x] Verify the statement, FAQs and desktop/mobile layout.

## Talent blog feature
- [x] Add the saved talented people profiles to the existing blog and homepage blog section.
- [x] Verify the article, portraits and mobile layout.

## Volunteer sign-up
- [x] Create the /volunteer roles page and role-linked form.
- [x] Save validated submissions privately and verify submission on desktop and mobile.

## Platinum redesign
- [x] Apply platinum and green tokens and Sora/Manrope throughout all pages.
- [x] Refine the homepage into an editorial magazine layout and simplify decorative treatments.
- [x] Refine Cup, Talented People, registration and admin presentation without changing payment logic.
- [x] Verify public pages and navigation at desktop and phone widths; check private admin gate.

- [x] Rebuild Cup backend on Lovable Cloud (schema, functions, client)
- [ ] Wire Cup payments to built-in Stripe (checkout, webhook, confirm-payment, embedded form)
- [ ] Verify end-to-end Cup checkout flow in preview with test card
- [ ] Audit codebase business logic (payments, registration, admin, tournament) for gaps
- [ ] Fix identified gaps and write a preview test plan for the user
- [x] Redesign the Cup page as a clean event landing page with integrated registration
- [x] Turn the public tournament page into a visual 32-team Cup and Plate bracket
- [x] Find and import confidently identified public photos for the Thirty Under Thirty honourees; leave uncertain matches blank (10 portraits imported)

## Tournament Control Centre
- [x] Restart the Live Match Centre at the first playable fixture without changing the draw; separate automatic byes from the played-match counter and verify the first game is ready.
- [x] Reveal complete two-team match-ups with both named squads over the existing cinematic film; verified 16 reveals, saved progress, fixture review and mobile framing with isolated writes without changing the live draw.
- [x] Replace rejected flat artwork with a photorealistic cinematic film; verified moving footage, repeat reveals, real named squads, reload, mobile framing, reduced-motion changes and cancelling mid-reveal with isolated writes.
- [x] Replace angular pack graphics with fluid ribbons, fireworks, balloons and diagonal galloping horses; verified repeated reveals, named squads, mobile celebration, reload and reduced motion with isolated writes.
- [x] Add a typed-confirmation tournament reset with keep/clear team options; verified both resets, reload, fresh raffle, sign-up reimport and mobile confirmation using isolated writes without changing real tournament or registrations.
- [x] Refresh the organiser screens with liquid glass and a classic football pack reveal; real named squads, 32 reveals, reload/resume and phone layouts verified using isolated writes without changing the real draw.
- [x] Add stream-ready Raffle Mode with one-at-a-time animated reveals, saved progress and automatic fixture pairing; verified 32 reveals, reload/resume and mobile using isolated browser saves without changing the live draw.
- [x] Show every match's planned and updated kick-off with pace comparison; verified all 46 real fixtures, search, organiser/operator access and desktop/mobile display.
- [x] Registration, draw, Cup/Plate progression, brackets, live centre, schedule, corrections, results and export at /cup/control.
- [x] Simulated a full 46-match dummy tournament in the browser; test data cleared.
