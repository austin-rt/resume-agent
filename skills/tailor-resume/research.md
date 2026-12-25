# Research the company

Before anything is written or sent, find out what working at the company would be like for someone in the user's discipline. The findings can close the application, shape the strategy, and give the outreach notes their substance.

## Who does it

Delegate it to a fresh agent where the host can start one, so the research does not crowd the conversation. Give it the company's name, the listing and its link, and the user's discipline, and nothing from the library or the profile beyond that. Tell it to begin its report with "Verify every claim below before acting on it." Where the host cannot start agents, do the research in this conversation.

## What to find

Each finding carries its source's link and date. The company's own pages come first for what it does and says. Independent reporting comes first for how it is doing. Pages that repeat one source count once.

- **The product and who uses it.** What it does, who pays for it, and how a session or workflow runs, from the company's own pages, docs and demos.
- **How it is doing.** Stage, funding rounds and investors, headcount over the last year, and any layoffs, hiring freeze, acquisition, lawsuit, regulatory action or shutdown in the last two years.
- **Who leads it.** The founders and the leaders over the role's part of the company, and what they have built before.
- **How engineering works.** An engineering blog, talks, open source, the stack, how releases ship, and how remote work runs (time zones, meetings, retreats, travel).
- **What developers say.** Review sites, forums and posts by people who worked there. Give each one's date and how many reviews a pattern rests on, and call a pattern from a handful of reviews a small sample.
- **Whether the company stands by what it says.** For each mission or value claim the listing or the company's pages make, look for evidence for or against it in what the company has done: its product, its decisions, its record, and independent reporting about it. A claim with no evidence either way is named as unchecked, never as true.

## What to report

1. **For.** Reasons someone in the user's discipline may want to work there, most important first.
2. **Against.** Reasons they may not, most important first.
3. **Open questions.** What the research could not settle, worded as questions the people at the company could answer. Outreach notes and interview questions are drawn from these.
4. **Changes to the application.** Anything that bears on the verdict (`fit.md`, Verdict) or on what the profile says to avoid or flag.

Every point is one sentence with its source link and date. An inference says it is one. Verify each claim the research agent reports against its source before saving it, and drop what does not check out.

## Save it

Read the application's notes with `application_get`, add the report under "Company deep dive" with the date, and save the full notes with `application_save`, so nothing else in them changes. Show the user the two strongest points for and against, with any change to the application.

When the company has shut down, the posting is gone, or the findings hit a deal-breaker the profile names, close the application with `application_save`, status `closed`, and the reason. Anything else the findings raise is the user's call: flag it and go on.
