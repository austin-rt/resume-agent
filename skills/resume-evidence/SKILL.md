---
name: resume-evidence
description: >-
  Gather everything the user built, fixed and owned from their work history (git repositories, pull
  requests, issue trackers, docs, email and chat they connect), verify it shipped, put real numbers
  on it, and write it up through every resume lens: user-facing changes, bug impact, engineering
  contributions, recognition, release timeline, STAR stories, skills and ownership, company impact,
  measured impact, delivery speed, team context, and phrasing that mirrors current job postings. Use
  whenever the user asks to gather their contributions or accomplishments, quantify their impact,
  prepare a brag doc or portfolio, write STAR or interview stories, mine a repository's history for
  their work, "what did i build here", "what was my impact", or "/resume-evidence". Read-only in
  every source; results go to the evidence store and, with the user's approval, the experience library.
---

# Resume evidence

The user wants a record of the work they did and how to explain it on a resume. Every line comes from evidence (a commit, a ticket, a pull request, a page, a message), and every line is about their contribution to the product, never about their employer's secrets.

## Ground rules

- **Read-only.** Never post, comment, react, transition, edit or create anything in any source. Never write to a repository.
- **Pull only what a lens needs.** Pass explicit field lists to tracker APIs, page through results, and stop once the question is answered.
- **Nothing confidential in the output:** no ticket keys, customer, prospect or partner names, dollar or revenue figures, environment or internal system names, code identifiers. People's names appear only in the recognition lens, as possible references.
- **Regulated data never leaves its system.** No patient, financial-account or other personal records in evidence or output.
- **Activity counts are not impact.** Commits, lines and tickets closed never headline. Use a count only when it describes what users or the company got (question types supported, tables made accessible, screens reusing a component, customers whose requests were delivered).
- Mark anything concluded rather than read as "(inferred)". When a number rests on an assumption, say which one in one sentence.
- **Delegate wide pulls** to the `evidence-gatherer` agent, one source per agent, run in parallel. Write the lenses yourself.

## Sources

Ask the user which of these to use, and for each one, which organizations, repositories and date ranges are theirs. Use whatever the agent can reach, and read the profile's `setup` field first (`tailor-resume` skill, `setup.md`): a source the user declined there is never offered again. A source that is not connected is named as missing, never filled in, and the user connects it in their own agent if they want it.

| Source | How |
|---|---|
| Local git repositories | `git log --author=<their emails> --no-merges` with committer dates |
| GitHub | `gh` (`gh search prs --author`, `gh pr view`, `gh api`) |
| GitLab | `glab` (`glab api`, merge requests by author) |
| Bitbucket | its REST API with the user's app password |
| Issue trackers (GitHub Issues, Jira, Linear) | their CLI, API or MCP server |
| Docs and wikis | their API or MCP server: pages the user created or edited |
| Email and chat | their MCP server or export: recognition and outcomes only |

## 1. Collect the raw evidence

Each item goes into the store with `evidence_add`: a stable `source_ref` (repository and hash, a URL, a message id) so a re-run refreshes instead of duplicating, the organization, the date, a title and a short body. Pull in parallel:

- **Git:** the user's non-merge commits with dates and subjects, the files they created that still exist, the shared components and utilities they created, the tests they wrote, their tooling commits.
- **Pull and merge requests:** the ones they authored and the ones they reviewed.
- **Tickets:** stories and tasks assigned to them that are done (title, description, type), and bugs assigned to them that are done (title, description, priority). Exclude won't-do from "fixed" counts.
- **Docs:** pages they created or contributed to, and release notes that mention them.
- **Chat and email:** recognition from others (thanks, praise, demo reactions) and business outcomes tied to their work. Paraphrase, with a short quote of the praise itself at most.
- **Request backlogs:** customer and partner feature requests that link to their stories, with requester counts and priority labels (counts only, no names).

## 2. Verify what shipped

The main branch may squash or rebase merges, so commit hashes will not match. Count a commit as shipped when any of these holds:

1. its ticket key appears in the main branch's log (subjects and bodies);
2. its exact subject appears there;
3. at least 60% of the substantive lines it added (15 or more characters) exist in the main branch's current version of those files.

