# Interview prep

When a company calls back or sets an interview, write one prep document for that interview. It takes every claim on the resumes the user sent that company and gives what the claim means, what the user actually did, the evidence behind it, and how to talk about it. The research and the explaining are the agent's job. The document never tells the user to "be ready to explain" a term. It explains the term.

## 1. Gather what was sent

- `application_list`, then `application_get` for every application at the company, not only the one being interviewed for. Anything on any resume they received can come up.
- Use the resume each application sent, exactly as sent: its `resume_md`, or the text of its PDF through `document_list` and `document_get`. The library may have changed since, so never rebuild the resume from current entries.
- Read the notes of each application: the decode, the company deep dive, the truth-check log and the interview stories step 13 saved.
- Read the thread with the company (`mail.py history --with @<their domain>`), where mail is connected. Note who the interviewer is, their role, the date and time with its time zone, the length and the format.

## 2. Make the document first

Create it before the research, with a heading for each section below and a line under each saying it is still being filled. Write to where the user keeps documents (`setup.md`, the documents connection): Google Docs by default. When the only route to Google Docs is the Drive API, upload the document as markdown with `mimeType` `application/vnd.google-apps.document` and the media part typed `text/markdown`, and Drive converts headings, tables, bold and links. Replace its contents later by uploading again to the same file id (`uploadType=media`), which keeps its link. Without a documents connection, write a markdown file and give the user its path. The document stays private to the user.

Sections:

1. **The interview.** Who, when (in the user's time zone and the interviewer's), how long, for which role, and the history so far as a dated table from the mail.
2. **One section per role on the resumes sent.** Each claim in its own subsection, in resume order: the summary, every bullet, the clients or context line, and the skills or technologies line.
3. **Where the resumes differ.** Every place two resumes the company received word the same fact in ways that point different ways, and the honest way to reconcile each. A line one resume has and another leaves out is not a difference.
4. **Timeline.** Dates, overlaps, gaps and titles, as an interviewer or a background check would see them.
5. **Questions to ask them.** Built from the deep dive and the listing, suited to the interviewer's role.

## 3. Research each claim

For each claim, write:

1. **Word for word.** The exact text, and which resumes carry it.
2. **Plain meaning.** Every technical term and phrase explained in plain words (what a spike is, what a cutover is, what a coverage floor is), and what the claim connects to in the business.
3. **What the user actually did.** Facts from the library entry the line came from (`library_get`, with its `source`), the evidence behind it (`evidence_get`), and the primary source that evidence names: the pull request, the ticket, the doc, the public page. Quote and date it, link it, and say apart what others did.
4. **Numbers.** Each number: where it comes from, how it was measured, and its caveats. A number the sources do not give is left out.
5. **Why it is on this resume.** Which part of the listing it answers.
6. **Likely questions.** Each with an answer in the user's own first-person voice, built only from the evidence. Where no source answers a question (why they left, what they would do differently, a decision whose reason was never written down), say so and that the user decides the answer before the interview. Never write one for them.
7. **Risks.** Only what the page says is checked: every line must be true, and no line needs to be the whole truth. A line the user has already ruled on, as the library entry's source notes or the profile's rules record, is not raised again. What the user chose to leave off a resume, or words one resume has and another does not (a clause, a detail, an audience), is not a risk, a gap or a difference to raise. Whatever the evidence does not support, what is overstated, what was still in progress, what an interviewer will likely misread, and what no source could confirm, marked "not verified", each with the honest wording to use instead.

Put every claim through these checks before writing its risks. Each one catches a kind of overstatement that reads fine on the page and fails when asked about:

