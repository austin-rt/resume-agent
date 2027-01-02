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
| A Chrome-family browser (Chrome, Chromium, Edge or Brave) | Prints the PDF. With a browser tool the agent can drive, it fills application forms in a window the user can see (`apply.md`) | The user prints the HTML from their own browser and fills in forms themselves |
| Email (a mail connector, an MCP server, or IMAP through `scripts/mail.py`) | Saves outreach notes as drafts in the user's mail, reads the user's history with a person or company before a note, and finds recognition and outcomes for the evidence store | Notes are given in chat to paste |
| Documents (Google Docs through a connector, or the Google Drive API) | Writes interview prep as a document the user can open and mark up on any device (`prep.md`) | The prep is a markdown file |
| Code host, issue tracker, docs or chat | Evidence of what the user built (`resume-evidence`) | The user describes their work, or attaches exports |
| A password manager the agent supports | Lets the agent sign in to sites the user chooses, such as a job board or an email lookup service | Sign-ins stay with the user |

## 3. Offer the missing ones

List what is connected and what is not. For each missing connection, say in one line what it would add, and let the user pick. For each one they want, point them to their own agent's settings for connectors or MCP servers, and wait for them to add it. Never ask for a password, token or recovery code in the chat.

## 4. The basics

Ask for the profile fields the resume needs: name, contact line (email, phone, location, links), the roles they are targeting, and where they can work (remote or a place). Ask for a few messages they have written and sent, so outreach notes can match their voice. With mail set up, read them from their sent mail instead (`mail.py voice`). Save each with `profile_update`.

## 5. Save it

Save `setup` to the profile with `profile_update`: the date, each connection with `connected`, `declined` or `later`, and anything the user said about how to use it (which mail account, which organizations are theirs). Later steps read it before using a connection, and never ask about one the user declined.

Then go on to what the user came for. With an empty library, that is building it (`library.md`).

## Email over IMAP

Any mailbox that takes IMAP works with `scripts/mail.py`, beside `SKILL.md`, with Python 3 and nothing to install: Gmail or Fastmail with an app password, or Proton Mail through Proton Mail Bridge. The user writes the settings themselves to `~/.resume-agent/mail.json`, readable only by them (`chmod 600`), and never pastes the password into the chat. `RESUME_AGENT_MAIL` names another file.

```json
{
  "host": "imap.gmail.com",
  "port": 993,
  "security": "ssl",
  "user": "sam@example.com",
  "password": "<app password>",
  "from": "Sam Lee <sam@example.com>",
  "folders": { "inbox": "INBOX", "drafts": "[Gmail]/Drafts", "sent": "[Gmail]/Sent Mail" }
}
```

`security` is `ssl` or `starttls`. Proton Mail Bridge listens on `127.0.0.1` port 1143 with `starttls` and a certificate of its own, so its settings add `"verify_tls": false`. `folders` may be left out where the mailbox uses `INBOX`, `Drafts` and `Sent`.

| Command | What it does |
|---|---|
| `mail.py code --from <sender> --since <time> [--subject <text>] [--wait <seconds>]` | Prints the code in the newest matching inbox message, such as a code a job site emails during an application |
| `mail.py draft --to <address> --subject <text> --body-file <file>` | Saves a draft. Never sends |
| `mail.py voice [--count 15] [--match <regex>]` | Prints the user's own words from recent sent mail, quoted replies removed |
| `mail.py history --with <address or @domain> [--count 20]` | Prints the mail with that person or company in the inbox, sent mail and drafts, oldest first |
