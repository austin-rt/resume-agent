# Reach out after applying

Submitting the application is not the last step. Once the user has applied, they write to three people at the company, each with a question only that person can answer well. A note that asks something real gets read where a resume in a queue does not.

## Who

Three people per company, not per listing. A second listing at a company already written to is covered by the notes that went out for the first, and gets no new ones.

Before drafting, find what already exists for the company: the notes of every application there (`application_list`, then `application_get`), and the user's drafts and sent mail to its domain (`scripts/mail.py history --with @<domain>` where mail is set up). Draft only enough to bring the company to three, one for each of these:

1. **The highest-level person the user can reach.** At a startup, the founder or CEO. At a larger company, the most senior leader over the role's part of the business: a CTO, a VP, the head of a product line.
2. **The person who would manage the role.** The hiring manager, team lead, engineering manager, head of the discipline, or the product lead the role works for.
3. **The closest peer.** Someone who would do the work beside the user, in the same discipline first. When the role is the first of its kind on the team, the person whose work it builds against most, such as the backend lead for a first frontend hire.

Find them on the company's people page on a professional network, its team page, engineering blog, talks, code host, press and podcasts. Name the source for each person and their role. Where two sources give different titles, show both, and word the note so it stays true either way ("the software team" instead of a title).

## Find the address

Email is the default. A professional network's message is for when no address can be found or the user prefers it. Use only the connections the profile's `setup` lists (`setup.md`).

- **The pattern.** Look for any published address at the company's domain (press releases, show notes, PDFs, public commits). An email lookup service helps when the user has one connected. Small companies usually use first@. Larger ones move to first.last@ or flast@ once names collide.
- **The check.** Some mail apps show a name or photo when a known address is typed into an unsent draft. Where the user's mail does, that confirms a real account, and a blank proves nothing either way. Discard the draft afterwards. Never add anyone as a calendar guest, since that sends an invite.
- **Accept-all domains.** Some domains accept mail for every address, so verifier services report any guess as valid and a wrong guess never bounces. Tell the user when a domain is one.
- An address no source or check confirms is labeled a guess, and the user decides whether to use it.

## Check the history with each person

Before writing to anyone, read what the user and that person have already said to each other: `scripts/mail.py history --with <address>`, the notes of earlier applications, and any other channel the user has connected. Someone the user asked before is still written to. The note opens by acknowledging the earlier exchange and asks something new, never a question already asked.

## Research before writing

An informed question needs the user to know what the product is and how people use it. Start from the application's "Company deep dive" (`research.md`): its findings are what a note's point is drawn from, and its open questions are where a note's questions start. Then fill in what it leaves out:

- **The product as people use it.** What it looks like, who uses it and how a session or workflow runs, from the company's own pages, photos, videos and reviews. Say which photos are real and which are renders.
- **The top person in their own words.** Interviews, podcasts and press about how they build and lead.
- **Figures from the company's own pages.** A price or number from the company's own page shows the user checked the source, where the figure press articles repeat shows they skimmed. Round the way people speak (a 4,950 price becomes "5,000").
- **Show the research first,** with links, so the user can read it. Then ask which point stuck with them. The note is built on the point the user names, never one the agent picked.

## How each note gets written

The user's time goes on what a note says and the spirit of it, never on its phrasing. A note built from the agent's research takes round after round of rewording. One built from what the user means, and written well, does not.

