# Write the tailored resume

## Choose the content

Every choice below follows the profile's `rules` first (`SKILL.md`, Steps).

1. **Focus.** Name one to three focus areas from the decode with weights that add up to 1 (for example frontend architecture 0.6, performance 0.4). Every choice below follows them.
2. **Roles.** Chosen fresh for each listing from `role_list`, most recent first, up to five.
   - Roles that set the user apart (an earlier career, teaching) stay on every resume, shrunk to what the listing values.
   - Among similar roles, such as overlapping jobs in the same field, keep only the most relevant.
   - How contract work is grouped, one consulting entry with its clients or each engagement on its own, is chosen per listing. Titles come from the role's approved variants.
   - No month shows more than two roles, and only one of them reads as a full-time job, so the user never looks spread too thin. Contract engagements go under a consulting entry as clients, the current period is led by the role that fits the listing best, and the rest appear as projects or clients when the listing needs what they prove. A short overlap at a handover is fine.
   - A gap never is: from the first role shown to today, every month is covered by a role on the page. When dropping a role would leave a gap, keep it, swap in another role from those months, or group it under the consulting entry.
   - Run `timeline_check` on the roles chosen before writing anything else.
3. **Title and summary.** `library_search` the summary entries with the top focus as the query, take the closest variant, then tune it to the listing.
   - It names the listing's exact role title and carries five to eight of its keywords.
   - Each sentence proves a different need from the top of the decode's ranked needs, with the user's strongest confirmed proof of it, so the summary covers the listing's breadth. No sentence's main point restates another's. A need may come up again in passing.
   - It tells who the user is as an engineer through the thread that runs through their roles, such as someone who keeps owning a problem past the ticket, or a career changer whose earlier craft shows in the work. It never lists features or technologies for their own sake and never names a trait outright ("detail-oriented", "team player").
   - A profile rule on the summary's length or form wins. Otherwise three lines at most.
4. **Bullets.** Retrieve, then choose:
   - Run `library_search` with one query per must-have and nice-to-have from the decode, filtered to the chosen roles and to confirmed entries. Its results are already reranked against those queries and thinned of near-duplicates.
   - Fetch the hits with `library_get`. Score each by the focus it serves, times that focus's weight. Per role keep the top three to five.
   - The first bullet of each role answers the highest ranked need that role can prove. Heavier needs get the lead positions, the strongest proof and more of the page's main points.
   - When a role comes back thin, search again with the listing's other wording for the same need before deciding the library lacks it.
   - When the listing names a feature or technology that a scope line mentions only in passing, use that feature's own bullet (`library.md`, Features). A scope line on the page then drops every feature that has its own bullet there, so no feature appears twice.
5. **Skills.** Only skill entries in the library. Group as Languages, Frameworks, Tools, Practices. Every hard skill from the listing that the user has appears here in the listing's exact wording, with both the full name and the acronym where one exists ("Continuous Integration (CI)"). Leave out anything assumed (office software) and anything touched once. A role's technologies line, where one is shown, lists the listing's technologies first.
6. **Open source.** Contributions to other people's projects get their own Open Source section, right after Experience. Each one names the project, says what the change did, and links its pull request. "Merged upstream" is written only for a pull request that merged.
7. **Projects**, only when they help: the user's own work with real users or shipped, as `Name | Technologies | Link`.
8. **Length and level.** Set by the level the decode names.
   - Senior and above: up to two pages, every relevant role with its full detail. A founder or executive role is always included.
   - Junior and mid-level: one page, only the most relevant roles. A role whose title sits far above the listing's level (founder, CTO, director) is left off when the timeline stays gap-free without it.
   - A role that appears always carries its real title, never a lesser one. Page one carries the case on its own either way. Each addition costs an equal cut elsewhere.

## Plan the page

Before the user sees a draft, list every line the resume will carry (each summary sentence, each bullet, each project and open-source entry, the earlier-career line) with the ranked need it proves and how strongly:

| Line | What it proves for this listing | Match |
|---|---|---|

