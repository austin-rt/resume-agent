# The experience library

The library is the only source a resume is built from. It lives in the `resume-agent` store as roles and entries. A generated resume never writes back into it: a tailored line goes back in only as a new confirmed entry with its source, so rewording never compounds.

## Build it the first time

1. **Collect what exists.** Ask for the user's resumes (files, pasted text or a LinkedIn export), and any evidence they want gathered from their work (`resume-evidence`). Read every resume.
2. **Save the roles** with `role_save`: organization, the exact title held first, start and end month, location, employment type, one line of context. A date no source gives stays empty and goes on the list of questions in step 4. Never estimate one. One role per job, contract, client engagement, founder role and education entry.
3. **Save the entries** with `library_save` as drafts: each distinct bullet once, with the files it came from as its source. Merge near-duplicates across resume versions. Where two versions disagree on a number, keep both as drafts and ask which is right.
4. **Ask what is missing**, in one message: end dates, roles newer than the newest resume, anything listed as current that has ended, and the two or three things they are proudest of in each role (`interview.md`).
5. **Ask for preferences once** and save them with `profile_update`: target roles, pay floor, remote or location, start window, roles to avoid. Also name, contact details and the education line for the resume header.
6. **Confirm each entry.** Show the drafts per role, worded as below, and save each as confirmed only after the user approves its wording.

## Review an existing library

When the user asks for a review, or the entries predate this method, take each role in turn: rewrite a message that names a category as what the entry proves, rewrite a bullet that only lists features around its decision or outcome, and draft a feature entry for each feature a scope line names (Features, below). Each rewrite is shown against the confirmed wording and stays a draft until the user approves it.

## An entry

| Field | Holds |
|---|---|
| `kind` | bullet, story, project, summary, skill or education |
| `text` | The confirmed wording |
| `message` | What this entry proves about the user, written before the wording (`write.md`, Write the bullets): a trait the entry shows, such as owning a problem past the ticket, never a category such as "Scope". No two entries in a role share one |
| `tags` | Short and reused across entries: react, typescript, performance, a11y, design-system, testing, mentoring, leadership, cross-functional |
| `numbers` | none when the text has no number. A number from a resume or from evidence is estimate until the user confirms it, then confirmed |
| `source` | Where the fact came from: a resume file, a repository and dates, an interview and its date |
| `status` | draft until the user approves the wording, then confirmed |

A **summary** entry holds a title and summary variant for one focus, such as frontend or full stack. A **story** holds Situation, Task, Action and Result, tagged with what it proves (ownership, ambiguity, conflict). A **skill** entry names one skill with the roles that prove it.

## Features

A scope line often names several features in one sentence ("a builder with branching logic, multi-page flows and PDF reports"). Each of those features also gets its own bullet entry under the role: what it did for users and what the user decided or owned in building it, tagged with the feature's name and its technologies, so a listing that names the feature finds it. Draft them from the evidence store's records where they exist (`resume-evidence`, Build the records), and otherwise from the scope line plus one question to the user about it. The scope line stays as the high-level entry. A resume shows a feature either in its own bullet or inside the scope line, never both (`write.md`, Bullets).

Role titles: `titles[0]` is the exact title held. Later items are variants the user approved for that role, such as a plainer name for an unusual internal title.

## Applications

- One application record per listing. Records are never deleted.
- Statuses: decoded, applied, interviewing, offer, closed.
- When an application closes, add a line to its notes: did it get an interview, which questions came up, what the decode got wrong. Those lines improve the next decode.