A ticket is shipped when any of its commits is. Mark the rest "no evidence" in their metadata and keep them out of resume claims. Use committer dates for when something landed, since rebased commits keep their author dates.

## 3. Build the records

Group the evidence by ticket ("no ticket yyyy-mm" for the rest), using `evidence_search` to pull related items together. Write one record per distinct user-facing change:

```
AREA: <product area>
TYPE: <new feature | improvement | bug fix | accessibility>
CHANGE: <what users can now do or no longer suffer>
USER PROBLEM: <the problem or risk before, from the ticket; "(inferred)" otherwise>
DETAILS: <limits, scope, defaults; or "none">
SHIPPED: <yes | no evidence>
EVIDENCE: <"ticket + N commits" or "N commits, no ticket">
```

Save each record with `evidence_add` as source type `record`. Skip purely internal changes unless they enabled a user-visible one. Search the records for ticket keys and names before showing them.

## 4. Write the lenses

Each lens starts with `evidence_search`, one query per question it answers, then `evidence_get` for the items it cites.

1. **What they built and fixed:** one plain line per user-facing change.
2. **Bug impact:** bugs grouped by impact (data loss, wrong send or compliance risk, blocked flow, wrong information shown, accessibility, usability, visual), with the most significant called out.
3. **Records:** the section 3 records, in full.
4. **Engineering contributions:** shared components and utilities they created, tests they wrote, code they reviewed, developer tooling, and AI-assisted workflows they introduced.
5. **Recognition and credit:** praise from colleagues, possible references, and releases they are credited on.
6. **Release timeline:** only the milestones their records tie to them.
7. **STAR stories:** Situation, Task, Action, Result. Favor root-cause bugs, migrations and features with a clear user or business stake.
8. **Skills and ownership:** the libraries they imported in lines they added, the file types they changed, and the date range they worked in each area (no commit counts).
9. **Company impact:** outcomes such as a new product line, sales enablement, retention, compliance and deliverability, data trust, prevented lost work, accessibility, team velocity, and research-driven fixes.
10. **Measured impact:** customer requests delivered and distinct requesters, accessibility scope from the ticket text, and reuse of their shared code (how many screens import it), plus turnaround on a named customer request.
11. **Delivery speed:** start is the earliest of the ticket's move to in progress and their first commit naming it. Hand-off is the first move to review, merged or QA. Done is the last move to done. Report medians and the share within 1, 3, 5 and 10 business days, split by bugs and features, with the coverage (measured out of total). Leave out request-to-release lead times: they measure backlog wait, not the user.
12. **Team context:** the core team size during their tenure, their share of changes in their area (only to support "lead" or "primary"), and their dates.
13. **Market framing:** pull 12 to 15 current postings for the target role, find the recurring themes and their exact phrasing, then rewrite the headline, summary, bullets and skills in that language without changing a single fact.

## 5. Hand it over

Finish with a resume-ready block: headline options, a summary, bullets grouped by product impact, engineering quality, and delivery and team, then a skills line. Name, in one sentence each, any gap that remains (a source not connected, numbers only production systems hold, a lens that could not be measured).

Then offer the shipped records to the experience library, one feature bullet per record (`tailor-resume`'s `library.md`, Features). Each one enters through `library_save` as a draft entry under its role, with its message (what the change proves about the user, never a category), tags naming the feature and its technologies, number status and source (the repository or source and dates), and becomes confirmed only after the user approves its wording, as `tailor-resume`'s `library.md` says.

Offer each STAR story from lens 7 the same way, as a draft `story` entry under its role: Situation, Task, Action and Result in its text, the evidence it rests on as its source, and tags for what it proves (ownership, ambiguity, conflict, failure, influence, mentoring). A part the evidence does not show, such as why the user chose what they did, is left as a question for the user instead of filled in.

## Gotchas

- A tracker's search may return only the newest few changelog entries per issue. Read full status history per issue.
- Support-desk links on bugs may be release records, not customer reports. Check before calling a fix customer-reported.
- Connectors can drop mid-session. Say which lens lost its source rather than filling the gap.
