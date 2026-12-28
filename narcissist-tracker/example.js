// An invented chat and the answer for it, shown until the first real score.
globalThis.EXAMPLE = (() => {
  const T = 'THEM', M = 'ME';
  const msgs = [
    ['2024-02-03T20:10', T, 'I have never felt this with anyone. You are my whole world already'],
    ['2024-02-17T09:30', T, 'After everything I do for you, one thank you would be nice'],
    ['2024-03-08T18:02', M, 'I got the promotion!'],
    ['2024-03-08T18:40', T, 'Good for you. Nobody asked how my day was though'],
    ['2024-04-20T22:15', M, 'It hurt when you left me at the party'],
    ['2024-04-20T22:19', T, 'Unbelievable. I am the one who had a horrible night and somehow I am the villain'],
    ['2024-05-11T12:00', T, 'I never said that. You always twist things in your head'],
    ['2024-05-14T08:12', M, 'You have not replied in three days, are you ok?'],
    ['2024-05-15T21:47', T, 'I needed space from your drama. Miss you beautiful x'],
    ['2024-07-02T19:33', T, 'I am sorry you feel that way but you made me do it'],
    ['2024-08-19T10:05', T, 'No one else would put up with you like I do'],
    ['2024-09-06T17:20', T, 'I picked your sister up from the station, so she is all sorted'],
    ['2024-10-12T23:01', T, 'Go out with them then. See who is here when you get back']
  ].map(([d, role, text], id) => ({ id, role, text, t: new Date(d).getTime(), app: 'WhatsApp' }));
  const r = (strength, ids, why) => ({ strength, ids, why });
  return { msgs, raw: {
    traits: {
      superior: r(2, [10], 'They seldom boast, but do hint that you are lucky to have them.'),
      entitled: r(6, [1, 3, 12], 'They expect thanks and attention, and resent it when the focus is on you.'),
      empathy: r(7, [3, 5, 8], 'When you share good news or hurt, the reply turns to their own feelings.'),
      uses: r(6, [1, 10, 12], 'Favours and affection are brought up later as a debt.'),
      admired: r(5, [1, 3], 'They look for credit, and your promotion got little warmth.'),
      fragile: r(8, [5, 9, 12], 'Small complaints are met with outrage or a sulk.'),
      gaslights: r(5, [5, 6], 'They tell you that you twisted what was said.'),
      blames: r(8, [5, 6, 9], 'Apologies turn into your fault.'),
      putdowns: r(3, [10], 'One clear put-down about your worth.'),
      controls: r(4, [10, 12], 'Seeing friends comes with a warning.'),
      hotcold: r(7, [0, 8, 12], 'Big affection, then silence, then affection again.')
    },
    types: { grandiose: 3, covert: 8, malignant: 2, communal: 4, antagonistic: 3 },
    summary: 'They start with intense affection, then your needs slowly drop out of the conversation. When you raise a hurt, they become the injured one. Favours are remembered as debts, and silence is used when they are upset.',
    typeWhy: 'The entitlement here is quiet. It shows as hurt, guilt and sulking, with little open boasting, which fits the covert type best. A communal narcissist would talk far more about how good they are to everyone.',
    moments: [{ id: 0, what: 'Very intense affection early on' }, { id: 3, what: 'Your good news becomes their complaint' }, { id: 7, what: 'Three days of silence' }, { id: 12, what: 'A warning about seeing friends' }],
    against: ['They sometimes help without asking for credit, as with your sister in September.'],
    otherReasons: ['Strong insecurity or fear of being left can look similar.', 'This is one side of a short chat, with no calls or time in person.'],
    safety: { level: 'none', why: '' }
  } };
})();
