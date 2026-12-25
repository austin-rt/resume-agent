#!/usr/bin/env python3
"""The user's mail over IMAP, for the tailor-resume skill. Never sends anything.

  mail.py code --from <sender text> --since <ISO time or Unix seconds> [--subject <text>] [--wait <seconds>]
      Prints the subject and the first code in the newest matching inbox message (a sign-in or verification code).
  mail.py draft --to <address or ''> --subject <text> --body-file <path>
      Saves an HTML draft, in the composer's own font, in the Drafts folder. A draft with the same To and Subject is replaced.
  mail.py voice [--count 15] [--match <regex>]
      Prints the user's own words from recent sent mail, quoted replies removed, as a voice sample.

Reads ~/.resume-agent/mail.json, or the file RESUME_AGENT_MAIL names (setup.md, Email over IMAP).
"""
import argparse
import email
import html
import email.policy
import email.utils
import imaplib
import json
import os
import re
import ssl
import sys
import time
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path

CODE = re.compile(r'\b(?=[A-Za-z0-9]*\d)[A-Za-z0-9]{6,8}\b')
QUOTED = re.compile(r'\n\s*On .{5,160}wrote:|\n-{2,} ?Original Message|\n>|\nSent from my')
FOLDERS = {'inbox': 'INBOX', 'drafts': 'Drafts', 'sent': 'Sent'}
DRAFT_FONT = 'font-family: Arial, sans-serif; font-size: 14px;'


def load_config():
    path = Path(os.environ.get('RESUME_AGENT_MAIL', '~/.resume-agent/mail.json')).expanduser()
    if not path.exists():
        sys.exit(f'no mail settings at {path} (setup.md, Email over IMAP)')
    config = json.loads(path.read_text())
    config['folders'] = {**FOLDERS, **config.get('folders', {})}
    return config


def connect(config):
    context = ssl.create_default_context()
    if config.get('verify_tls', True) is False:
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
    host, port = config['host'], int(config.get('port', 993))
    if config.get('security', 'ssl') == 'starttls':
        imap = imaplib.IMAP4(host, port)
        imap.starttls(context)
    else:
        imap = imaplib.IMAP4_SSL(host, port, ssl_context=context)
    imap.login(config['user'], config['password'])
    return imap


def mailbox(name):
    return f'"{name}"' if ' ' in name else name


def find_code(text):
    """The first run of 6 to 8 letters and digits holding at least one digit, outside markup, styles and scripts."""
    text = re.sub(r'<(style|script)\b.*?</\1>', ' ', text, flags=re.S | re.I)
    match = CODE.search(re.sub('<[^>]+>', ' ', text))
    return match.group() if match else None


def to_html(text, font=DRAFT_FONT):
    """Plain text as the HTML a mail app's own composer writes, so the draft opens in rich-text mode."""
    paragraphs = re.split(r'\n\s*\n', text.strip())
    body = '<br><br>'.join('<br>'.join(html.escape(line) for line in p.splitlines()) for p in paragraphs)
    return f'<div style="{font}">{body}</div>'


def own_words(text):
    """The text above the first quoted reply or mobile signature."""
    return QUOTED.split(text)[0].strip()


def parse_since(value):
    if value.replace('.', '').isdigit():
        return datetime.fromtimestamp(float(value), timezone.utc)
    return datetime.fromisoformat(value.replace('Z', '+00:00'))


def read(imap, msg_id):
    _, data = imap.fetch(msg_id, '(BODY.PEEK[])')
    return email.message_from_bytes(data[0][1], policy=email.policy.default)


def body_text(msg, kinds=('plain', 'html')):
    part = msg.get_body(preferencelist=kinds)
    return part.get_content() if part else ''


def code(config, args):
    since = parse_since(args.since)
    deadline = time.time() + args.wait
    while True:
        imap = connect(config)
        imap.select(mailbox(config['folders']['inbox']), readonly=True)
        _, ids = imap.search(None, 'FROM', f'"{args.sender}"', 'SINCE', since.strftime('%d-%b-%Y'))
        for msg_id in reversed(ids[0].split()):
            msg = read(imap, msg_id)
            if email.utils.parsedate_to_datetime(msg['Date']) < since:
                continue
            if args.subject.lower() not in (msg['Subject'] or '').lower():
                continue
            print(msg['Subject'])
            print(find_code(body_text(msg)) or 'no code found')
            imap.logout()
            return 0
        imap.logout()
        if time.time() > deadline:
            print('no matching mail')
            return 1
        time.sleep(15)


def draft(config, args):
    sender = config.get('from', config['user'])
    msg = EmailMessage()
    msg['From'] = sender
    if args.to:
        msg['To'] = args.to
    msg['Subject'] = args.subject
    msg['Date'] = email.utils.formatdate(localtime=True)
    msg['Message-ID'] = email.utils.make_msgid(domain=email.utils.parseaddr(sender)[1].split('@')[-1])
    # A text/plain draft opens in the composer's plain-text mode, in a monospaced font.
    msg.set_content(to_html(Path(args.body_file).read_text(), config.get('font', DRAFT_FONT)), subtype='html')
    folder = config['folders']['drafts']
    imap = connect(config)
    imap.select(mailbox(folder))
    criteria = ['SUBJECT', '"' + args.subject.replace('"', '') + '"']
    if args.to:
        criteria += ['TO', f'"{args.to}"']
    _, ids = imap.search(None, *criteria)
    if ids[0]:
        for msg_id in ids[0].split():
            imap.store(msg_id, '+FLAGS', '\\Deleted')
        imap.expunge()
    status, _ = imap.append(mailbox(folder), '(\\Draft \\Seen)', imaplib.Time2Internaldate(time.time()), msg.as_bytes())
    imap.logout()
    print(f'saved to {folder}: {args.subject}' if status == 'OK' else f'not saved: {status}')
    return 0 if status == 'OK' else 1


def voice(config, args):
    match = re.compile(args.match, re.I) if args.match else None
    imap = connect(config)
    imap.select(mailbox(config['folders']['sent']), readonly=True)
    _, ids = imap.search(None, 'ALL')
    shown = 0
    for msg_id in reversed(ids[0].split()):
        msg = read(imap, msg_id)
        text = own_words(body_text(msg, ('plain',)))
        if len(text) < 60:
            continue
        if match and not match.search(f"{text} {msg['Subject']}"):
            continue
        print(f"--- To: {msg['To']} | Subject: {msg['Subject']} | Date: {msg['Date']}")
        print(text[:1500])
        shown += 1
        if shown >= args.count:
            break
    imap.logout()
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest='command', required=True)
    p = commands.add_parser('code')
    p.add_argument('--from', dest='sender', required=True)
    p.add_argument('--since', required=True)
    p.add_argument('--subject', default='')
    p.add_argument('--wait', type=int, default=180)
    p = commands.add_parser('draft')
    p.add_argument('--to', required=True)
    p.add_argument('--subject', required=True)
    p.add_argument('--body-file', required=True)
    p = commands.add_parser('voice')
    p.add_argument('--count', type=int, default=15)
    p.add_argument('--match')
    args = parser.parse_args()
    return {'code': code, 'draft': draft, 'voice': voice}[args.command](load_config(), args)


if __name__ == '__main__':
    sys.exit(main())
