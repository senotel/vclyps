/* ═══════════════════════════════════════════════════════════════════════════
   Ethlenos — version
   The editing app by Senotel.

   THE SINGLE SOURCE OF TRUTH. Nothing anywhere else in the app may hardcode a
   version; everything reads it from here. Diagnostics, the
   training dataset, saved sessions and the Settings → About panel all pull
   from this file, so one edit updates every one of them.

   ── FORMAT: Ethlenos X.Y.Z ───────────────────────────────────────────────────

   X · MAJOR — a new GENERATION of Ethlenos.
       Raise only when the product fundamentally changes: a complete UI/UX
       redesign, an editor architecture rewrite, a fundamental AI overhaul, a
       major change to how people create or edit videos, or a business/pricing
       model change.
       Test: would a user reasonably call this a different generation?

   Y · MINOR — a meaningful new CAPABILITY within this generation.
       New editing modes, new AI abilities, new video categories, new
       workflows, major settings, significant export functionality, new
       integrations, significant user-facing improvements.
       Test: do users gain something they could not do before?

   Z · PATCH — FIX or POLISH of something that already exists.
       Bug and crash fixes, performance, security, small UI adjustments, minor
       AI prompt or model tuning, caption corrections, export fixes,
       accessibility, backend optimisation.
       Test: does this mainly improve or repair existing behaviour?

   ── AI MODEL CHANGES ───────────────────────────────────────────────────────
   Never bump automatically just because the underlying model changed. Classify
   by the effect on the PRODUCT, not the technology:
       small model improvement          → PATCH   (e.g. 1.4.1)
       significant new AI capability    → MINOR   (e.g. 1.5.0)
       AI architecture rebuilt          → MAJOR   (e.g. 2.0.0)
   The number tells the user how significant the change is to them. It is not a
   changelog of which vendor model is wired up this week.

   ── PRE-RELEASE ────────────────────────────────────────────────────────────
   0.x.x means Ethlenos has not had its first official production release yet.
   1.0.0 is that release. Entertainment mode (Short videos) is close to
   complete; Business mode has its first version (0.34.0); Long videos does
   not exist yet. (The current
   number is VERSION below and nowhere else, this comment included.)

   ── NO BUILD NUMBER ────────────────────────────────────────────────────────
   Deliberate, at the owner's instruction: the version alone identifies a
   release. That means the PATCH must be bumped on every change put in front of
   anyone — it is the only way to tell "the fix didn't work" from "the fix isn't
   running yet". Do not reintroduce a build number.

   ── HOW TO RELEASE ─────────────────────────────────────────────────────────
   1. decide X / Y / Z using the tests above
   2. edit VERSION and RELEASED below
   3. note it in NOTES so About and the changelog agree
   That is the whole process — no build step, nothing generated.
   ═══════════════════════════════════════════════════════════════════════════ */

