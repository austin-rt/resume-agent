# Surface experience the library is missing

A conversation, not a questionnaire: each answer picks the next question. Start broad, then narrow. After two or three tries that turn up nothing, move on. Cross-reference earlier answers ("earlier you mentioned X, does it apply here?"). If the user is brief, offer choices ("was it more like X or Y?"). If they are long, ask for the one-line takeaway.

Before asking, run `library_search` for the gap, drafts included. A draft that already covers it only needs confirming.

## A technical skill gap

Open: "The role needs {skill}. Have you worked with {skill} or {related area}?"

- **Yes, directly:** What did you use it for? At what scale? Production or internal? What problem did it solve? Any numbers on speed, reliability, cost or conversion?
- **Next to it:** What was your part in that work? Did you {action 1}, {action 2} or {action 3}? What did you learn about {skill}?
- **Adjacent tool:** Tell me about your {adjacent tool} work. Did you {activity the listing values}?
- **On your own:** Side projects, courses, self-study? What did you build or ship? How recent?
- **No:** Any other {broader category} work?

## A soft skill gap

Open: "The role stresses {skill}. Tell me about a time you {did it}."

- **Strong answer:** Who was involved? What made it hard? How did you move it forward? What came of it, in numbers if any?
- **Vague answer:** Ask it another way ("have you ever had to get two teams to agree on …?"). How many people? What made it difficult?
- **Project-specific:** What was your part against the others'? Who did you coordinate with? How did you keep them aligned?
- **Outside work:** Volunteer, teaching or side work? Scope, timeline, results?

## Recent work

"What have you done in the last six months that isn't on any resume yet?" If nothing: small improvements, process changes, new tools, mentoring or teaching, anything that seems too small.

## An earlier career

Years in another field are evidence too: leading crews or teams, working across departments and outside vendors, fixed deadlines and budgets, mentoring, craft. When a listing values one of these and the user's recent roles do not show it, ask about the earlier work that does, and translate it in their words, never inflating it.

## Capture

Each confirmed experience becomes a draft entry: context, their role, scope, result with only the numbers they gave, the gaps it covers, its message and the bullet wording. Show it with four choices: add to the library and this resume, add to the library only, refine, or discard. Save it with `library_save` as confirmed only on their yes, with the source "interview" and today's date. An answer that tells a story, as a soft skill answer usually does, is also saved as a `story` entry beside the bullet, the same way.

In a batch, say which listings a gap appears in and how many ("this shows up in 3 of your 4 listings"), so the most valuable gaps are covered first.

## Find a story

A hard gap, a risk the hiring manager will probe and a behavioral question each need a story. Mine for one before asking the user to tell it.

1. Run `library_search` with `kinds: ["story"]`, one query per need: the risk, the soft skill or the gap. A confirmed story that fits is used as it is.
2. When none fits, run `evidence_search`, one query per need, for what stories are made of: an outage or incident, a root-cause bug, a migration, a deadline that moved, a decision people argued over, a review thread where people disagreed, praise for work under pressure. Read the hits with `evidence_get`.
3. Draft Situation, Task, Action and Result from what the evidence shows, each part citing its evidence. A part the evidence does not show, such as what the user decided, why, or what came of it, is asked with the evidence in front of them ("the March outage thread shows you rolled the deploy back. Why rollback over a hotfix?"). Never fill it in.
4. Show the draft with its sources and save it with `library_save` as a draft `story` under its role, tagged with what it proves. It is confirmed only once the user approves its wording, and only confirmed stories go into an application's notes.

When the evidence store holds nothing that fits, ask with the soft skill questions above, and suggest `resume-evidence` to fill the store.