1. **Get the user's rough take first.** For each person, ask for a line or two, as rough as they like, spoken or typed: why they applied, in one honest sentence, what they want to learn from this person, and anything they want this person to know about them. Where they already said it in the conversation, use that and ask nothing.
2. **Write what they mean, not what they said.** A rough take is spoken off the cuff: it rambles, repeats and starts over. Take its substance and its spirit, what the user wants to know and why it matters to them, and write it direct, succinct and sincere. Their phrasing is raw material, never the wording to keep. Add only what the research supplies, such as a name or a figure.
3. **Run the `humanizer` skill on the draft,** with the user's own sent messages as its voice sample (`setup.md`, The basics), read from their sent mail with `scripts/mail.py voice` where it is set up. It returns only the finished note.
4. **Have it scored before showing it.** Delegate a fresh agent that gets only the note and the user's voice sample, never how the note was written, since a writer grades its own draft generously. Where the host cannot start agents, score it in a separate pass that reads only the note. The scorer rates the note 1 to 10 on each of: directness (statements, not announcements), rhythm (varied, not metronomic), trust (respects the reader), authenticity (sounds like this person) and density (nothing cuttable). The note passes at 45 of 50 or more with no dimension below 8. Below that, revise against what the scorer named and score it again, at most three rounds. A note still short after three rounds is saved as a draft like any other, with its weakest dimension named to the user. The cap is only on the agent's own rounds. The user revises as often as they like. The scale is adapted from [stop-slop](https://github.com/hardikpandya/stop-slop).
5. **Check it against the rules below,** then show it.
6. **Keep what the user teaches.** When the user corrects how a note sounds, save the correction to the profile's `rules` with `profile_update`, so the next note starts from it.

## What every note does

- **Genuine curiosity.** Every question is one the user wants answered for its own sake. Test: would they still want the answer if the role were filled tomorrow? A question asked to flatter, to look smart or to show off what the user knows fails. Questions start from what the user has said they care about in this kind of work: in the conversation, the profile, or the stories in their library. Where they have not said, ask them what they want to learn from each person before drafting. A question the research makes possible but the user never raised is not theirs.
- **A plain opening that carries on.** The honest reason for writing comes first, in one sentence that runs into the next thought: "I recently applied for the <role> at <company> because <a short, honest reason about the product>, and ..." or "I recently came across the <role> at <company>, and as I read more about ...". No hook and no clever line. A short sentence standing alone reads choppy. When no good opening comes, the plain one is right.
- **The product and the people, never the resume.** No achievements, no qualifications, no "for context, I've spent ...". The note is about what interests the user in the product and how the team builds it. The resume is not attached. The one exception is the peer note's line on the user's range (The closest peer, below).
- **One point, in the user's own words.** Take the one thing that stuck with the user and say it fresh, the way they would tell a friend. Never a direct quote, and never a quote with its quotation marks removed or its wording lightly changed. Never a summary of an article or a list of what was read.
- **Expound once, without flattery.** A point the note raises gets one sentence on why it stood out, such as how it differs from the usual way of doing things. That sentence stays factual and says what is interesting, never whether it is right. Praise reads as sucking up to someone with an open role. It expounds the user's point itself and brings in no other fact from the source, such as a figure or story printed next to the point in the same article. A neighboring fact pulls the note off the point the user chose.
- **One level below the surface.** A question the listing or the homepage already answers is out. Each question comes from something the research found, so only someone who looked could ask it.
- **Ask what the research cannot confirm.** The user's read of where the company is heading is a question, never a claim, unless a source states it.
- **A specific ask.** "If you have 15 minutes in the next few weeks, I'd love to hear <a specific thing>." Never "how you think about it" or "your thoughts", and never a vague time such as "sometime soon". The note asks only to meet. It never offers a reply instead ("or a quick reply if that's easier"). If the person answers by email, that is fine, but no note invites it.
- **Framed truthfully.** Each sentence says what the user is actually doing. Writing to several people is plural. Asking questions is asking questions, so never "I'm reaching out" after a sentence that already says why they are writing, and never "a couple of questions". No "it's not X, it's Y".
- **Its own words.** The three notes share no sentence, since the three people may compare them.
- **Short.** About 100 words, never more than 150. A connection note on a professional network fits that network's limit, often 300 characters.
- **Read aloud.** Each sentence reads aloud in one breath. A clunky phrase becomes the phrase people actually say.
- **The user's voice.** "Hey <first name>," and the user's first name, matched to how they write in their own sent mail or a profile rule on it. The subject names the question, not the job. Everything in `write.md`'s "Wording that reads as machine-written" applies, and every claim follows the truth rules in `SKILL.md`.

## What each person is asked

No question repeats across the three notes. The examples below are shapes, for an invented company. Never copy their wording.

### The highest-level person: vision and leadership

No technical questions. The point of the note is for the user to get a feel for how this person leads, and to show ambition and curiosity, more than any one answer.

1. The role, then the one thing the user noticed about how this person builds or leads, in one sentence that runs on.
2. One factual sentence on why it stood out.
3. The question only they can answer, about judgment or leadership.
4. That the user applied, and is writing to the manager and the peer about the role itself, named in order of seniority. Then the 15-minute ask, about how they lead.

> Hey Dana,
>
> I recently came across the Senior Mobile Engineer role at Fieldline, and as I read more about the company and a few of your interviews, I was struck by how long you kept the first trailers on test farms before selling one. Most teams I've seen ship first and fix in the field, which usually makes sense, so waiting that long is unusual. It made me curious how you knew it was finally ready.
>
> I ended up applying, and I'm planning to write to Priya and Marcus about the role itself. But if you have 15 minutes in the next few weeks, I'd love to hear how you lead a team through a wait like that.
>
> Sam

### The manager: the team and how it runs

The main question is how they set the team up for success under a real constraint the research found, such as a remote team building a physical product it rarely gets its hands on. It is a question about leading people. How a process runs (how releases ship, how work is planned) is too narrow, and no note asks how the technology works. Lead with it right after the opening, and close on how the team works and where the role would fit.

> Hey Priya,
>
> I recently applied for the Senior Mobile Engineer role at Fieldline because a trailer that plants a field on its own is an unusual product to work on, and I'd love to hear from the team about building it. With most of your growers out of reach from planting to harvest, I'm curious how you set a team up for success when they rarely see the product in use.
>
> If you have 15 minutes in the next few weeks, I'd love to hear how the team works and where this role would fit into it.
>
> Sam

### The closest peer: the air around the role

The peer owes the user nothing and decides nothing. What they know that no one else will say is how the role's work is handled today and how the team feels about it, which shapes how they will see the person hired.

- **Why the user is asking,** tied to the role: they want to understand what working alongside this person would be like and where the role's work stands today.
- **The assumption, said plainly, then the questions.** Say straight out what the research suggests and that it is a guess ("it looks like you do a bit of everything, so I'm guessing a lot of the mobile work lands on you today"). Then ask from it: whether that work is a group effort or falls mostly on one person, and whether it is something someone enjoys, a chore, or work they would be glad to hand off. Never dress the observation up ("I noticed X in your headline"), which reads as calculated.
- **One line on the user's range,** when it answers a concern the team may have: what the user prefers, and the wider work they can pitch in on. This is the only line in any note about the user's own work, and it states range, never achievements.
- **Never assume the relationship.** The user may not be their peer. Word the note so it stays true whatever the team's structure turns out to be.
- **No technical edge-case question** about how the product works, which reads as showing what the user read. No questions about vision or hiring decisions, and no ask to refer or vouch for the user.
> Hey Marcus,
>
> I recently applied for the Senior Mobile Engineer role at Fieldline, and before going further I wanted to get a sense of what working alongside the team would be like. From your profile it looks like you cover a bit of everything, from the trailer firmware to the app, so I'm guessing a lot of the mobile work lands on you today. Is it mostly yours, or more of a group effort? And is it work you enjoy, or something you'd be glad to hand off? Mobile is where I'm happiest, but I've done a fair amount of backend work and am glad to help wherever it's needed.
>
> If you have 15 minutes in the next few weeks, I'd love to hear what that work looks like today and what the team is like to work with.
>
> Sam

## Someone the user knows

A friend or connection at the company can be written to once the listing's fit is scored (`fit.md`), before or after applying. The first message to them:

- Asks how they like working there and what the team is like.
- Says up front that the user is asking a few people at the company.
- Asks for no referral or introduction yet.
- Names at most two roles, the top two by fit, when several are open there. Each person gets one message, however many roles are open.

Several people the user knows at one company each get their own wording.

## Sending

Every note is a draft until the user says to send that note. With a mail connection, save it as a draft in the user's mail: over IMAP, `scripts/mail.py draft --to <address> --subject <subject> --body-file <file>`, which replaces an earlier draft with the same address and subject. Without one, give it in the chat to paste. Nothing is sent, posted or requested on their behalf without that go, since a message to a person cannot be taken back. Work on one note at a time with the user. The top person's note names the other two, so theirs go out within a few days of it.

## Follow up

When a week passes with no reply, one short follow-up adds something new: another question, or a piece of work that bears on what they build. Then stop.

## Log it

Save each note to the application's notes with the person, their role and its source, the channel, the date sent, any reply, and the follow-up date. A note that covers several listings at the company is logged on each of their applications.
