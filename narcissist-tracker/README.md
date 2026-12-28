# Narcissist tracker

A page that reads exported chats and scores, from 0 to 100%, how closely one person's messages match narcissistic patterns. It names the closest type and shows the messages behind each rating.

It runs as a private page on claude.ai, which lets it ask Claude through the viewer's own account. There is no server, database or API key. Opened anywhere else it shows the example but cannot score.

| File | What it does |
| --- | --- |
| `index.html` | Layout and styles |
| `parse.js` | Reads WhatsApp TXT/ZIP, Messenger and Instagram JSON/ZIP, Android SMS Backup & Restore XML, iPhone CSV and pasted text |
| `analyse.js` | The questions put to Claude, and the scoring |
| `share.js` | The anonymous share picture. It only receives the score, type and pattern ratings |
| `app.js` | The buttons, the report and saved scores |
| `example.js` | The invented example report |

## The score

Claude rates 11 patterns from 0 to 10 and cites messages for each. The page then works out the percentage:

- 60% is the average of the strongest three patterns at the heart of narcissism; 40% is the average of the strongest three in how they treat you.
- Citations must be real messages from that person. With none the rating is 0, with one it is at most 3, with two at most 5.
- Below 40% no type is named.

It is a pattern match, not a diagnosis.

Up to about 1.1 MB of chat text is read in full, in up to six parts. Longer histories are sampled in evenly spaced stretches, and the report says how many messages were read.

## Tests

```bash
node --test narcissist-tracker/tests/run.test.js
```
