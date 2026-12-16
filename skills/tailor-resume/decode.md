# Decode a listing

Decode before scoring or writing. Matching the recruiter's wording without decoding it aligns the resume to the wrong thing.

## Output, in this order

1. **What the hiring manager needs.** Three to five lines in the form: the listing says "…", the manager needs …, not … .
2. **Must-haves.** Three to five, each checkable on a resume or in an interview, with a one-line reason.
3. **Nice-to-haves.** Three to five.
4. **Hidden signals.** Three to five, in the form: repeated "ownership" and "ambiguity" → wants someone who defines the problem, not someone who waits for a spec.
5. **Level, team and stage.** Title against implied level, team size, stage (0 to 1, 1 to N, mature, rebuild), and why they are hiring now. Each with its basis, or "the listing doesn't say".
6. **Red flags**, if any.
7. **Keywords.** Hard skills, soft skills and domain terms, each with how many times the listing uses it, verbatim as written.
8. **Ranked needs.** Every need from items 1 to 4 in one list, weighted by how much the listing leans on it, heaviest first. Three things add weight: where it sits (why the role exists, usually the opening paragraph, outweighs the responsibilities, which outweigh the required skills, then the preferred skills, then the nice-to-haves), how early it comes within its section, and how often the listing returns to it. A requirement always outweighs a nice-to-have. This weighting decides what the summary says and how many of the page's main points each need gets (`write.md`, Plan the page).

A thin or buzzword-only listing gets a note that the decode is limited, and a list of what would sharpen it: the company's recent product news, the hiring manager's public profile, the team's backgrounds.

## Must-have or nice-to-have

Must-have: "must", "required", "X+ years", listed under Requirements, or named 3 or more times in the listing. Nice-to-have: "nice to have", "bonus", "a plus", "preferred", or named once or twice.

## Phrase translations

| The listing says | It usually means |
|---|---|
| strong experience with X | has done X more than once and can explain the tradeoffs |
| deep expertise in X | years of X, checkable through references |
| working knowledge of X / exposure to X | optional |
| passion for X | no hard bar, but show real interest |
| you've shipped … | bring examples or a portfolio |
| comfortable with ambiguity | no spec, you define the problem |
| wear many hats | understaffed, blurry boundaries, early stage |
| collaborate cross-functionally | coordination cost is high |
| high bar, craft, pixel-perfect | strict review, several rounds |
| 0 to 1 | no existing framework |
| 1 to N, scaling | product-market fit exists, growth work |
| player-coach | individual work plus managing people |
| first X hire, founding | reads as individual contributor, works as a lead |
| set vision or strategy | principal or director level |
| execute against roadmap | mid to senior individual contributor |

## Hidden signals

- **Self-driven or executor.** ambiguity, no playbook, ownership, end-to-end → self-driven. structured, process, established → executor.
- **Collaboration.** influence, align, persuade → heavy politics. autonomous → mostly solo work. highly collaborative → many meetings.
- **Pace.** fast-paced, scrappy → fast and early, possibly long hours. thoughtful, deliberate → slower.
- **Culture.** mission-driven → possibly lower pay, culture-fit questions. humble, ego-less → past collaboration trouble. opinionated → people without a view get filtered. metrics-driven → "I felt" is not enough.
- **Stage.** first hire, founding → 0 to 1. scale, grow → 1 to N. optimize → maintenance. rebuild, modernize → legacy work.

## Red flags

| The listing shows | Watch for |
|---|---|
| wear many hats plus five unrelated duties | one person doing three jobs |
| fast-paced with no mention of balance | long hours |
| we're like a family | blurred boundaries |
| rockstar, ninja, 10x | an unserious hiring process |
| a pay range spanning more than double | unclear level or a lowball |
| ten or more must-haves | the manager doesn't know what they want |
| posted six months or more | internal disagreement on the role, level or pay |
| "competitive salary" with no range | pay is likely below market |