- **Absolute words.** For "never", "every", "all", "only", "fully" and "whole", look for the counterexample: an incident, a rollback, a reopened ticket, an item left out. One is enough to make the word the risk.
- **Tense and dates.** A present-tense line ("teaching", "ongoing", "Present") is checked against the role's real end. A role record or library date is checked against the primary documents that settle it: the offer, the separation notice, a signed contract or statement of work, the first and last commit. Only the dates the resume shows are checked. Anything after the last date a resume shows for a role, such as a renewal, an extension or a new contract, stays out of the document even when the mail shows it.
- **Status at the time.** Each part the claim names was shipped, merged, released, switched off or still in review. "Added to the pipeline" means merged into the main branch. Say which, for every part, reading the status notes the evidence keeps for each piece of work (such as "in review" or "shipped dark") rather than only its headline.
- **What it stands on.** When the line says built, custom, re-platformed or led, find what it was built on (a library, a framework, a teammate's earlier work) and who started it, from the repository's first commits and its dependencies.
- **Scope of automation.** What the pipeline or job actually does against what the line implies: which platforms, which artifacts, which steps still need a person.
- **Each number's first appearance.** Find where the number was first written, in the user's old resumes, mail or notes, and compare its wording then with now. A tool or method named later is the user's recollection, not a measurement.
- **Public records.** Open the public page the claim touches (a store listing, a profile such as IMDb, a project's issues and releases, an app's own data through its public API) and report what it shows against the line.
- **The user's own words.** Before writing that no source answers a question, or telling the user to decide or check something, look where the answer may already be: the profile (pay floor, preferences, departures, references, rules), the role records, the user's comments in the evidence, the notes a library entry's source names, and their mail. Only a question none of these answers goes to the user.
- **Across resumes.** Compare the claim's wording on each resume the company received. Two wordings of one fact that point different ways (who did the work, what the benefit was) go in the differences section.

Where a repository the evidence cites has moved or been archived, cite where the code lives now.

Then open the document with a short list of the ten things most likely to go wrong in the interview, each naming the section that explains it, and a list of the questions only the user can answer, such as why they changed careers or what happens to other work if they take the job.

The research may go to subagents in parallel, one per role, each briefed with this list, the checks and the sources. Their reports are claims. Before anything goes in the document, check its key facts against the source (the quote is in the file, the pull request says what the report says, the number matches the measurement), and mark what could not be checked "not verified".

## 4. Check the document

Before handing it over, have a fresh reader check it, one that gets the document, the resumes sent and the profile, and nothing about how the document was written. Where the host cannot start agents, do it yourself as a separate pass from the sources, without reusing your drafts. The reader reports:

- **Wrong facts.** The 20 most specific facts (dates, counts, quotes, titles, pull request numbers), each checked against its cited source, with the source's own text for any that do not match.
- **Questions handed back.** Every place the document tells the user to decide, check, confirm or "be ready to" something that the profile, the role records, the evidence or the mail already answers.
- **Omissions raised.** Every place it treats something a resume leaves out, or words one resume has and another does not, as a risk, gap or difference. Two wordings of one fact that point different ways (who did the work, who benefited) belong in the differences section and are not findings.
- **After the dates.** Anything about what happened after the last date a resume shows for a role.
- **Against a ruling.** Every place it re-raises, or advises against, something the user already ruled on: the profile's rules, a role record's context, or a library entry's source notes (such as a sentence the user chose to keep).

These are not findings: a "not verified" note or a "how it was measured is not recorded" caveat, which step 3 asks for; a fact left out because it falls after the resume's dates; and two wordings of one fact placed in the differences section.

A ruling is a choice the user recorded on that exact point, in the profile's rules, a role record's context or a library entry's source notes. A line the user approved the wording of is not by that alone a ruling on its risks.

Fix each finding, or keep the text with a reason when the finding conflicts with step 3 or its source does not hold, and log each answer in the application's notes under "Interview prep check log" with `application_save`. A re-check gets the earlier findings and their answers and checks only the lines that changed and the findings still open, so each round builds on the last instead of sampling new facts. Stop after three rounds, and list what is still open at the top of the document.

## 5. Fill in and hand over

Put each section in as soon as it is checked, so the user can read while the rest is researched. Then save the document's link to the application's notes under "Interview prep" with `application_save`, and set its follow-up date to the interview date. Give the user the link.

Nothing in the document is sent to the company or anyone else.