- **Strong:** direct proof of a heavy need.
- **Medium:** proof of a light need, or a main point another line already makes.
- **Weak:** no tie to this listing.
- **Rule:** kept by one of the profile's rules.

Then refine it, still before the user sees it:

1. Each line makes one main point, its message. The main points are shared out by the needs' weight: a heavy need can lead several bullets, each with different proof, while a nice-to-have leads one at most. A need may also come up in passing inside a line whose main point is something else, and that is fine. What gets cut is a main point that repeats the proof another line already gives.
2. Every Weak line, and every Medium line whose main point repeats another line's, is swapped for a confirmed entry that proves a ranked need no line covers yet: run `library_search` for each uncovered need, highest ranked first. When nothing fits, the line is dropped.
3. A Rule line is kept at the least the rule asks for, such as one open-source entry when the rule asks only for the section.
4. Read the ranking down and check the page follows it: every top need has a Strong line, the lead bullets serve the heaviest needs, and each need's share of main points matches its weight, with no requirement outweighed by a nice-to-have.
5. Repeat until nothing is left to swap.

The final table goes to the user with the draft, so every line arrives with its reason.

## Write the bullets

- **Message first: what it proves about the user.** Before any wording, name the one thing the bullet proves about the user as an engineer: that they own a problem past the ticket, make a case and bring the team along, turn messy outside rules into working software, protect customers from costly mistakes, unblock themselves without overstepping, or raise the team's standard. A category ("Scope", "Checkout", "Speed") is not a message. Then choose the facts that prove it, and only then the words. The bullet shows the trait through the situation, the decision and the outcome, and never names it outright. Each bullet in a role carries a different message, and two bullets never claim the same number.
- **A list of features is not a story.** A bullet that lists what the user built (features, screens, tools) tells the reader what exists, not who built it or why it mattered. Find the decision or the outcome behind it, or give each feature its own bullet (`library.md`, Features).
- **Enough story, and no more.** Every bullet carries a claim and its proof, read in one pass. Two failures sit on either side:
  - *Too much story:* an anecdote. The bullet walks through the problem or lists the bugs met along the way ("a cart that emptied on refresh, coupons that applied twice") and never says what changed. A problem-first bullet keeps the problem to one short clause and ends on the outcome: "Closed stores used to keep taking orders that never arrived. Built a closure switch that pauses ordering across every app, with no deploy."
  - *Too little story:* a flat task. The bullet says what was built and nothing else ("Built the shared component library and dark mode the booking screens use"). Add the reason it mattered, the decision behind it or what it changed. When the entry holds none of those, ask the user (`interview.md`) or drop the bullet.
