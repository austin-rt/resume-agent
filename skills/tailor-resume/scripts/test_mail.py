import unittest

from mail import DRAFT_FONT, find_code, mailbox, own_words, parse_since, to_html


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


class ToHtml(unittest.TestCase):
    def test_paragraphs_and_lines(self):
        self.assertEqual(
            to_html('Hey Dana,\n\nFirst line\nsecond line\n\nSam\n'),
            f'<div style="{DRAFT_FONT}">Hey Dana,<br><br>First line<br>second line<br><br>Sam</div>',
        )

    def test_escapes_markup(self):
        self.assertIn('Q&amp;A &lt;team&gt;', to_html('Q&A <team>'))

    def test_font_from_settings(self):
        self.assertTrue(to_html('Hi', 'font-family: Georgia;').startswith('<div style="font-family: Georgia;">'))


class Helpers(unittest.TestCase):
    def test_mailbox_quotes_names_with_spaces(self):
        self.assertEqual(mailbox('[Gmail]/Sent Mail'), '"[Gmail]/Sent Mail"')
        self.assertEqual(mailbox('Drafts'), 'Drafts')

    def test_parse_since(self):
        self.assertEqual(parse_since('1767225600').isoformat(), '2026-01-01T00:00:00+00:00')
        self.assertEqual(parse_since('2026-01-01T00:00:00Z').isoformat(), '2026-01-01T00:00:00+00:00')


if __name__ == '__main__':
    unittest.main()
