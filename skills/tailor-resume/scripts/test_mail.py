import unittest
from email.message import EmailMessage

from mail import find_code, history_criteria, mailbox, own_words, parse_since, readable_text, sent_at


def message(plain=None, html=None, date=None):
    msg = EmailMessage()
    if date:
        msg['Date'] = date
    if plain is not None:
        msg.set_content(plain)
    if html is not None:
        if plain is None:
            msg.set_content(html, subtype='html')
        else:
            msg.add_alternative(html, subtype='html')
    return msg


class History(unittest.TestCase):
    def test_matches_from_to_and_cc(self):
        self.assertEqual(history_criteria('@fieldline.com'),
                         ['OR', 'OR', 'FROM', '"@fieldline.com"', 'TO', '"@fieldline.com"', 'CC', '"@fieldline.com"'])

    def test_drops_quotes_that_would_break_the_search(self):
        self.assertIn('"dana@x.com"', history_criteria('dana"@x.com'))

    def test_prefers_the_plain_body(self):
        self.assertEqual(readable_text(message(plain='Plain words\n', html='<p>Other words</p>')).strip(), 'Plain words')

    def test_strips_markup_from_an_html_only_body(self):
        text = readable_text(message(html='<style>p{color:red}</style><p>Thanks for <b>writing</b></p>'))
        self.assertEqual(' '.join(text.split()), 'Thanks for writing')

    def test_sorts_a_message_with_no_date_first(self):
        self.assertEqual(sent_at(message(plain='x')), 0)
        self.assertEqual(sent_at(message(plain='x', date='Thu, 01 Jan 2026 00:00:00 +0000')), 1767225600)


class FindCode(unittest.TestCase):
    def test_digits(self):
        self.assertEqual(find_code('Your code is 482913. It expires soon.'), '482913')

    def test_letters_and_digits(self):
        self.assertEqual(find_code('Paste this code: 9a8B7c6D into the form'), '9a8B7c6D')

    def test_skips_words_without_digits(self):
        self.assertEqual(find_code('Welcome Greenhouse applicant, code 1x2y3z'), '1x2y3z')

    def test_skips_styles_and_markup(self):
        html = '<style>.a{color:#1a2b3c}</style><p class="x9y8z7w6">Code: <b>554433</b></p>'
        self.assertEqual(find_code(html), '554433')

    def test_none(self):
        self.assertIsNone(find_code('Thanks for applying to the role.'))


class OwnWords(unittest.TestCase):
    def test_cuts_quoted_reply(self):
        text = 'Sounds good, Tuesday works.\n\nOn Mon, Dec 1, 2026 at 9:00 AM Dana <d@x.com> wrote:\n> old'
        self.assertEqual(own_words(text), 'Sounds good, Tuesday works.')

    def test_cuts_bare_quote(self):
        self.assertEqual(own_words('Sure thing\n> can you share the deck?'), 'Sure thing')

    def test_cuts_forwarded_original(self):
        self.assertEqual(own_words('See below\n-----Original Message-----\nFrom: a'), 'See below')

    def test_cuts_mobile_signature(self):
        self.assertEqual(own_words('Talk soon\nSent from my iPhone'), 'Talk soon')


class Helpers(unittest.TestCase):
    def test_mailbox_quotes_names_with_spaces(self):
        self.assertEqual(mailbox('[Gmail]/Sent Mail'), '"[Gmail]/Sent Mail"')
        self.assertEqual(mailbox('Drafts'), 'Drafts')

    def test_parse_since(self):
        self.assertEqual(parse_since('1767225600').isoformat(), '2026-01-01T00:00:00+00:00')
        self.assertEqual(parse_since('2026-01-01T00:00:00Z').isoformat(), '2026-01-01T00:00:00+00:00')


if __name__ == '__main__':
    unittest.main()
