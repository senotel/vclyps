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

  var VERSION = "0.190.0";
  var RELEASED = "2026-12-23";
  var NOTES = "0.190.0: Editor panels and the Effects sheet keep one height while you tap their options: what doesn’t apply is dimmed instead of disappearing (Mask, Remove background, Canvas, Layout, Transition, Reduce noise, Enhance voice, Chroma key, Volume, Text to speech). Sound-only export works when the outside library site can’t be reached, using the app’s own copy. Make one like this opens over Flicks, so Back keeps you there. 0.189.0: Every button audited by tapping through the whole app on a phone (Home, Flicks, Create, Work empty and with projects, Me, Settings, plans, every template, and the editor with footage). Fixes: Make your first video on Work opened a blank screen and now opens New project; the More (⋯) menu in the editor, the ⋯ menu on a project in Work and the ⋯ on profile projects could not be closed with the same ⋯ (they shut and reopened at once) and now close; the Settings gear no longer shows on Settings itself, where it did nothing; the phone's Back from the editor no longer leaves Ethlenos when the editor was opened from Home (Manual edit, Captions) or the menu, picking footage in Add media from the menu's Editor no longer drops you on Home, and the editor's back arrow no longer leaves a Back that does nothing. 0.188.0: The phone’s Back button now goes where you expect: it closes the Add videos sheet, Settings, onboarding, Plans, Sign in, comments, “Settings and account” and Results instead of leaving the app or changing the page behind, and from a template it returns to the template list. Questions I get no longer takes Tokens for a video with no talking. The other twenty new Auto templates checked again with fresh eyes: bigger text, long typed lines cut at a whole word with a note, a rating after “not” no longer shown, “Pro tip” no longer read as a pro, and no about text that promises results. 0.187.0: Fix: the fast export no longer stops (“Aborted due to close()”) when the same video is used more than once in an edit, for example a clip that loops or is cut into parts. Ten more new Auto templates checked again with fresh eyes: Shop or van tour, the four customer and prank skits and the five story templates. Text is bigger and easier to read, a false start (“can you just… I’m sorry, can you just”) shows only once, a typed line of just “-” leaves a clip without a name in Shop or van tour, and a short premise no longer sits under the first aside in Product prank. 0.186.0: Ten new Auto templates checked again with fresh eyes. Story in parts shows the part number once and its frozen ending no longer stops a fast export; Things I’d never do and Unpopular opinion no longer repeat words or clips; text in Typed tips, One tip, My picks, Our recipe and Beat-word montage is bigger and easier to read on bright footage; One tip no longer puts a ✗ next to a “don’t”, which read as the opposite advice; Beat-word montage keeps a long typed line whole instead of cutting it short. 0.185.0: The ways to start a video line up on every screen: the same padding on every side of each card, Free level with its icon, Auto template's three videos at the middle of their card as a straight deck, and on computers Home sits between the same edges as the top bar, centred beside the rail, with the pause button in the wall's corner. iPad Pro held upright puts the wall under the cards. 0.184.0: The last two new Auto templates, no AI step. Shop or van tour: a tour of your place, one thing per clip, your title at the start and a short name you type on each thing, to a song or your clips’ own sound. Beat-word montage: your clips cut to a song’s beat with your own short words landing big on the beat; type the words, no talking needed. Its cuts may move a little further to land on the beat. 0.183.1: Captions in two languages, as in CapCut: in Captions, Language, choose a language to show them in and turn on Both languages. The words as they are said keep the style, and the translation sits under them in a smaller line; the video you export and the subtitles file have both. Also: a long caption that needs two lines is now split evenly instead of a short first line and a crowded second. " +
              "0.183.0: Two new Auto templates, no AI step. How to book: your work first, then the booking on your phone step by step, the confirmed screen held, and the finished result at the end. Is it worth it?: your question opens it, each pro and con over its own clip, and your verdict at the end. Only your own lines go on screen. 0.182.1: A cover's title goes anywhere: hold it on the picture and drag it, with lines that show when it is centred or on a margin; two fingers size and turn it. Top, Middle and Bottom still put it back in its usual places. While you set a cover, a touch beside the title no longer closes the cover. Also: the row of mask shapes keeps its margin instead of sitting against the edge. " +
              "0.182.0: Two new Auto templates. One tip: one tip from your trade said over a close-up of the work, the wrong way, the right way, then the result, with a red ✗ and a green ✓ in most looks. My picks (no AI step): your own picks, not a ranking, one clip each with each name exactly as you typed it. Fix: captions with a hyphenated word (“five-minute”) no longer show their words in the wrong order. 0.181.0: Two new Auto templates. Explain with pictures: you explain something to the camera and your own pictures or screenshots show while you talk, one per point, on top of you, as a card or full screen for a moment (nothing is cut out of your background). Our recipe (no AI step): the finished dish, then each step as you filmed it with your typed amount or step on it, exactly as you type it. Restoration: with very short clips, the price you paid and the price you sold for no longer overlap. 0.180.1: The last plain drop-downs are gone from the editor. In Tidy, the pause length is a bar (0.4s, 0.6s, 1s); in Ready to post, where the post is for is a bar (Any, TikTok, Shorts, Reels), in the sheet and in the export card alike. The language and Movement menus in Captions and every writing box now look like the rest of the app. In a caption style's Make it yours, each setting is one line, and Background's five choices sit on a single row instead of wrapping onto two. " +
              "0.180.0: The ways to start a video fit every screen: on the narrowest phones Auto template's name has its own line, on short phones all five sit above the tab bar, phones turned sideways show them all without scrolling, tablets put the four in one row, and the greeting on Home always keeps to two lines. 0.179.1: Music in Manual now has its own library. Open Audio and the tracks are there at once, sorted by mood (Chill, Hip hop, Electronic, Cinematic, Piano and acoustic, Rock, Retro and game), with search across all of them. Before, every search went to an outside library that now allows only a few searches a day per connection, so Music often showed \u201cToo many searches\u201d and an Auto template could be left without its song. That outside search is still used to find more when the library has little for your words. 0.179.0: Five more Auto templates checked again against their references: Pack an order with me, How-to steps, Budget build, Build your perfect and Price breakdown. Step labels, item names, titles, names and amounts show only in words you said; where the AI worded something you didn’t say, your own words at that moment are shown instead. Names are cut at a whole word, an emoji pick shows only a picture, a time you say in minutes stays in minutes, and a price misheard in two pieces (“$1 ,500”) is joined. 0.178.0: Two new Auto templates. The time it went wrong: the story of a time something went wrong at work and how you fixed it, your clips over your voice and your words as captions. Story in parts: a longer story across videos, each part ending on your open line, with the part number only if you say or type it. Story templates no longer suggest typing your lines instead when no talking is heard, since the story has to be told. 0.177.0: Four new Auto templates. POV line over the day (no AI step): one line you type over your real day, your clips in order to a song. Asking my staff: your team mid-shift, one question each, each question as you asked it and each answer cut tight. Typed tips (no AI step): one clip of you at work with your title on top and your tips one at a time, all typed by you. Questions I get: the questions people ask you most, each shown in your own words while you answer it. 0.176.0: Two new Auto templates with no AI step. We have N of them: your whole range together first, then each one up close with the names you type, opening on your own line. Customer’s visit: a customer’s visit as they had it, arriving, the work and the result, opening on your typed lines and ending on your customer, with their own words when you add a clip of them talking. 0.175.1: Reordering clips on a phone works the way CapCut\u2019s does. Hold a clip and every clip becomes a small tile under your finger, each with its length; slide to the place you want and let go. A long clip no longer has to be carried most of the way across the screen to change places. A clip you carry (by finger or mouse) now stays exactly under the pointer. 0.175.0: Two new Auto templates. Things I’d never do: you to the camera, the things you would never do in your job, your opening line in a box and each thing in your own words as you say it. Unpopular opinion: one strong opinion about your trade, said to the camera, shown in a box in your own words, then your reasons as captions. 0.174.2: Polish in Manual. On a tablet and on a phone held sideways the tool bar shows more tools at once (it showed two sideways and five on a tablet). Tool names in the bar have a little more room between them. A panel no longer repeats its own title as its first heading. Text to speech: when the voices cannot be downloaded, Try again is a small button. 0.174.1: New previews for Two-person draft, Start, bench, cut, Save one and Started in, now, with no brand names in the footage. A misheard word is spelled right only when it is five letters or longer, so a short word can no longer turn into a different one. 0.174.0: New in Manual: Cover, as in CapCut. Choose the frame your video is shown by, or use a picture of your own, and put a title on it in eight looks. Save it as a picture, or switch on Start the video with it and the cover becomes the video's first frames, so it can be picked as the cover where you post. On a phone the whole picture stays in view above the Cover panel. 0.173.0: New in Manual. Your own LUTs, as in CapCut: in Filters, My LUTs takes a .cube file and it becomes a filter you can use on any clip or overlay, kept on this device for next time. Your own pictures as stickers: Stickers has a Yours tab that takes a picture from your device (a see-through PNG keeps its shape) and puts it on the video to move, resize, animate and track. 0.172.0: Five more Auto templates checked again against their references: Fix theirs, Taste test, Verdict, Save one and Price ladder. Names, topics, tiers, labels and prices show only in words you said; where the AI worded something you didn’t say, your own words at that moment are shown instead. A score out of 10 shows /10 only if you said the scale, a cut-off name shows whole, and the opening line no longer shows twice. New preview for Save one. 0.171.0: New Auto template. Perfect for someone who: hold up your products one at a time and say who each one suits; each gets the words you said about who it is for, ending on your offer if you say one. 0.170.0: New Auto template. Ours vs the copy: your item next to a cheaper copy, each difference shown as you say it up close, opening on your first line and ending on your last. Moments countdown and Two-person draft show a moment or pick only in words you said; where the AI worded it differently, your own words at that moment are shown instead. 0.169.0: New in Manual, for sound. Volume keyframes, as in CapCut: select a clip or an audio clip, open Volume and tap Add at the playhead, move on, change the volume, and it rises or falls smoothly between the two (the diamond in the play row does the same). Speed has a Pitch switch: on, the sound gets higher when faster and deeper when slower; off, it keeps its own pitch. Every audio clip now takes a speed, not only the sound of a video. Fixed: changing the speed of a keyframed clip no longer leaves an extra keyframe at the playhead. 0.168.0: Two new Auto templates. Ask the customer: one question you ask, then each customer’s answer cut tight with their own words as captions, the question kept on screen or heard each time. Story over the work: your real story told while your work plays, your words as captions as you say them and long pauses taken out, ending on your own closing words. 0.167.0: New in Manual. A clip can become an overlay and an overlay can go back to the main track, as in CapCut: select a clip and tap Overlay (its sound moves to the audio track under it, in step), or select an overlay and tap Main track. Overlays also get Crop and Replace, the same as clips. Ratio has three more frames (3:4, 4:3 and 21:9), and its menu now draws each frame so you can see the shape before you pick. 0.166.0: Two new Auto templates. When a customer…: your short skit of a customer moment under one premise you type, the lines cut tight as you said them, ending on your comeback. Product prank (no AI step): how you made a realistic copy of something, then the moment someone finds out, with your typed premise and asides, ending on their reaction. A template can now ask for plain captions without a coloured keyword (the captions switch still turns it back on). 0.165.0: Five more Auto templates checked again against their references: Blind ranking, Bracket, Rate it out of 10, Ranked by numbers and Street ranking. Names, hooks, titles and units show only in words you said; where the AI worded something you didn't say, your own words at that moment are shown instead. Ranked by numbers reads a number you say in words (\"one hundred and forty\") and no longer overlaps its unit. A word the captions misheard by a letter or two (\"berger\") can now show spelled right (\"Burger\"). 0.164.0: New in Manual. Text bubbles, as in CapCut: in a text\u2019s Style, Background now has a Shape: a speech bubble (tail left or right), a thought bubble, a comic burst, a pointer and a ribbon, with four ready-made looks. Overlays get Animation (In, Out and Loop, the same ones as clips) and Extract audio, which puts the overlay\u2019s sound on its own track under it. When something fails to download, the message now says so in plain words. 0.163.0: New in Export: GIF, and exporting only a part. Export now has Video, GIF and Sound only. Under it, Part shows your edit as a strip of its own pictures with a grip at each end: drag a grip, or slide the part between them, and only that stretch is exported (the picture behind follows as you drag). It works for the video, the GIF and the sound. A GIF comes in three sizes and three speeds, plays on a loop, has no sound and takes up to 30 seconds. 0.162.0: New in Manual: Draw, as in CapCut. Text, then Draw: a pen, a marker, a glowing pen and an eraser, any colour and size, drawn with your finger right on the picture. Done turns it into one sticker you can move, resize, animate, track and time like any other. Collage has a new sheet: each layout is shown as a small drawing, your picks are numbered in order, and Add sits in the same grid. 0.161.0: Two new Auto templates. Free for a stranger: offer your service free to someone, then the work and the result, with the lines you and they say shown big as they are said, and a song under the work. POV: a real moment: a real moment with a customer, your typed POV line at the top, the lines actually said in quotes, then the work and the result. 0.160.0: Five more Auto templates checked again against their references. Job walk-through and Customer fix story no longer show your opening line twice (as the title and again in the captions), and a long opening line is shortened at a whole word. Day N of ___ no longer reads a typed \"Today I'm…\" line as the series name and leaves out ums and repeated words from your first line. First vs now keeps its first line only as long as the first clip. Captions next to a template's own text keep the words outside it instead of dropping the whole line. 0.159.0: The ways to start a video on Home and New project carry only their names, no lines explaining them. Auto template shows three finished videos instead; the other four cards are shorter. 0.158.0: Two new Auto templates with no AI step. New drop reveal: the finished item up close, a quick look at how it's made, then someone trying it, with what it is, when it's out and your question typed. Put it to the test: a buyer's question you type, one real test with its moment at real speed, and your answer once the result is on screen. 0.157.0: Four new Auto templates. Can you make me…: a customer's odd request you type, each try you hold up, and the finished piece at the end. What $X gets you: walk through what one amount buys at your place, each price shown as you say it. Customer types: you play each kind of customer under one premise you type, with a big label for each. Things customers say: the odd lines you say, each its own quick cut under your series title. The progress templates (Snap cut, Hours in seconds, Restoration, Started in, now, Same thing, every year) were checked again: plain lines stay readable over bright footage, Restoration's closing line no longer lands on the object line, Same thing, every year keeps its two end labels inside the frame, and Started in, now holds its first line long enough to read. 0.156.0: Five more Auto templates checked again against their references: Mistakes countdown, Myth or fact, Did you know?, Chair chat reveal and Until it's a 10. A count, part number, key or goal shows only if you said it; two points that match the same thing you said no longer stack; a line is no longer cut on a dangling word or in the middle of a question; and Did you know? keeps your opening line when you say it. 0.155.0: Five Auto templates checked again against their references. Cheap vs expensive no longer shows right or wrong, the score or the verdict before you say the second price, and keeps a round when you say a price like \"one fifty\". Local tour shows each score only once you say it, and keeps half scores (\"eight and a half\"). Guess the order still works when the countdown is misheard. Auction draft no longer covers a row with its WHO WON? pill. Across all five, names, notes, labels, prices and scores show only in words you said. 0.154.0: Two new Auto templates with no AI step. Day in my life: your day of running the business from arriving to leaving, in short clips, with one small opening line and only the times and notes you type or say. Open the shop with me: your opening (or closing) routine, one small label per job you type, and the shop ready at the end, to a calm song from the library. Fixes: words you said with accents now match (café, cafe), and a tier said as \"mid\" shows as Mid on the ranking board instead of being left out. 0.153.0: Two new Auto templates with no AI step. Real or fake?: the real thing next to the one you made, a 3-2-1, then the reveal, with a tally that builds over the rounds. Guess the price: your finished piece, a moment to guess, then the price you typed lands, or is held back so the guesses go to the comments. Fixes: the Ranking board shows only tier names and item names you said (anything else falls back to your own words or is left out), and the same thing named twice on one row is one tile, not two stacked. 0.152.0: Four new Auto templates. Show me it works: you demo your product and the edit keeps to your own words, with the result held at the end. Honest unboxing: you open it, and your own verdict closes the video. Silent quick fix: the mess, the fix sped up, the clean result, with one line you type. POV: you ordered from us: your parcel opened layer by layer under your POV line. Fixes: the Ranking board leaves out anything said after the video ends, cuts names at a whole word and shows a title only in your own words; the Talking video pops up only words you said; Top moments, Two-person draft and Start, bench, cut show no count, title or name you didn’t say, and Start, bench, cut keeps clear of the Ethlenos mark. New previews for the draft and Start, bench, cut. 0.150.1: Auto templates made on the server use each template's current instructions again (they had fallen behind the template changes since 0.130.0). 0.150.0: Onboarding ends by reading back what your videos are for and your goal, then straight into Auto template, where each person can get one free run after signing in with Google. After that free run's video is exported, Plans opens once on the plan that fits your goal. 0.149.0: Onboarding matches the rest of the app: bolder questions and soft filled answers, with the one you pick outlined in ink.";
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
