# First-run setup

Nothing comes connected. The user decides what the agent may reach, and connects it in their own agent. This setup finds out what is already there, explains what each connection adds, and records the answers so no later step asks again.

Run it when `profile_get` has no `setup` field, and again whenever the user asks to change their setup.

## An established profile

When the profile already holds a name and target roles and the library has entries, the user was here before setup existed. Ask nothing. Check what is connected (step 2), save `setup` with `profile_update` (the date, `connected` for what is there, `later` for what is not), say in one line what was found and that "change my resume agent setup" changes it, and go straight on to what they came for. The steps below are for a new user.

## 1. Say what the agent does

In a few lines: it builds a library of the user's confirmed experience, tailors a resume to each listing, checks every line against that library, and helps them follow up after applying. Every connection below is optional. Without one, the step that would use it asks the user instead, or is skipped.

## 2. Check what is connected

Look at the tools this agent has right now. Never install, sign in or connect anything on the user's behalf.

| Connection | What it adds | Without it |
|---|---|---|
| Web search and page fetch | Finds open listings from the user's target roles and location, reads listing links, researches the company and the people to write to | The user pastes the listing and any research |
| A Chrome-family browser (Chrome, Chromium, Edge or Brave) | Prints the PDF | The user prints the HTML from their own browser |
| Email (a mail connector or MCP server) | Saves outreach notes as drafts in the user's mail, and finds recognition and outcomes for the evidence store | Notes are given in chat to paste |
| Code host, issue tracker, docs or chat | Evidence of what the user built (`resume-evidence`) | The user describes their work, or attaches exports |
| A password manager the agent supports | Lets the agent sign in to sites the user chooses, such as a job board or an email lookup service | Sign-ins stay with the user |

## 3. Offer the missing ones

List what is connected and what is not. For each missing connection, say in one line what it would add, and let the user pick. For each one they want, point them to their own agent's settings for connectors or MCP servers, and wait for them to add it. Never ask for a password, token or recovery code in the chat.

## 4. The basics

Ask for the profile fields the resume needs: name, contact line (email, phone, location, links), the roles they are targeting, and where they can work (remote or a place). Ask for a few messages they have written and sent, so outreach notes can match their voice. Save each with `profile_update`.

## 5. Save it

Save `setup` to the profile with `profile_update`: the date, each connection with `connected`, `declined` or `later`, and anything the user said about how to use it (which mail account, which organizations are theirs). Later steps read it before using a connection, and never ask about one the user declined.

Then go on to what the user came for. With an empty library, that is building it (`library.md`).
