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
3. **Title and summary.** `library_search` the summary entries with the top focus as the query, take the closest variant, then tune it. The summary names the listing's exact role title, carries five to eight of its keywords, and reads: [role] with [years] years in [domain], who has shipped [strongest relevant result]. Three lines at most.
4. **Bullets.** Retrieve, then choose:
   - Run `library_search` with one query per must-have and nice-to-have from the decode, filtered to the chosen roles and to confirmed entries. Its results are already reranked against those queries and thinned of near-duplicates.
   - Fetch the hits with `library_get`. Score each by the focus it serves, times that focus's weight. Per role keep the top three to five.
   - The first bullet of each role answers the listing's top must-have that role can prove. The second shows end-to-end scope.
   - When a role comes back thin, search again with the listing's other wording for the same need before deciding the library lacks it.
5. **Skills.** Only skill entries in the library. Group as Languages, Frameworks, Tools, Practices. Every hard skill from the listing that the user has appears here in the listing's exact wording, with both the full name and the acronym where one exists ("Continuous Integration (CI)"). Leave out anything assumed (office software) and anything touched once.
6. **Projects**, only when they help: real users, open source or shipped work, as `Name | Technologies | Link`.
7. **Length and level.** Set by the level the decode names.
   - Senior and above: up to two pages, every relevant role with its full detail. A founder or executive role is always included.
   - Junior and mid-level: one page, only the most relevant roles. A role whose title sits far above the listing's level (founder, CTO, director) is left off when the timeline stays gap-free without it.
   - A role that appears always carries its real title, never a lesser one. Page one carries the case on its own either way. Each addition costs an equal cut elsewhere.

Before writing, mark each pick as LEAD WITH, EMPHASIZE, QUANTIFY or DOWNPLAY in the analysis, so the plan is visible.

## Write the bullets

- **Message first.** Before any wording, name the one thing the bullet has to tell the reader: how big the job was, how the user worked, what changed for users and by how much, or a risk they removed. Then choose the facts that prove that message, and only then the words. Each bullet in a role carries a different message, and two bullets never claim the same number. A bullet that lists what the user touched without scale, result or a specific detail has a message but no proof: find the proof or drop it.
- **Shape:** [verb] + [what, technically] + [scale or result] + [technology]. Example: "Rebuilt checkout flow in React and TypeScript, raising add-to-cart rate 27%." Or: accomplished [X], measured by [Y], by doing [Z].
- Result before action before tool. One or two lines. Two or three numbers at most.
- **Verbs:** shipped, built, led, redesigned, cut, raised, owned, defined, aligned, mentored, migrated, scaled. Never "responsible for", "helped with", "assisted", "participated in".
- Use the listing's keyword only where the fact matches it. Translate the company's words for a thing ("design system" against "component library") when it is the same thing.
- For the hiring-manager read, two or three bullets show the judgement: facing what, decided what, did what, got what.
- Keep one or two "hook" details the interviewer will ask about, and note them in the application's notes.

Every changed bullet is shown as:

```
Library: <the confirmed entry, verbatim from library_get>
Resume:  <the tailored line>
Why:     <must-have or signal it serves, keywords used>
```

## Keyword coverage

List each keyword from the decode as found (with count), close (the user has "risk mitigation", the listing says "risk management": use theirs if true), or missing. Coverage is matched keywords over required keywords. Aim for 80% or more of the must-have keywords, each two to four times across summary, skills and bullets. Never add a keyword for a skill the user lacks to raise the number. A missing must-have stays a gap.

## Format (`template.html`)

One column, no tables, text boxes, graphics, icons or skill bars. Contact details in the body, not a header or footer. Standard section names: Summary, Experience, Skills, Projects, Education. Dates as "Jan 2024 – Dec 2026". A standard font at 10 to 11 point, name 18 point, headers 12 point, margins 0.5 to 0.75 inch. No photo, birth date or street address.

## Make the PDF

Fill `template.html` from `resume_md` and the profile (name, contact line, education), save it as the application's `resume_html`, then call `pdf_render` with the application's id and the file name `<First>-<Last>_Resume_<Company>_<Role>.pdf`. When an application asks for Word, make a .docx from `resume_md` with whatever document tool the agent has.

## Checks

Each passes before the PDF is handed over:

1. Every bullet traces to a library entry, shown in the diffs.
2. Every number is confirmed, or listed under "Numbers to confirm".
3. Organization names and dates match `role_list` exactly, and each title is one of that role's approved titles.
4. The summary names the listing's role title.
5. The top five must-haves each appear in the summary, skills or a lead bullet.
6. Must-have keyword coverage is reported, with any gap named.
7. One page for junior and mid-level, two at most for senior, and the PDF's text is selectable.
8. No banned verbs, no buzzwords the user would not say aloud.
9. `timeline_check` on the roles shown returns ok: no gap, no month with more than two roles, no full-time overlap beyond a handover.