- **The X-Y-Z test.** Every bullet carries all three parts of "accomplished X, as measured by Y, by doing Z": the result (X), how it was measured (Y) and what the user did (Z). It is a test of content, never a template. The parts come in any order, and "as measured by" never appears on the page, since one shape on every line is a tell (Vary the shape). A bullet missing Z is a vague claim, one missing X is a flat task, and one that spends its length on Z without reaching X is an anecdote. Where no metric exists yet, a concrete change someone could observe stands in for Y ("customers see a store is closed before they order, not after"), never an invented number. Example, result first: "Signups rose 18% after leading the move from a five-step onboarding to a single screen."
- **Impact over mechanics.** Say what changed for users or the business and why it was worth doing, not how the code works or what the bug was. Mechanics stay only where they are the impressive part ("runs the same web checkout inside the iOS and Android apps").
- **Numbers in context.** A number a reader could misjudge gets what makes it fair: the timeframe ("in six weeks"), the starting point, or the size of the business. A number that reads weak even in context, such as test coverage still below the norm or a rise that rests on very low volume, is reframed around what the user started and left in place, or left out. Name the tool a metric came from where it adds weight (Lighthouse, Google Analytics, an A/B test).
- **No share-of-code numbers.** Never a percentage or count of the commits, lines, changes or codebase the user wrote. More code does not make a better engineer, and the number invites the wrong reading.
- **Every phrase earns its place.** A detail the listing does not ask for is cut, however true. A tool is named only when the listing asks for it or the name itself impresses. Otherwise the result carries the line ("rebuilt site search and doubled search-driven purchases", not the search vendor's name).
- **Lists in the reader's order.** A list of platforms, products or skills runs from what this listing values most to least ("iOS, Android, the web and the admin console" for a consumer mobile role).
- **The level of detail a hiring manager wants.** State the point, not the mechanism behind it ("every release gated on end-to-end tests", not which test each new screen must have).
- **Exact method words.** A term of art is used only where it holds: "test-driven" only where the tests were written before the code, "led" only where the user led. Where it does not hold, describe what was done ("gated on tests").
- **No word that shrinks another part of the work.** "Actually used", "just", "simple" and the like belittle whatever sits next to them.
- **Read it as a stranger would.** Wording that could suggest overstepping ("shipped the app before the API was finished") or something underhanded ("scraped a partner's portal for its data") is reframed around the legitimate intent and who agreed to it ("agreed the data shapes with the API team and built against mocks, so both sides could plan", "built a sync with a partner portal that offers no API, with the partner's sign-off").
- **Vary the shape.** A page where every bullet is built the same way (verb, task, number, tool) reads as machine-written. Let the message pick the shape. Some bullets lead with the result, some with the problem, some with the scale. Mix one-line and two-line bullets, and put the number at the start of one and the end of another. Two bullets in a row never open the same way. For example:
  - Action, then result: "Rebuilt checkout in React and TypeScript. Add-to-cart rose 27%."
  - Result first: "Cut page load from 4.1s to 1.2s by serving product images from a CDN."
  - Problem first: "Nightly billing jobs failed about once a week. Rewrote the retries around idempotency keys and the failures stopped."
  - Scope: "Owned the iOS and Android release pipeline for 40,000 weekly users, from signing to store review."
- One or two lines. Two or three numbers at most.
- **Verbs** name what happened: shipped, built, wrote, ran, fixed, cut, raised, moved, owned, led, mentored, migrated. "Led" only where the entry says the user led.
- **Specific beats polished.** Every bullet, and the summary, carries at least one confirmed number or one concrete noun: a named tool, standard, system, customer or outcome. A value claim with neither ("improved performance", "enhanced the user experience", "added value across teams") is rewritten with the number or the named thing from the entry, or dropped. When the entry itself is vague, ask the user for the specific (`interview.md`) instead of polishing the words around it. A plain line with a real number beats a smooth line without one.
- Use the listing's keyword only where the fact matches it. Translate the company's words for a thing ("design system" against "component library") when it is the same thing.
- For the hiring-manager read, two or three bullets show the judgement: facing what, decided what, did what, got what.
- Keep one or two "hook" details the interviewer will ask about, and note them in the application's notes.

Every changed bullet is shown as:

```
Library: <the confirmed entry, verbatim from library_get>
Resume:  <the tailored line>
Why:     <must-have or signal it serves, keywords used>
```

## Wording that reads as machine-written

Recruiters and screening tools reject resumes that read as generated. None of these appear anywhere on the resume or cover letter, the summary included. A profile rule can add to the list.

- **Stock verbs:** spearheaded, leveraged, drove (as in "drove growth"), fostered, streamlined, orchestrated, championed, pioneered, revolutionized, empowered, catalyzed, harnessed, utilized, facilitated, elevated, bolstered, honed, delved, synergized. Also the weak ones: "responsible for", "helped with", "assisted", "participated in".
- **Stock phrases:** "into actionable insights", "data-driven decisions", "cross-functional collaboration", "best-in-class", "cutting-edge", "state-of-the-art", "robust and scalable", "seamless", "end-to-end solutions", "results-driven", "passionate about", "proven track record", "fast-paced environment", "a wide range of", "mission-critical", "game-changing", "transformative", "fostering a culture of", and "at scale" with no scale named.
- **Empty intensifiers:** highly, extremely, significantly, successfully, effectively, seamlessly, key, critical, innovative, strategic, when no fact in the line backs them.
- **Tacked-on clauses:** ", ensuring ...", ", enabling ...", ", resulting in ...", ", driving ..." added to the end of a bullet. Give the outcome its own sentence with its number, or cut it.
- **Lists of three for rhythm:** "scalable, reliable and maintainable", or three abstract nouns in a row. A list stays only when each item is its own confirmed fact, and lists of two or four are as normal as three.
- **One shape for every bullet:** every bullet in a role opening with a past-tense verb and ending in a percentage, or every bullet the same length (Vary the shape, above).
- **Em dashes**, anywhere. Use a comma or a full stop. Date ranges keep their en dash ("Jan 2024 – Dec 2026").

## Keyword coverage

List each keyword from the decode as found (with count), close (the user has "risk mitigation", the listing says "risk management": use theirs if true), or missing. Coverage is matched keywords over required keywords. Aim for 80% or more of the must-have keywords, each two to four times across summary, skills and bullets. Never add a keyword for a skill the user lacks to raise the number. A missing must-have stays a gap.

## Format (`template.html`)

One column, no tables, text boxes, graphics, icons or skill bars. Contact details in the body, not a header or footer. Standard section names, in this order: Summary, Experience, Open Source, Skills, Projects, Education. Open Source and Projects appear only when they have entries. Dates as "Jan 2024 – Dec 2026". A standard font at 10 to 11 point, name 18 point, headers 12 point, margins 0.5 to 0.75 inch. No photo, birth date or street address.

## Make the PDF

Fill `template.html` from `resume_md` and the profile (name, contact line, education), save it as the application's `resume_html`, then call `pdf_render` with the application's id and the file name `<First>-<Last>_Resume_<Company>_<Role>.pdf`. It keeps the PDF with the application in the database and returns a working copy's path for uploading. Never copy the PDF anywhere else, such as the Desktop. `document_get` writes it out again on any machine. When an application asks for Word, make a .docx from `resume_md` with whatever document tool the agent has.

## Checks

Check 7 runs on the PDF. Every other check runs on `resume_md` before the PDF is made. Each passes before the PDF is handed over:

1. Every bullet traces to a library entry, shown in the diffs.
2. Every number is confirmed, or listed under "Numbers to confirm".
3. Organization names and dates match `role_list` exactly, and each title is one of that role's approved titles.
4. The summary names the listing's role title.
5. The top five must-haves each appear in the summary, skills or a lead bullet.
6. Must-have keyword coverage is reported, with any gap named.
7. One page for junior and mid-level, two at most for senior, and the PDF's text is selectable.
8. Nothing from "Wording that reads as machine-written" is on the page: search the text for each listed word and phrase, and for "—". Each hit is rewritten.
9. The shapes vary: no two bullets in a row open the same way, and no role's bullets all follow one build.
10. Every bullet and the summary carry a confirmed number or a concrete noun (Specific beats polished). No value claim stands without one.
11. Every bullet's message names what it proves about the user, not a category, and no bullet is a bare list of features, an anecdote with no outcome, or a flat task with no reason, decision or result, and every bullet passes the X-Y-Z test (Message first, A list of features is not a story, Enough story, and no more, The X-Y-Z test).
12. No two lines make the same main point with the same proof (a passing mention is fine), the summary's sentences each lead with a different heavy need, the main points are shared out by the needs' weight, and a scope line names only features with no bullet of their own.
13. No share-of-code number, and every number a reader could misjudge carries its context (Numbers in context).
14. The page plan goes to the user with the draft, with no Weak line, no Medium line that repeats another line's point, and the page weighted by the decode's ranked needs (Plan the page).
15. Nothing from Every phrase earns its place through No word that shrinks another part of the work is broken: no unasked detail or unimpressive tool name, lists in the reader's order, no mechanism the reader doesn't need, exact method words.
16. `timeline_check` on the roles shown returns ok: no gap, no month with more than two roles, no full-time overlap beyond a handover.
17. The `truth-checker` agent returns `PASS` on the final `resume_md` (`SKILL.md`, step 8).
