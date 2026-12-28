# Score the fit and give a verdict

The fit score measures the user's experience against the decoded listing. It decides whether to apply. The keyword coverage in `write.md` measures the resume's text and is a separate number.

Every listing is scored before anything else is decided about it. That includes one the user means to hold until someone they know at the company can vouch for them: the user learns the fit before asking anyone for a favor. The order is always the listing, its fit, the resume, then the application.

## Score each item

For each must-have and nice-to-have, run `library_search` with one query for that item, filtered to confirmed entries, and read the top hits with `library_get`. Score it:

| Score | When |
|---|---|
| 1.0 | Direct evidence in the library, with a number or a checkable detail, from the last three years |
| 0.5 | Any one of: an adjacent domain, a claim with no detail, three to seven years old, contributed but did not lead |
| 0.0 | Nothing in the library shows it. The user saying they can do it is not evidence until it is in the library |

Hidden-signal fit: score the three to five strongest signals 1 (clear match), 0.5 (neutral) or 0 (works against them), then average.

## Fit score

`Fit = 0.6 × average of must-haves + 0.2 × average of nice-to-haves + 0.2 × hidden-signal fit`

Caps: one must-have at 0 caps the fit at 75%. Two or more cap it at 55%. A gate they cannot pass (a required degree, clearance or license) caps it at 35%.

Report it as one whole-number percentage, never a range, wherever it is saved or shown. 80% and above is already strong. Above 90% is rare.

| Fit | Band | Meaning |
|---|---|---|
| 85% and up | direct fit | apply, light tailoring |
| 70 to 84% | strong | tailor, and a referral helps a lot |
| 55 to 69% | medium | one or two clear gaps to address |
| 40 to 54% | weak | only if the opportunity is worth the stretch |
| under 40% | no match | skip unless there is a strong referral |

## Strengths, gaps, risks

- **Strengths.** Three to five, each quoting the library entry that proves it.
- **Gaps**, three to five, each tagged: **fixable now** (reframing, splitting an existing project into a case study, a short course, with the exact fix), **hard** (years, scale, leadership level: acknowledge it and bridge it with a story found as `interview.md`'s "Find a story" says, or skip), or leave it out if it is boilerplate.
- **Risks** are what the hiring manager will worry about, not what the resume lacks: background span, job stability, level jump, direction, pay expectations, location or time zone. Each gets how they will probe it and how the user answers, tied to a story (`interview.md`, Find a story).

## Verdict

1. **Deal-breakers first.** Any one makes the answer "skip" unless the user overrides it: no sponsorship they need, a location they cannot do with no remote option, a hard gate they fail, pay clearly under their floor, fit under 40%, or a rejection from the same company for the same role within twelve months (check `application_list`).
2. **Three reasons to apply**, specific and checkable.
3. **Three reasons not to apply.** Always three. If there truly are none, say so and list what to check: funding, attrition, team tenure.
4. **One recommendation**: apply now, tailor first, get a referral first, close a gap first, or skip, with the reason. Never neutral. If inputs are missing, name the input that would settle it.

Read the preferences with `profile_get`. When one that matters is unknown (pay floor, remote or location, start window), ask once and save the answer with `profile_update` so it is not asked again.

The user makes the final call. The verdict is a lean, with its reasons.
