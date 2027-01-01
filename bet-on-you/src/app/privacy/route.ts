import { page } from "@/lib/server/pages";

export const GET = () => page("Privacy policy", ({ company, email }) => `
<p>Last updated 1 January 2027. This covers the Bet On You iPhone app.</p>
<p><b>In short:</b> what you write stays on your phone. There's no account, no adverts and no tracking. The one thing that can leave your phone is your goal, and only if you say yes.</p>
<h2>Who we are</h2><p>${company}. We're responsible for your data. Email ${email} about anything here.</p>
<h2>What stays on your phone</h2>
<p>Your first name, goals, steps, diary, notes, evidence, rewards and settings. We don't receive any of it, apart from a goal you ask AI to plan, covered next. If you back up your iPhone, Apple's backup may include them.</p>
<h2>What we send if you let AI write your plan</h2>
<p>The app asks first. If you say yes, each time you ask for a plan we send:</p>
<ul><li>your goal, as you wrote it</li><li>the time you can give, and for how long</li><li>how experienced you are, what you've already got and what might get in the way, if you told us</li></ul>
<p>It goes through our server to <a href="https://www.anthropic.com/legal/privacy">Anthropic</a>, which makes the AI, Claude. We don't send your name, and our server doesn't save what you wrote. Anthropic may keep it for up to 30 days, or longer if the law or its safety rules require it. Please don't put names, health details or anything private in your goal.</p>
<p>We rely on your consent for this. Say no and you get our built-in steps instead. Change your mind any time in the app's settings, under Your data.</p>
<h2>Our server</h2>
<p>Like any website, our server sees your internet address when the app contacts it. It's used to stop people overloading the service, which is in our legitimate interests. <a href="https://vercel.com/legal/privacy-policy">Vercel</a> runs the server for us and keeps short-term technical logs.</p>
<h2>Microphone, camera and location</h2>
<p>These are off until you turn them on. The live coach uses them to notice when you've stopped moving or haven't set off. They're read on your phone. They're never recorded, saved or sent.</p>
<h2>Other countries</h2>
<p>Anthropic and Vercel may handle data in the United States, under the legal safeguards in their own data agreements.</p>
<h2>How long we keep things</h2>
<p>We don't keep your goals or plans. What's on your phone stays until you delete it: tap Clear everything in the app's settings, or delete the app. If you email us, we keep it only as long as we need to help you.</p>
<h2>Your rights</h2>
<p>You can ask to see, correct or delete data we hold about you, object to how it's used, or withdraw your consent. Email ${email}. In the UK you can also complain to the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner's Office</a>.</p>
<h2>Age</h2><p>Bet On You is for people aged 18 and over.</p>
<h2>Changes</h2><p>If this changes, we'll update this page and its date, and tell you in the app if it matters.</p>
<p><a href="/support">Help</a></p>`);
