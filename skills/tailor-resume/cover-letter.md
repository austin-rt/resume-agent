# Cover letter

Write one only when asked or when the application requires one. It uses the same decode and library facts as the resume, fetched with `library_get`, and the same truth rules.

## Shape

250 to 400 words, four short paragraphs, addressed to a named person when one can be found ("Dear Hiring Manager" otherwise).

1. **Opening, two or three sentences.** One hook, then a bridge to why this candidate. Hooks: something specific about their product or recent work (with the source), a mutual connection, the problem the role exists to solve, or the user's single most relevant result.
2. **Strongest match.** Their top need, the user's matching experience, the result: [their need] + [exact experience] + [the result].
3. **Second value, and the gap if there is one.** Name the gap plainly, give the strength that offsets it and the proof the user ramps up fast. No apology.
4. **Close.** One line on what they would do first or why this team, then a direct ask for a conversation.

## Never

- Opening with "I am writing to apply", "I am the perfect candidate", or with "I" as the first word.
- "To Whom It May Concern", "please find my resume attached", "at your earliest convenience".
- Repeating the resume line by line.
- Claims about the company the user cannot source.
- Anything from "Wording that reads as machine-written" in `write.md`.

## Career change

When the listing values something the user's earlier career proves (leading crews, deadlines, many departments, craft), one sentence can connect it to the role: what drew them to this field, how the earlier work shows up in this one, and where they are headed. Never framed as escaping the old career.

## Before showing it

Ask the user first, in a line or two, why they want this job, and build the opening and close from what they mean, written direct, succinct and sincere rather than in their off-the-cuff wording. Run the `humanizer` skill on the letter, with the user's own sent messages as its voice sample, then score it as `outreach.md` says (How each note gets written, step 4).

## Output

Save the letter as the application's `cover_letter`, render it with `pdf_render` when a file is needed, and add two alternative openings and three interview talking points to the application's notes.
