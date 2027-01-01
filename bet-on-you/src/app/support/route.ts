import { page } from "@/lib/server/pages";

export const GET = () => page("Help", ({ company, email }) => `
<p>Stuck, spotted a problem, or got an idea? Email ${email}. A real person reads it.</p>
<h2>My morning alerts aren't coming</h2>
<p>On your iPhone, open Settings, then Notifications, then Bet On You, and check they're allowed. Then check Waking up in the app's own settings.</p>
<h2>The coach isn't speaking</h2>
<p>In the app's settings, switch on "Say it out loud when I go live" and turn your volume up.</p>
<h2>Can I move my goals to a new phone?</h2>
<p>Your goals live on your phone, not with us. Apple's own iPhone backup or transfer should bring them across. We can't get them back if the app is deleted.</p>
<h2>How do I delete my data?</h2>
<p>In the app's settings, tap Clear everything, or delete the app.</p>
<h2>Is this gambling?</h2>
<p>No. You can't bet, pay in or win money. The bet is on yourself, the odds are a game score, and you choose and buy your own rewards.</p>
<h2>Who we are</h2><p>${company}</p>
<p><a href="/privacy">Privacy policy</a></p>`);