(function (global) {
  "use strict";

  var VERSION = "0.130.0";
  var RELEASED = "2026-12-12";
  var NOTES = "0.130.0: Behind the scenes, for the progress templates coming next: a template can now see when each of your clips was recorded, and hear a clap or a snap in a clip so it can cut on it. Nothing changes on screen yet. 0.129.0: New on the Work page: Results. Connect YouTube, Instagram or TikTok and see how your posted videos did: the most-viewed one on top, then a short list, and one video\u2019s numbers on a tap. One Connect all button goes through the platforms one after another. Ethlenos only reads your stats; it cannot post or change anything. For now this is a preview with pretend numbers: the real connections are not switched on yet. 0.128.4: Groundwork for the next templates: a template can now be made from photos and several clips (not only one video), can work without anyone talking, and can run without the AI at all, in which case it is free. Sign-in: Continue with Google is full size again and the one thing that stands out; Google's own account chooser opens when you tap it, instead of a cramped account suggestion squeezed into the button. 0.128.0: Every template now comes in 10 to 12 looks, each copied from a real popular video of its kind (a few plain ones made where too few fit), so two videos made with the same template no longer look the same. A new edit gets a look you haven't had lately; choose one yourself under Look on the template page, and asking for a change keeps the look you have. Template captions no longer add emojis (the emoji switch in Captions turns them back on). Each person can get one free Auto template: sign in with Google, and the Auto template page says when yours is there. It is a single run, never Tokens, and there is a daily limit for everyone together. Auto clip needs Tokens. Tokens for an edit are now taken by our server when the edit starts, not by the app afterwards; New accounts need a permanent email address. The admin page shows free templates used against the daily limit. 0.126.0: Six more templates for business owners: Myth or fact (each claim gets a MYTH or FACT stamp when you say it), Did you know? (a fact series with a Part tag), How-to steps (each step shows as you do it; you can type the steps instead), Job walk-through (your job from start to the reveal), Customer fix story (their problem, your fix, the result) and Price breakdown (each cost as you say it, never a total you didn't say). Auto template can pick all ten. Fixed: words with an apostrophe, like that's, are now matched, so a moment said that way is no longer missed. 0.125.1: Template previews now show what each template makes today (calmer, fewer captions), and the Ranking board uses made-up names, with no real brands. Templates has two new tabs: Show the work and Replies. 0.125.0: Four new templates for business owners: Mistakes countdown (say how many mistakes you see in your work; each one shows in a small box as you say its number, with the fix), Chair chat reveal (a client makeover: what they asked for stays up in quotes, then the reveal), Pack an order with me (each thing you name gets a small tag and a count) and Reply to a comment (the comment you read out shows as a small reply card). Pack an order and Reply to a comment let you type the items or the comment instead of saying them. Auto template can pick all four. 0.124.0: Your account is yours alone: projects, chats and videos made while signed in belong to that account, so another account on the same phone or computer no longer sees them (work done before signing in moves into the account you sign in to). New accounts choose their own username, with suggestions and a live check that it is free, and the first-run welcome now opens once per account, after any sign-up, Google included. Deleting your account also clears its projects from this device. Sign-in: Continue turns black once your email is complete, and the password bar fills all the way when the password meets every rule. 0.123.0: Auto template and Templates are now two different things. Auto template: add your video, and Ethlenos listens, picks the template that fits and makes the edit (its other picks stay listed, to try one instead); there is no model to choose. Templates: choose a template yourself, then add your footage. Both are in New project. 0.122.2: A new first-run welcome for every new person: a few one-tap questions, a hands-on Auto template demo (rank four cereals and watch the Ranking board build itself over a real clip), a posting goal, one optional question for us (Where did you find us?: Instagram, TikTok, YouTube, AI or Other), then straight into Auto templates or Auto clip. It opens the first time someone starts a project and after a new sign-up; the old four questions after sign-up are gone. The admin page shows where people found us. 0.121.0: All 21 ranking Auto templates checked against popular videos of their kind: calmer screens (fewer repeated captions and sounds), and fixes for misheard words, missing scores, short footage and numbers that slipped. 0.120.0: Studio is now a team plan: 4 people share one Token balance, each keeps their own projects and chooses what to share, and more people can be added. Let Ethlenos pick: drop in a video and it suggests the template that fits what you said. Sign in with Google first, email below. Khlon is for Pro and up. 0.119.0: The last five ranking Auto templates: This or that (pick one of each pair), Save one (keep one, cross out the rest), Local tour (rank the places you visit), Price ladder (cheap to pricey, which is worth it) and Build your perfect (pick one of each to build your favourite). 0.118.0: Five more ranking Auto templates: Auction draft (bid on picks with a set budget), Taste and rank (score each one as you taste it), Verdict stamps (a label on each pick as you say it), Cheap vs expensive (guess which is which) and Until it's a 10 (a daily score until it hits 10). 0.117.0: Five more ranking Auto templates: Rate it out of 10 (one big score as you say it), Ranked by numbers (a stat counts up for each pick, biggest last), Guess the order (viewers guess cheapest to priciest, then the reveal), Street ranking (strangers' picks add up to one list) and Fixing their ranking (their list on screen, each row slides to where you put it). 0.116.0: Five new ranking Auto templates, each with a short preview: Moments countdown (a top 5 list that fills in as you name each moment), Two-person draft (two lists, picks fly into each side), Start, bench, cut, Blind ranking (each pick locks into a numbered spot before you see the next) and Bracket (one-on-one matchups to a winner). 0.115.3: Flicks: a + under the creator's face follows them in one tap, Following sits on the left and For You on the right, and the search tabs (Top, Flicks, Templates, Users) are spread evenly across the page. 0.115.2: New in Adjust: Sharpen. 0.115.1: New in the editor: Chroma key on any clip, not only on overlays: open a clip, Chroma key, tap the colour in the picture to remove it. 0.115.0: Back now goes to the page you were on before, everywhere: the phone's back gesture no longer leaves the app, and a template opened from Work goes back to Work. Flicks: For You and Following at the top (the Flicks title is gone), and search with Top, Flicks, Templates and Users. Follow people from their profile; when two people follow each other they're friends, and a friend's reposts show in your Following feed. Profiles show Following and Followers, and you're told when someone follows you. A video tapped on a profile opens with a Back that returns to the profile, and the profile grid loads faster. A project tapped on Me or Work says Opening at once. Home shows Auto templates under Auto clip; the + in the bar is now an ordinary Create tab, so Auto clip is the one thing that stands out. New project always shows Projects, with a line when you have none yet. 0.114.1: Editor panels no longer jump up and down: a panel keeps its height when you switch tabs in it (Speed, Normal to Curve) and glides when it has to grow. The highlight in a tab bar slides to the new choice. Hold and slide: press on a tab bar or a pop-up menu and move without lifting; the highlight lifts into glass, follows your finger, and letting go chooses. Your profile looks more like TikTok, with icon tabs for Videos, Auto templates, Reposts and Saved (only you see Saved), so flicks you save are easy to find. Share on a flick opens Repost, Copy link and Share to; reposts show on your profile. Template search forgives typos and finds templates by what they are about, including people's published templates. New accounts get a welcome in notifications. Flicks: comments close when you swipe down anywhere on them, and a tap pauses at once. The + in Work is black and the Make a template card stands out; Beta is a badge, not a greyed-out row. Switches have a new look. Auto clip models: Cindy is the lightest and cheapest; Arc 2.3 chooses which editor to use for each video. The home page show: the words glide onto the timeline instead of jumping. 0.113.0: Choose the AI model for Auto clip: Cindy, Spectre 1, Arc 2.3 (recommended) or Khlon 2; the price shows before you start. Notifications: the bell on your profile tells you when someone replies to or likes your comment and when your template or idea is approved. Auto templates have a search bar. Making templates is marked Beta. Text the AI is working on shimmers. Flicks works more like TikTok: double tap to like, tap to pause, a progress line you can drag, a hint for sound, shared links open the right flick, and comments close with a swipe down, stay above the keyboard and ask before deleting. The home page show plays a little faster and without the stall a third of the way in. The free plan says plainly that projects are not backed up. 0.112.0: Make your own templates: in Work, Make a template lets you build one from a format that works (a ranking board or a talking video) with your own tiers, colours, captions and rules, try it on your video, then keep it private, publish it on your profile for anyone to use, or publish it and send it to become an official Auto template. You can also suggest an idea (if it is approved, Ethlenos makes it and credits you; if not, nothing is made) or remix any template. Your profile now has Videos, Flicks and Templates tabs. A finished Auto clip or Auto template project opens on one picture of your edit with one red button, Open my edit, and a box to ask for a change; a missing video shows a red alert and the button becomes Add your video. Failures now show in red. Paid plans: while you are online, projects are backed up to your account, so a project this device has lost comes back from the backup, and backed-up projects show in Work on any device you sign in on (a single file over 50 MB stays on the device only). 0.111.0: An Auto template or Auto clip project opens back on its own page, with your edit and a box to ask for a change: the AI makes the edit again with it, and the conversation stays with the project. Fixed: a video too big to keep on a phone left an Auto template project as its texts without the footage; big videos are now kept when there is room, and if one is missing, Add it again puts the edit back as it was. Settings and account: Sign out and Delete account. The Work page loses its big red +, and says plainly that projects are kept only on this device. Settings text is one size. The Preview tag is gone. The Ranking board preview now shows someone ranking the cereals behind her, and its tier names are all one size. 0.110.0: The old templates are gone: Auto templates take their place in Work, and the template library, Save as template and the template designer are removed. Watching the AI edit is smooth: the timeline glides only when it must, and the window no longer shows an empty editor while the edit is placed. A run that fails or is stopped keeps your video on the timeline. The Ranking board preview shows the real look. 0.109.2: Auto clip keeps its card in dark mode and stands out. 0.109.1: Auto templates: wording that promised more than it can is gone. 0.109.0: New: Auto templates, in New project, in place of Templates. Pick a format, add your video (what it needs is ticked off as you add it), choose a caption style or let it choose, and tap Make my edit: you watch it build in the editor, like Auto clip, and every piece stays editable. The first format is Ranking board: your face on top, a tier list below, each thing dropping onto its row when you say its tier, with your own tier names (S++, goated, mid, anything). Removed: the old Templates, Template designer and Save as template. 0.108.6: Auto clip: at Ultraframe the effort bar is filled all the way, and Fast says what it costs (+60% Tokens, on the button and beside the price). 0.108.5: A text on the picture now has four round corner buttons, as in CapCut: delete, edit, duplicate, and one you drag to size and turn it. 0.108.3: A new look for every tool panel and sheet in the editor: softer shapes, clearer type, real switches, colour dots, sliders that fill, springy presses. Fonts show in the Font panel, each in its own face. Fixed: Animation, Filters and Effects panels that would not scroll by finger; a panel now opens at its top. 0.108.2: New: Underline and a Gradient fill for text (Style, Text); Grain in Adjust. 0.108.1: Projects: rename, duplicate or delete any project from the three dots on its row; each row shows its clips, length and when you last touched it; the project's name is at the top of the editor (tap to rename); Back from the editor returns to Work. 0.108.0: New in the editor: copy, cut and paste; trim to the playhead (Q, W); markers; a snap switch; fit to window; loop; mute, hide and lock for every track; hide one item; a right-click menu and a shortcut list (?); files dropped on the editor; Opacity on clips; volume to 200%; Exposure, Highlights, Shadows, Tint and Fade; speed, filters, Adjust and mirror on overlays; Captions Edit (correct or remove each line, find and replace); export in 4K, sound only, or one frame as a picture. Feel: trimming keeps the edge under your finger and shows the frame; moving a clip shows where it lands; pinch works with fingers on clips; zoom goes down to single frames; the corners of a text resize it; double tap a text to edit it. Fixed: Undo no longer shrinks clips to 3 seconds. 0.106.17: Fix: the home page show plays the way you last scrolled: scroll back and it plays backwards, scroll down and it plays on; it stops at either end. 0.71.3: Fix: the field at the end of the home page show never repeats an image: 1,510 different videos, one frame each, every tile its own, and look-alikes left out. 0.71.2: Fix: on a phone, the home page show no longer races past when you swipe: on touch screens it has twice the scroll room, so a flick moves half as much of the story, and its motion eases more gently. 0.71.1: Fix: the end of the home page show is a field of 815 different moments from 375 everyday videos (no repeating rows), the show glides instead of stepping (it eases toward where you scroll, and autoplay moves the page smoothly), and any scroll inside the show sets it playing again from where you are. 0.71.0: New: the home page's show plays by itself, as on lusion.co: scroll a little into it and it runs on its own, with no progress bar. Scroll down to speed it up, scroll up to slow it or play it backwards; it waits while you pull back, then carries on, and stops at the end. Never with reduced motion. 0.70.2: Fix: the home page's videos no longer all share one caption style: ten styles (bold punch, black word boxes, serif italic, outline, marker, typewriter subtitle, karaoke highlight, bubble, condensed blocks and a quiet caption) at different heights, so no two neighbours look alike. And the ending is longer and far bigger: after the wall forms, it keeps pulling back into a field of hundreds of videos with columns sliding apart. 0.70.1: Fix: the home page's picture of the editor now shows real footage (the paper-plane shoot) instead of a drawing. 0.70.0: New: the home page is back to the design with the wall of videos streaming down the side, now with real footage: 15 everyday shorts (skating, cooking, a puppy, surfing, a gig, painting and more) that play while they are on screen, a show whose timeline is made of one real shoot (folding a paper plane, a miss, one more try, made it), and a finished short that plays in the phone with captions in time with its cuts. All free stock, edited for one look: graded, steadied, cropped to 9:16 and looped without a seam. Removed: Really, and the line about where your footage stays. 0.69.1: Fix: the home page no longer has the privacy statement, and the question is now Is it free? (no really). 0.69.0: New: the home page, designed by our design lead and rebuilt to that design. A calm pale blue page with one clear offer (Free. You shoot. Ethlenos edits.) and two buttons, then a show you scroll through: the pieces of one shoot (Fold, Miss, Again, Made it, the pauses, an um and a like) land on a timeline, the pauses and filler words are cut, the playhead finds the rhythm, the edit becomes one short, and the short joins a field of stories. Then what you keep (every cut is yours, 1080p at up to 60 fps, no watermark), where your footage stays, four questions and one last button. The examples are clearly marked type-only samples until real footage is shot. With reduced motion it is one finished picture. 0.68.0: New: the home page is an experience. The offer comes first, as on Prime Video: what Ethlenos does, Free in bold, and big buttons (Choose your footage, Watch it edit first), beside a moving wall of finished shorts. Then, as you scroll, the edit plays out: raw clips, spoken words, a voice and a song fly onto a timeline, the playhead runs, the dull parts and filler words drop out, the timeline folds into a phone playing the finished short, and that becomes a wall of shorts. With reduced motion it is one still picture. 0.67.0: New: the home page, rebuilt from research into the best-converting video tools. It is light, and you can start right from it: Choose your footage (or drop videos on it) opens the editor with them already on the timeline; if a project is open, they are added to it and nothing is lost. It answers the common questions (is it free, where your footage goes, will the edit look robotic, what you can edit, phones) and says plainly that your footage stays on your device. 0.66.1: Fix: on a computer the timeline no longer leaves its left half empty. As in CapCut's desktop editor it starts at the left edge and the playhead moves along it: click the ruler or any empty part of the timeline to move the playhead there, the scroll wheel looks along the edit without moving it, zooming keeps it where it is, and while it plays the view turns the page. Phones and tablets keep the playhead in the middle. 0.66.0: New: a new home page. It says what Ethlenos does in one line, shows the real editor (a screenshot, not an illustration), then how it works, what is in the editor and the privacy line, with one Start editing button. The 3D film ribbon, scroll animations, film grain, the button that followed the pointer and the shutter between screens are gone, so the page opens instantly and is lighter to download. 0.65.0: New: 59 sound effects (was 20), every one a real recording released free for any use (CC0): boing, bonk, slide whistle, punch, slap, glass break, explosion, thunder, heartbeat, ticking, alarm, phone buzz, message ping, typing, mouse click, typewriter, door knock and creak, footsteps, crowd cheer, boo, aww and ooh, swipe, bubbles, splash, wind, rain, birdsong, rewind, glitch, level up, success, error, dog bark, ta-da, car horn, bell and a soft swoosh. The sound sheet has CapCut's group tabs (Transitions, Impacts, Cartoon, Crowd, Game and phone, Everyday, Nature), and a sound downloads only when it is first used. 0.64.0: New: overlays stack in layers, as in CapCut: several videos and photos can be on screen at once, each on its own lane in the timeline (Arrange has Layer). And Collage, after Overlay: pick a layout (two side by side, two stacked, one big and two small, 2 x 2, diagonal), choose 2 to 4 videos or photos, set Border and Rounded, and each one lands in its cell as an ordinary overlay you can still adjust. 0.63.0: New: British voices for Text to speech: Emma, Isabella, George and Fable, read with British pronunciation (no rolled r after vowels, BATH words, schedule, tomato, aluminium, one hundred and five) and British spellings (colour, centre). Pounds are read as pounds (£3.50 is three pounds fifty) for every voice. 0.62.0: New: Remove background, Tap to choose, as CapCut: tap any object (a dog, a car, a product), not only a person, and add or erase points until it is right; Ethlenos finds it through the clip once (about 10 seconds for each second of video on a computer with good graphics, longer without) and keeps only that thing. Works on clips and overlays, the same in the preview and the export. 0.61.0: New: Smooth slow motion, in Speed when a clip is slowed down, as CapCut's Smooth slow-mo: instead of showing each frame twice, Ethlenos makes new frames in between (blended from the real ones around each moment) and stretches the sound without changing its pitch, so slow motion glides. Made once on your device; Off brings the original back. 0.60.0: New: many more text animations (67 in, 54 out, 41 loop: swooshes with motion blur, mask reveals, typewriters, letter-by-letter grow, flip, swing and bounce, neon flicker, spiral, slam and more) and 80 text templates (was 40): chapter titles, editorial lower thirds, subscribe and follow cards, quote cards, step and stat cards, prices, offers, promo codes and coming soon. Every template now fits inside the safe area of a 9:16 video (30 older ones were too wide and are now resized). 0.59.0: New: Auto reframe, beside Stabilize in a video clip's tools as in CapCut. Landscape video in a 9:16 (or square) edit no longer sits still: the frame follows the person's face, or the action when there is no face, with a calm, smooth pan. AI edits do this by themselves for wide clips, from the motion already measured. 0.58.0: New: Auto lyrics, in Text next to Captions and in a song's tools as in CapCut: add your song (Audio, Your audio), tap Auto lyrics, and its words appear as captions timed to the singing, in your caption style. Made on your device with the same model as Captions; fix any misheard word in Captions. 0.57.0: New: Enhance voice, next to Reduce noise on a video or audio clip as in CapCut: one tap makes speech clearer and fuller (rumble and boxiness out, words brought forward, loud and quiet evened out), with a Strength slider. It works with any voice effect, and the preview and export sound the same. AI edits turn it on gently for clips with speech. 0.56.0: New: the word on a button sticker is yours. Select Subscribe, Follow, Like, Sale, Live, Watch or any other word sticker, open Sticker, and type in Words: the button grows to fit. 0.55.0: New: 40 more sticker shapes (65 in all): double, elbow and sketched arrows, highlight swipes, scribble circles and boxes, sharp, round and shout speech bubbles, callouts, Sale, Live, Share, Save, Comment and Watch tags, a price tag, star ratings from one to five, frames and brackets. And 7 more voice effects (23 in all): Giant, Baby, Higher, Lower, Walkie-talkie, Stadium and Bathroom, each with its own drawing. 0.54.0: New: Position for a clip, in its tools after Canvas: move it across and down, zoom it and turn it. Each works with the keyframe diamond, so a slow push in or a drift across the frame is two taps and a slider. The same in the preview and the export. 0.53.0: New: the AI uses video effects. When a moment earns it, an AI edit adds up to two short effects (impact or a freeze flash on a punchline, speed lines on action, film grain on a memory, a light leak on a golden moment, confetti on a celebration), never on the hook and never in a serious video. They sit on the effects lane like your own, and a new AI edit replaces only its own. 0.52.0: New: 100 video effects (was 38) and 80 transitions (was 57). New effect groups Lens (bulge, tilt shift, lens flare, kaleidoscope...), Light (sun rays, neon flicker, prism, stage lights...), Motion (zoom blur, motion echo, speed lines, impact...) and Party (disco lights, balloons, hearts, streamers, fireworks...), plus more Retro, Glitch and Frame looks (polaroid, film strip, countdown, viewfinder). All drawn on your device, the same in the preview and the export. 0.51.3: Fixes: voice effects on a voiceover or text to speech play in both ears; voice effects no longer leave work running after you change them; a caption no longer hangs over the next clip; a text with a wipe in and a wipe out shows both; text to speech reads money and decimals properly ($1,500, $3.50) and retries a failed voice download; removing a vocabulary word restores the timing; retouch keeps two faces apart; cutout and retouch retry after a failed download; remove background stays steady on sped-up clips; late sound effects are never dropped from a fast export. Look: each voice effect has its own drawing and each text-to-speech voice its own monogram; the empty editor says what to add. 0.51.2: Fixes: a new project no longer reuses the last project's cleaned sound, cutouts or face points; a split or trimmed overlay plays the right part of its video; keyframes and tracking follow a trim, split or speed change; an overlay that moves can be grabbed where you see it; Reduce noise cleans once when you let go of Strength (and frees the old one); an audio clip that starts later plays its cleaned sound; Chroma key picks the overlay's own colour; blurred text exports the same on a phone and a computer; the export waits for emoji, retouch and cutout before it starts; Text to speech recovers from a failed download with Try again. 0.51.1: Polish: on/off settings are real switches at the edge of their row, and Settings reads as a calm list; the export progress bar and its percentage are plainer; a finished export is marked in green (done), not the brand red; the last decorative gradients are gone. 0.51.0: New look, first pass: every size, colour and corner now comes from one design scale; calmer type with no shouting capitals; one red button per screen, and red elsewhere only means selected; chosen options show a white outline as in CapCut; each slider is one row (name, track, value); sheets have CapCut's scrolling word tabs; New project is a clean list; Settings is shorter; messages are one-line receipts above the tools; timeline tracks share one set of colours. On a computer the editor now has its tools in a column on the left and a much bigger picture. 0.50.1: Fixes: a fast export that could not read a clip's sound now switches to the standard export instead of saving a silent video; Undo after removing a file from your library brings the file back too; a transition between two parts of one recording with an overlay of it no longer loses a frame; Split, Freeze and Reverse keep a speed curve's timing exactly; copies made by Split and Duplicate no longer share one mask; Freeze keeps the clip's filter strength, crop and look; the frame shape (1:1, 16:9) survives a reload; a paused preview shows the exact frame when you scrub; Undo is kept after a crash. 0.50.0: New: templates (first stage). Save as template, at the end of the editor's tool bar, " +
              "keeps your edit's cuts, looks, transitions, texts, stickers, effects, sounds and library " +
              "music (never your footage) on this device and as a file to share. On New project, From a " +
              "template lists them (or opens a shared file): choose your own videos and photos and the " +
              "same edit is built with them. 0.49.0: New: Retouch and Body effects, as in CapCut. A clip's Retouch has Face (Smooth, " +
              "Whiten, Eyes, Slim face) and Body (Slim, Longer legs); it finds faces and bodies by " +
              "itself and changes only them. Effects has a new Body tab: Outline, Neon edge, Clones, " +
              "Shadow and Glow around the person. All on your device (models download the first time). " +
              "The AI never turns retouch on by itself. 0.48.0: New: Text to speech, in a text's tools after Animation as in CapCut: 14 natural " +
              "English voices (tap one to hear it), a speed, and Add voice, which reads the text aloud " +
              "onto the audio track where the text starts; the music steps back under it. Made on your " +
              "device (the first time downloads the voices, about 90 MB, once). 0.47.0: New: Remove background, as CapCut's Cutout, on a clip or an overlay: Auto finds the " +
              "person and removes everything behind them, no green screen needed, with an Edge " +
              "slider. Put the person on an overlay to stand them in front of another video. Runs on " +
              "your device (the first time it downloads its 16 MB model). 0.46.0: New: Tracking for texts, stickers and overlays, as in CapCut. Select one, tap " +
              "Tracking, move the box over the thing it should follow (drag its corner to fit) and tap " +
              "Start tracking: from the playhead on, it moves with that thing. Runs on your device, " +
              "free. Stop tracking leaves it where it is. 0.45.0: New: Stabilize, near the end of a video clip's tools as in CapCut: Minimal, " +
              "Recommended or Most stable smooths shaky handheld footage (worked out on your device, a " +
              "few seconds per clip; the picture zooms in a little to hide the edges). After an AI edit, " +
              "clips with clear shake are steadied by themselves. 0.44.0: New: Reduce noise, next to Volume on a video or audio clip, as in CapCut. One tap takes " +
              "wind, traffic, fans and hum out from under the voice, with a Strength slider. It runs on " +
              "your device (the first time it downloads its 5 MB sound model), the preview plays the " +
              "cleaned sound and the export has exactly the same. The AI turns it on by itself for " +
              "noisy footage. 0.43.0: New: speed curves. A video clip's Speed now has CapCut's two tabs: Normal, and Curve " +
              "with Montage, Hero, Bullet, Jump cut, Flash in and Flash out (each keeps the clip's " +
              "length) or Custom, a curve you shape with your finger (up is faster). The voice keeps " +
              "its pitch, and the export matches the preview frame for frame. The AI may put Hero on " +
              "the one big action moment of an edit. 0.42.0: New: Chroma key (green screen), in an overlay's tools after Blend as in CapCut. Tap " +
              "Auto to remove a green or blue screen, or Pick colour and tap any colour on the " +
              "picture; Strength, Edge and Spill fine-tune it (Spill takes the green glow off hair " +
              "and skin). 0.41.0: New: Reverse, at the end of a video clip's tool bar as in CapCut. The clip plays " +
              "backwards, sound included (up to 60 seconds; it shows its progress and a second tap " +
              "stops it). Tap Forwards to put the original back. 0.40.0: New: Voice effects, as in CapCut. Select a video clip or an audio clip, tap Voice " +
              "effects and pick one of 16 (Chipmunk, Elf, Deep, Monster, Robot, Alien, Echo, Hall, Cave, " +
              "Underwater, Phone, Megaphone, Radio, Lo-fi, Vibrato, Tremolo); a tap plays a few seconds " +
              "through it, and Amount sets how far it goes. The export sounds exactly like the preview. " +
              "In comedy edits the AI may give a reaction line a comic voice (two at most). 0.39.0: " +
              "New: keyframes, the CapCut diamond next to undo. Select a clip's mask, an overlay or a " +
              "text, tap the diamond, move the playhead and change it: it changes smoothly between the " +
              "two moments (the curve button sets the ease). Mask is now the full package: 15 shapes " +
              "plus Custom (draw your own shape with a finger on the darkened picture), CapCut's " +
              "handles on the picture for width, height, corners, soft edge and turn, and Track: put the " +
              "mask on something in a video, tap Track, and it follows it (worked out on your device, " +
              "free). 0.38.1: Fixed: a tool's panel can now be pulled down by its title bar, so the timeline and " +
              "play row are usable while the tool stays open (the mask keeps its outline on the " +
              "picture). Tap the title bar to bring the panel back. 0.38.0: New: Mask, the CapCut way. Select a clip or an overlay, tap Mask and pick Line, Mirror, " +
              "Circle, Rectangle, Heart or Star; set its size, width, turn, soft edge and corners, " +
              "or Invert it to cut the shape out. On a clip, drag on the picture to move the mask " +
              "and use two fingers to make it bigger or smaller and turn it. 0.37.0: " +
              "New: pro colour tools in Adjust (tabs Basic, HSL, Curves, Wheels). Auto evens out a " +
              "clip's light and colour in one tap; HSL changes one of eight colours only; Curves " +
              "bends light and dark for all channels or one; Wheels tint the shadows, midtones and " +
              "highlights. The AI also evens out clips that are too dark or too bright. 0.36.0: " +
              "New: select several things at once. Select a text, sticker, overlay, sound or clip, " +
              "tap Select more, then tap others on the timeline (Shift or Ctrl-click on a computer). " +
              "Drag one to move them all, or Duplicate or Delete them together; Done ends it. " +
              "0.35.0: New, the CapCut way: 100 filters in 7 groups (Portrait, Film, Vintage, Black and " +
              "white, Food, Scenery, Mood) with a strength slider and tiles that show your own clip; " +
              "40 text templates (Text, then Templates); Copy style and Paste style on any text; beat " +
              "marks on the music and Cut to the beat (select the music, then Beats); the sound now " +
              "blends across transitions instead of jumping; and every export is levelled to the " +
              "loudness TikTok, Reels and YouTube play at (Export, then Sound). The AI uses all of " +
              "it: it picks from the 100 filters, gives titles designed templates, and puts its cuts " +
              "on the music's beat. 0.34.1: " +
              "Fixed on phones: after an edit the timeline was squeezed off the screen and could " +
              "not be scrolled, and it could not be moved while the video played. The timeline now " +
              "scrolls up and down through its tracks, the picture makes room for it, touching the " +
              "timeline pauses the video (as in CapCut), the edit's summary is one line (tap for " +
              "more) and the Business brief folds behind a Brief button. 0.34.0: " +
              "New: Business mode (first version). Pick Business on the New project screen, add " +
              "your product footage, fill in the product, what it does, how it should end and the " +
              "tone, and press Edit. Ethlenos plans a launch-style video: a hook, the reveal, two or " +
              "three highlights shown in your footage, animated titles and feature labels, music and " +
              "a few sounds, and an end card with your product name and call to action. Every claim " +
              "on screen comes from what you wrote or what is in the footage. 0.33.0: " +
              "The editor works like CapCut: one bar of tools at the bottom, where your thumb is; " +
              "tap something and the bar shows its tools; tap a tool and only its options slide up, " +
              "with a check mark. Play, undo and redo sit in a row under the picture. A button on " +
              "every cut opens transitions. Drag a text, sticker or overlay to the bin under the " +
              "picture to delete it (it asks first, unless you tell it not to; both can be switched " +
              "off in Settings). 0.32.0: 57 transitions that really mix two clips (slides, pushes, wipes, zooms, spins, " +
              "glitches, 3D flips), each with its own length and a moving preview. Clip animations " +
              "in, out and on a loop. Video effects on their own lane: shake, VHS, old film, glitch, " +
              "light leaks, snow and 33 in all. Stickers: emoji and drawn shapes. Record a voiceover. " +
              "Crop a clip, or show it whole on a blurred or coloured background. Overlays move, " +
              "pinch, turn, fade and blend. Real waveforms on sounds and music. Text animations have " +
              "their own In and Out lengths and a loop speed. The preview now shows exactly the " +
              "exported frame. Trim handles sit outside a clip, so short clips are easy to hold. " +
              "0.31.1: texts move on the timeline on phones again: hold one, then drag. " +
              "0.31.0: 99 text animations: 40 ways in, 34 ways out and 25 loops, many of them " +
              "letter by letter or word by word, each shown moving in its own preview. " +
              "Lines show when a text lines up with the middle, the edges or another text. " +
              "The music moves and trims like any clip, and texts stretch from their edges " +
              "on the timeline. The snap tick now works on more phones, iPhones included. " +
              "0.30.0: fonts: 132 for captions and 166 for text, every one different, with a " +
              "picker that shows each in its own letters. Text can be styled like CapCut: " +
              "outline, background, shadow, glow, spacing, curve, rotation, 16 one-tap looks, " +
              "and animations in, out and on a loop; drag it on the picture, pinch it bigger " +
              "and turn it with two fingers. Captions can be changed piece by piece. Clips: " +
              "Adjust (brightness, contrast, saturation, warmth, vignette), mirror, flip and " +
              "rotate, freeze frame and replace. A line and a buzz when things snap together. " +
              "Export settings: 720p to 2K, 24 to 60 frames a second, and quality. The " +
              "timeline looks like CapCut's: frames along each clip, spaced times, more room " +
              "on phones. No more glowing buttons. " +
              "0.29.1: double-tap the timeline to put its zoom back to normal. " +
              "0.29.0: the timeline handles like CapCut: on a phone it only moves sideways " +
              "under your finger and glides when flicked, two fingers pinch it in and " +
              "out, and a clip dragged to the edge carries the timeline with it. On a " +
              "computer the wheel moves along it, Ctrl or Cmd with the wheel zooms, " +
              "Ctrl+B splits and the arrows step a frame. Clips can be renamed. " +
              "0.28.0: faster export: videos now export at 1080p, faster than real time, " +
              "through the device's own video encoder, and keep going in a background " +
              "tab. The old export is still there for devices that can't. Earlier: " +
              "clearing training data asks you to type delete and can be undone; " +
              "Ethlenos is now by Senotel; 0.27.0: Tidy: remove pauses, filler words and bad takes, or cut words straight " +
              "from the transcript. Post: a title, description and hashtags written " +
              "from what is said, plus captions as .srt and the edit for Premiere or " +
              "DaVinci. Lower thirds, title cards (also as their own intro or outro " +
              "clip) and four transitions. Split screen and screen-and-face layouts. " +
              "Your brand: a logo on every video and your colours. Music now dips " +
              "under speech, fades in and out and is matched in loudness, and one " +
              "ceiling stops the mix from clipping. Find clips by kind of recording. " +
              "A better speech model for the AI Director. A new riser. The play bar " +
              "sits on the picture on phones. Privacy policy and terms. Earlier: " +
              "edits built on retention research (0.26.0).";

  var parts = VERSION.split(".");
  var major = parseInt(parts[0], 10) || 0;

  global.SenotelVersion = {
    version: VERSION,
    released: RELEASED,
    notes: NOTES,

    major: major,
    minor: parseInt(parts[1], 10) || 0,
    patch: parseInt(parts[2], 10) || 0,

    // 0.x.x has not shipped officially yet — see PRE-RELEASE above
    prerelease: major === 0,
    channel: major === 0 ? "dev" : "production",

    full: "Ethlenos " + VERSION,              // "Ethlenos 0.9.0"
    label: "Ethlenos " + VERSION,

    /* One object for logs, analytics, crash reports and support tickets, so
       every channel reports the release in the same shape. */
    stamp: function () {
      return { app: "Ethlenos", version: VERSION, channel: major === 0 ? "dev" : "production" };
    }
  };

  // So debugging never starts with "which version is this?"
  try { console.log("%c" + global.SenotelVersion.label, "font-weight:700"); } catch (e) {}
})(window);

/* 0.95.4 (admin): the version in the site footer, so a stale page shows at a glance */
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", function () {
  var v = window.SenotelVersion && window.SenotelVersion.version;
  if (v) document.querySelectorAll("[data-site-version]").forEach(function (e) { e.textContent = "Version " + v; });
});
