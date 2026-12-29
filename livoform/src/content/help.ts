/**
 * The help centre, by category.
 *
 * Content lifted verbatim from the design handoff. Each article gets its own
 * indexable route at /help/<id> rather than the hash routing the prototype
 * used, so every article is its own page for search engines.
 *
 * Article bodies are a small Markdown subset: "## " headings, "- " bullets,
 * "> " callouts, and blank-line-separated paragraphs. See HelpArticleBody.
 *
 * Plan names and prices are tokens (src/lib/planCopy.ts): draw the help
 * centre through `helpFor`, which works them out for whether Core is on sale.
 */

import { withPlans } from "../lib/planCopy";

export type HelpArticle = {
  id: string;
  title: string;
  summary: string;
  body: string;
  /** When this article last changed (YYYY-MM-DD), shown on the page and in the sitemap. */
  updated?: string;
  /** Articles to suggest after this one; otherwise its neighbours in the category. */
  related?: string[];
};

export type HelpCategory = {
  id: string;
  name: string;
  icon: string;
  desc: string;
  /** The task it sits under on the help centre's front page. */
  group: string;
  articles: HelpArticle[];
};

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    "id": "start",
    "name": "Getting started",
    "icon": "rocket",
    "desc": "Make your first form, understand the pieces and get it in front of people.",
    "articles": [
      {
        "id": "create-first-form",
        "title": "Create your first form",
        "summary": "From an empty dashboard to a form with questions in it, in about two minutes.",
        "body": "Everything starts on the dashboard. Select Create form in the top right and choose how to begin: a blank form, one of the templates, or Import from another tool. To start from a form you already have, choose Duplicate from its menu on the dashboard.\n## Name it\nGive the form a name when you create it. The name is what you and your collaborators see on the dashboard, and it becomes the default title respondents see at the top of the form. You can change it at any time in Design.\n## Add questions\nThe builder opens with an empty canvas and the field library on the left. Select a field type to add it to the end, or drag it onto the canvas to drop it exactly where you want. Each question card holds the question text, optional help text, and a Required toggle.\n## Save\nThere is no save button. Every change is written as you make it, and the header shows when it was last saved.\n> A form stays a draft until you publish it. Nobody can open the link before that.",
        "updated": "2026-10-26"
      },
      {
        "id": "import-form",
        "title": "Import a form from another tool",
        "summary": "Bring a form over from Google Forms, Typeform, Tally or Jotform as a draft.",
        "body": "Select Create form, then Import from another tool. Paste the form's public link, the address people open to answer it, or choose an exported file.\n## Where from\n- Google Forms and Typeform are copied as they are, with no AI and nothing taken from your allowance.\n- Tally and Jotform are read by Livoform AI from the form's page. That counts as one AI-built form.\n- A file can be JSON from Typeform or Livoform, a CSV or plain text, up to 2 MB. Export just the form, without its responses. For a PDF or a document, ask Livoform AI instead.\n## What arrives\nThe form arrives as a draft, so nothing changes for anyone until you publish. Anything that could not come over is listed before you open it, so you can add it by hand. Logic rules are not copied.\n> Links are only fetched from those four services.",
        "related": [
          "create-first-form",
          "templates",
          "ai-what"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "templates",
        "title": "Templates",
        "summary": "Start from a ready-made form, or save one of yours to start from again.",
        "body": "Select Create form and pick a template instead of a blank form. Browse by topic or search by name, then choose Use this template. It arrives as a draft for you to change.\n## Your own templates\nChoose Save as template from a form's menu on the dashboard, or from the form's header. Your templates appear under Your templates when you create a form.\n## Sharing with your team (Business)\nOn Business, choose Share with the team on one of your templates and everyone on your team can start from it. Choose Stop sharing with the team to take it back.\n> Templates shared with the team are part of Business.",
        "related": [
          "create-first-form",
          "import-form"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "form-anatomy",
        "title": "What a form is made of",
        "summary": "Questions, pages, logic, theme and settings, and which panel owns each one.",
        "body": "A Livoform form has five parts, and each has its own tab in the builder.\n- Build is the questions themselves: fields, help text, options and page breaks.\n- Design is the look: theme, colours, type and logo.\n- Logic is the rules that skip people past questions they do not need.\n- Settings is everything else, in a menu down the side.\n- Responses is everything that comes back.\n## The settings menu\nA form's settings are in three groups.\n- Form: General (owner, links and language), Responses (limits and closing), Submission (what happens after), Security (passwords and spam) and Quiz.\n- Messages: Notifications (emails to you and to them), AI (replies, and help on the form) and Email log (everything sent).\n- Connect: Connections (Sheets, Slack, apps and webhooks) and Payments.\n## The welcome screen\nEvery form opens with a welcome screen showing the title and an optional description. It is the first card on the canvas and cannot be deleted, but you can leave the description empty and it will not render.\n## Pages\nA page break splits the form in two. Respondents see a progress indicator and move between pages with Back and Next. Without a page break, the whole form is one scroll.\n## Keyboard shortcuts\nIn the builder, press ? for the list: arrow keys move between questions, Alt with an arrow moves one, Cmd or Ctrl+D duplicates it, Delete removes it (with Undo), Cmd or Ctrl+Enter adds a question below, and Cmd or Ctrl+Shift+P previews.",
        "updated": "2026-10-26"
      },
      {
        "id": "publish-share",
        "title": "Publish, close and unpublish",
        "summary": "Three different states, and what each one does to your link.",
        "body": "## Publish\nPublishing makes the form live at its public link and starts accepting answers. Select Publish in the builder header, check the summary, and confirm. A published form shows as Live on the dashboard and in the builder. If you have edited a live form, the modal tells you how many changes are waiting to go out.\n## The form check\nThe publish dialog also checks the form for things that cost answers: a long form, many required long answers, two questions worded the same, a repeated or lone option, a picture with no description, and logic that cannot work. Check the wording with AI reads your questions as the people answering will, and suggests clearer wording for any that are unclear; Use it changes the question. None of it stops you publishing.\n## Close\nClosing a published form stops new answers but leaves the link working. People who open it see your closing message instead of the questions. Use it for a deadline, an event that filled up, or an application window that ended.\n## Open or close on a schedule\nIn Settings → Responses, a draft or closed form can open on a date and time you pick: it goes live by itself, and until then its link says when it opens. A live form can close on a date and time, or after a number of responses.\n## Unpublish\nUnpublishing takes the form back to draft. The link stops working entirely. Every response you have already collected is kept.\n## Only some people\nTo let only the people you choose answer, give the form a password. See Password-protect a form.\n> There is no on/off switch on the link itself. Closing or unpublishing is how you stop answers.",
        "updated": "2026-10-26",
        "related": [
          "form-password",
          "share-link",
          "version-history"
        ]
      },
      {
        "id": "languages",
        "title": "Forms in other languages",
        "summary": "Your form in Spanish, Arabic, Japanese and nine more, with people getting their own.",
        "body": "Settings → General → Languages. Written in sets the form's own language: its buttons, messages and errors follow it, on every plan. Twelve are offered: English, Spanish, French, German, Portuguese, Italian, Dutch, Arabic (read right to left), Hindi, Bengali, Japanese and Chinese.\n## Offering more than one ({plan:forms.languages})\nAdd a language and Livoform translates your questions, options and screens with AI, using one AI edit{core: (on {plan:ai.reply}; {plan:core} has no AI, so there you write the translation yourself)}. Edit shows the translation beside your own words to change anything. People get their browser's language when the form has it, can switch with the menu at the top, and a link ending ?lang=es opens it in Spanish.\n## Answers\nWhatever language someone answers in, a choice is saved as your own option, so results, logic, exports and connections stay in one language. Written answers stay in the words people typed.",
        "updated": "2026-10-14"
      },
      {
        "id": "folders",
        "title": "Keep forms in folders",
        "summary": "Group forms by client, team or project, on every plan.",
        "body": "## Make a folder\nOpen Forms and select New folder. Once there is one, your folders are listed beside your forms. A folder can hold other folders, one level down: open the menu beside it and pick New folder inside.\n## Put forms in it\n- Drag a form onto the folder.\n- Or open the form's More actions menu and pick Move to folder.\n- To move several, tick them and select Move to folder.\n- A form you create while a folder is open goes in that folder.\nA form is in one folder at a time. Moving it does not change its link, its responses or who can open it.\n## Find a form\nOpening a folder shows its forms and the ones in the folders inside it. Search always looks in every folder.\n## Delete a folder\nDeleting a folder never deletes a form. Its forms go to Not in a folder, and the folders inside it move up a level with their forms.\n## Working with a team\nEach company has its own folders, and everyone in it sees the same ones. Members with a view-only role can open folders but not change them. A form moved to another company leaves its folder.",
        "updated": "2026-12-29",
        "related": [
          "publish-under",
          "roles"
        ]
      },
      {
        "id": "version-history",
        "title": "Version history",
        "summary": "Every publish is a snapshot you can read and restore.",
        "body": "Each time you publish, Livoform takes a snapshot of the questions as they were. Open Version history from the form actions menu to see them, newest first, with the date and who published.\n## Restoring\nRestoring a version puts those questions back on the canvas. Your current questions are snapshotted first, so restoring is itself undoable. Restoring does not publish, so you will see the amber \"unpublished changes\" note until you do.\n## Unpublished changes\nThe builder counts edits made since the live version. The publish modal shows that count, so you can tell whether respondents see your latest version.\n## How far back\nFree keeps the last 30 days of published versions, {core:{plan:core} and }{plan:pro} a year, and Business all of them. Older versions are still stored. Upgrade and they come back into the list.",
        "updated": "2026-09-28"
      }
    ],
    "group": "Build your form"
  },
  {
    "id": "build",
    "name": "Building a form",
    "icon": "layout-template",
    "desc": "Questions, field types, pages and the rules that make a form quick to fill in.",
    "articles": [
      {
        "id": "add-reorder",
        "title": "Add, reorder and delete questions",
        "summary": "Drag, duplicate and delete on the canvas, and use the insert point.",
        "body": "## Adding\nSelect a field type in the library to append it, or drag the tile onto the canvas and drop it between two existing cards. The blue line shows where it will land. Hovering the gap between two cards also reveals a small insert point. Select it to add a field in that exact position.\n## Reordering\nDrag a question card up or down. Press anywhere on the card that is not an input or a button, or use the grip in the card's toolbar, then drop it where the blue line shows. The card menu also has Move up and Move down if you prefer not to drag.\n## Duplicating and deleting\nEvery card has Duplicate and Delete in its toolbar. Duplicating copies the question text, options and required state. Deleting is immediate, and a toast offers an undo.\n> Deleting a question that a logic rule points at also removes that rule.",
        "updated": "2026-09-28"
      },
      {
        "id": "undo-redo",
        "title": "Undo and redo",
        "summary": "Take back a change to the questions, options, pages or logic.",
        "body": "Undo and Redo sit beside Saved in the form's header, on the Build and Logic tabs. Press ⌘Z to undo and ⇧⌘Z to redo (Ctrl+Z and Ctrl+Shift+Z on Windows), whenever you are not typing in a field.\n## What it covers\nQuestions and their options, pages, and logic rules: adding, changing, moving, duplicating and deleting them. A run of typing in one field is one step. The theme, settings and publishing are not part of it.\n## How far back\nThe last 40 steps on each form. A new change after an undo clears what could be redone.\n## Working together\nUndo takes back your own latest change. If someone else has changed the form since, Undo says so rather than throw their edit away.\n> A deleted question comes back with its logic rules, and answers it already had stay attached.",
        "updated": "2026-10-15"
      },
      {
        "id": "field-types",
        "title": "Field types",
        "summary": "What each field collects and when to reach for it.",
        "body": "The library groups fields by what they collect.\n- Text: short text for a line, long text for a paragraph, and number.\n- Contact: email, name, phone, company, URL and address. These validate their format, so a mistyped address is caught before submission.\n- Time: date and time.\n- Choice: single choice, multiple choice, dropdown, yes/no, and ranking (people put the options in order by dragging, or with the arrow buttons).\n- Rating: stars, an opinion scale, a matrix (rows of statements, each answered on the same columns, such as Poor to Great), and Net Promoter Score (a 0 to 10 scale, scored as NPS in Analytics).\n- Upload: a file, a signature (they draw it with a finger, mouse or pen, and type their full name beside it), or a voice recording they make in the browser.\n- Smart: a hidden field, filled from the link ({plan:logic.hidden}).\n- Content: text, a picture, a YouTube or Vimeo video, or a Meetrao booking page between questions. These are not questions and collect nothing.\n## Options\nChoice fields hold a list of options you edit in place. Press Enter to add the next one. A dropdown with more than about eight options is easier to fill in than a long list of radio buttons. Turn on the “Other” option and people can pick Other and write their own answer.\n## Booking a time\nAdd Booking from the Content group and paste a Meetrao booking link. People pick a time inside the form, and Meetrao makes and keeps the booking. Livoform isn't told whether they booked, so they can carry on without picking a time, and the booking is not part of the response. Links to other booking sites are not accepted.\n## Opinion scales\nSet where the scale starts and ends, and a label for each end. Turn on Net Promoter Score for a 0 to 10 scale.\n## Help text\nEvery field takes optional help text below the question. Use it for the thing people always ask about, such as the format of a reference number, or what you mean by \"budget\".\n## What people see\nDates, times, dropdowns and numbers use Livoform's own controls, the same in every browser. Dates and times are typed the way the person answering writes them, and a calendar or a list of times is there to pick from. Dropdowns can be searched by typing, and everything works from the keyboard. On a phone, the phone's own date and time wheels show instead.\n> Answer rules, such as a number's range or a text's length, are under Required fields and validation.",
        "updated": "2026-10-26"
      },
      {
        "id": "required-fields",
        "title": "Required fields and validation",
        "summary": "Make an answer required, and set rules for what it can be.",
        "body": "Toggle Required on any question and it is marked with an asterisk. Respondents cannot move to the next page, or submit, until it has an answer.\n## Be sparing\nPeople tend to give up on a form where everything is required. Mark the fields you cannot act without (usually a contact address and one or two specifics) and leave the rest optional.\n## What is validated automatically\nEmail, phone, website and number fields check their own format. The message says what to fix, for example \"That address is missing a domain\".\n## Answer rules\nSelect a question to hold its answer to more than being there.\n- Number: the lowest and highest it can be.\n- Short and long text: the fewest and most characters. Short text can also have to match a pattern (a regular expression), with your own message when it does not.\n- Date: the earliest and latest date.\n- Multiple choice: pick at least, and pick at most.\nThe rules are checked in the form, and again when it is sent.\n## Errors on submit\nIf a required field is empty, the form scrolls to the first one and highlights it. On a multi-page form the check runs per page, so nobody reaches the end and discovers a problem three pages back.",
        "updated": "2026-10-26"
      },
      {
        "id": "pages",
        "title": "Pages and page breaks",
        "summary": "Split a long form so it does not read like a tax return.",
        "body": "Add a page break from the library or the insert point. It appears on the canvas as a full-width divider card with the page name, and everything below it until the next break is that page.\n## Naming pages\nName a page and the name shows in the builder's page list, in logic rules and in the respondent's progress indicator. Unnamed pages are numbered.\n## Reordering pages\nThe page list on the right of the canvas can be dragged to reorder whole pages at once, questions and all. Dragging the divider card on the canvas does the same thing.\n## How long is too long\nFive to seven questions per page reads comfortably. If a page needs a scroll on a phone, it is a candidate for splitting.",
        "updated": "2026-09-22"
      },
      {
        "id": "file-uploads",
        "title": "File uploads",
        "summary": "Collect documents, and the limits that apply.",
        "body": "Add a File upload field and respondents get a drop zone they can drag onto or select to browse.\n## Size\nEach file can be up to 20 MB on Free, 150 MB on {core:{plan:core} and }{plan:pro} and 250 MB on Business. The plan of the form's company decides. The limit is shown to the respondent under the drop zone, so nobody wastes time on a file that will be refused.\n## Accepted types\nLeave the accepted list blank to take anything. Otherwise, list extensions such as .pdf .png .docx and the picker filters to those.\n## Files that are always refused\nWhatever the question accepts, people answering cannot upload web pages or scripts: HTML, SVG, XML, JavaScript and similar. They are told “That kind of file can’t be uploaded here. Try a PDF, an image or a document.”\n## Where files go\nUploaded files are attached to the response. Open the response in the inbox to download them. In a CSV or Excel export, each file is a link in its question's column rather than the file itself. A file that was uploaded but never sent with a form can be removed after 7 days.\n> To collect a spoken answer instead of a file, use a Voice recording field. For the rules on logos, photos and question pictures, see Logos and lockups.",
        "updated": "2026-10-26"
      },
      {
        "id": "voice-recording",
        "title": "Voice recordings",
        "summary": "Let people answer out loud, for up to five minutes.",
        "body": "Add a Voice recording field from the Upload group in the library. The people answering press the button, speak, and stop. They can listen back and record again before they send the form.\n## How long\nSelect the question and choose Longest recording: 15 seconds, 30 seconds, 1 minute, 2 minutes, 3 minutes or 5 minutes. A timer shows how long is left, and the recording stops by itself when it reaches the limit.\n## The microphone\nThe browser asks for permission to use the microphone the first time. If it is blocked, or there is no microphone, the question offers to upload an audio file instead, so it can always be answered.\n## Size\nRecordings count as uploads, so the plan's upload size applies: 20 MB on Free, 150 MB on {core:{plan:core} and }{plan:pro} and 250 MB on Business. A five-minute recording is around 3 MB, well inside every plan.\n## Listening to answers\nOpen the response in the inbox and the recording plays right under its question. Download it from the same place. In a CSV or Excel export, each recording is a link.\n## Written out ({plan:ai.transcribe})\nSelect the question and turn on Write out recordings with AI. Each recording is written out after the form is sent, and the text sits beside it: you can search it in the inbox, it is in exports, and AI replies read it. It counts towards your company's responses AI works on.\n## Required and logic\nMark it required and the form will not go on until there is a recording. In logic, a voice question can be checked for whether it was answered.\n> Voice recording is on every plan. Writing recordings out is part of {plan:ai.transcribe}.",
        "updated": "2026-10-26"
      }
    ],
    "group": "Build your form"
  },
  {
    "id": "logic",
    "name": "Logic rules",
    "icon": "git-branch",
    "desc": "Show, hide and skip based on what somebody has already answered.",
    "articles": [
      {
        "id": "logic-basics",
        "title": "How logic rules work",
        "summary": "A rule watches one answer and changes what happens next.",
        "body": "Open the Logic tab and select Add rule. Every rule reads the same way: when a question has a particular answer, do something to a question or a page.\n## The parts\n- When: the question being watched.\n- Is: the answer that triggers the rule.\n- Then: show, hide or skip to.\n- Target: the question or page it applies to.\n## Order\nRules run top to bottom, and the first match wins. Drag a rule up the list to give it priority.\n## Naming\nGive a rule a name, like \"Skip pricing for existing clients\", and the list stays readable six months from now.\n> Logic only works on questions that come before the target. A rule cannot depend on an answer nobody has given yet.",
        "updated": "2026-09-28"
      },
      {
        "id": "logic-skip",
        "title": "Skip to a page",
        "summary": "Send people down a branch and past what does not apply.",
        "body": "Skip rules let one form serve two audiences. Ask which kind of enquiry it is on page one, then skip each answer to the page that fits.\n## Set it up\nCreate a rule with Then set to Skip to, and choose a page as the target. Anyone matching the answer jumps straight there when they select Next.\n## Dead ends\nPages that can only be reached by a skip should end with a skip of their own, or people will fall through into the next branch. The Logic tab flags a page that has no way out.\n## Checking it\nUse Preview and walk each branch. The preview honours every rule, so a wrong turn shows up immediately.",
        "updated": "2026-09-22"
      },
      {
        "id": "logic-show-hide",
        "title": "Show or hide a question",
        "summary": "Conditional questions that appear only when they are relevant.",
        "body": "A show rule keeps a question hidden until its condition is met; a hide rule does the opposite. Use show for follow-ups (\"You said other; what was it?\") and hide for questions that stop applying.\n## Behaviour on the page\nHidden questions are not rendered at all, so they do not leave a gap, and they never count towards required validation while hidden.\n## In the responses\nA question somebody never saw is recorded as blank rather than skipped, and the responses table shows an em dash in that column.\n## Keep it shallow\nTwo levels of conditional depth is usually the limit before a form becomes hard to reason about. Beyond that, a page break and a skip rule is clearer.",
        "updated": "2026-09-28"
      },
      {
        "id": "logic-groups",
        "title": "Groups, comparisons and endings",
        "summary": "“(This and that) or something else”, several endings, hidden options and limited places.",
        "body": "A rule can hold more than one group of conditions. Each group joins its own conditions with AND or OR, and the groups are joined the same way. So “(budget over £20k and a company email) or they asked for a call” is one rule. Select Add a group under a rule's conditions.\n## Comparisons\nThe comparisons follow the question: choice questions offer is, is not, is any of and is none of; numbers offer at least, at most and between; dates offer on, before, after and between; text offers contains, starts with, ends with, email domain and a pattern. A condition can also read a calculation's result.\n## Several endings\nUnder Endings, add a different last screen, say one for people who qualify and one for those who don't, and finish on it with a rule's End with. Each ending can have its own button, or send people straight to a page.\n## Hiding options\nHide options on removes some of a choice question's options when the rule holds, and any it hides are un-picked.\n## Limited places\nIn a choice question's settings, turn on Limit places and type how many people can pick each option: seats, slots or tickets. A full option can't be picked, and the form shows how many places are left.\n> Groups and the new comparisons are on every plan. Several endings, hiding options and limited places are part of {plan:logic.advanced}.",
        "updated": "2026-09-28"
      },
      {
        "id": "logic-map",
        "title": "The logic map and tester",
        "summary": "See every rule at once, catch mistakes, and try your answers.",
        "body": "At the top of the Logic tab, How it flows shows your pages in order, what each rule does to which question, where people can skip to, go back to, and where they can end.\n## Checks\nUnderneath, Livoform lists anything that looks wrong: a rule reading a deleted question, a condition with no value, a jump onto the same page, a jump back that nobody could get out of, a rule that reads an answer given after the question it affects, options all hidden, or an ending no rule leads to.\n## Try it\nSwitch to Try it and pick answers. It runs the same rules the live form runs and shows the pages people see, the ones they skip or see more than once, what is hidden or required, and which ending they reach.",
        "updated": "2026-10-15"
      },
      {
        "id": "logic-jumps",
        "title": "Jump ahead, back, or to the end",
        "summary": "Send people to any page or question, back to an earlier one, or straight to an ending.",
        "body": "A Jump to rule moves people when its conditions match. Pick its target in the rule: a question, the start of a page, or, under Finish now, the thank-you screen or one of your endings.\n## Ahead\nA jump ahead skips everything between. Questions it skips are never required.\n## Back\nA jump back sends people round again from the page holding the rule's last question, so they can change that answer: “Not sure? Go back to the brief.” If the answer stays the same, they go round at most five times, and then the form moves on. The logic map warns about a jump back nobody could get out of.\n## Finish now\nA jump to an ending sends the form there and then, once the page with the rule's question is done. Finishing on the usual thank-you screen is on every plan; on one of several endings, on {plan:logic.advanced}.\n## Back button\nBack retraces the pages people actually saw, jumps included.",
        "updated": "2026-10-15"
      },
      {
        "id": "logic-ai",
        "title": "AI in your logic",
        "summary": "Describe a rule in plain words, let the AI decide, or pull facts out of answers.",
        "body": "## Describe a rule\nAt the top of the Logic tab, say what should happen in your own words, for example “if the budget is over £20k and they found us on Instagram, skip to the call page”. The AI writes the rules against your questions, and you add the ones you want. Nothing is saved until you do. On every plan{core: but {plan:core}, which has no AI}.\n## AI decides\nA condition can ask the AI a yes-or-no question about an answer, such as “does this mention a deadline?” or “does this sound unhappy?”. The form asks when that answer's page is finished. Choose what to assume until it answers: if the AI can't answer, or your checks run out, the form goes on with that.\n## Pull a fact into a hidden field\nIn a hidden field's settings, turn on Fill it in with AI, pick the answer it reads and say what to pull out, for example “their budget in pounds, as a number”. The value is saved with the response and can drive rules and calculations.\n## A follow-up question\nSelect a written question and turn on AI follow-up question. When an answer is vague, the AI asks one short question about it before people move on, and they can always skip it. Say what to dig into if you like: the budget, the timeline, or what they tried before.\n## The allowance\nEach response that goes through AI logic counts once towards your company's responses AI works on, however many checks it needs, and the same response is never counted twice. Settings → Plan shows how many are left. Once they run out, AI credits keep it going, 1 credit a response.\n## Limits\nAI on a live form makes at most 300 checks an hour for each form, and 30 from any one device. Past that, the form carries on without them.\n> Describing a rule is on every plan{core: but {plan:core}}. AI decisions, facts and follow-up questions are part of {plan:logic.ai}.",
        "updated": "2026-10-26"
      }
    ],
    "group": "Build your form"
  },
  {
    "id": "ai",
    "name": "Building with AI",
    "icon": "sparkles",
    "desc": "Livoform AI writes a form from a description. Where it is available, and what it costs.",
    "articles": [
      {
        "id": "ai-what",
        "title": "What Livoform AI does",
        "summary": "It sits in the corner of every screen, reads the page you have open, acts on it, and builds forms.",
        "body": "Livoform AI is in the corner of every screen in the app. The launcher shows its mark, its name and a hint for the page you are on, such as “Ask about these responses” or “Ask or change a setting”. Select it to open a small chat; press Escape to close it.\n## It reads the page you have open\nAsk about what is in front of you: these responses, this form's settings, these numbers. It sees what is on screen and answers about it.\n## It can act on the page\nAsk it to do something the page offers, and it does it.\n- In the inbox: filter, search, open a response, mark it read or unread, set its status, tag it, export.\n- In a form's settings: open a section, close or reopen the form, change notifications, who can answer, the thank-you screen or the title.\n- In analytics: change the date range, export.\n- Anywhere: go to another page, or to one of a form's tabs.\nViews, filters, exports and moving between pages happen straight away. Anything that changes your data waits for you to press Confirm.\n## It builds forms\nDescribe a form and it drafts the questions: fields of the right type, in a sensible order. It can use more of the builder too: matrix, ranking and NPS questions, hidden fields with a key, text, pictures with captions and YouTube or Vimeo videos, logic that jumps ahead or to one of several endings, scoring with points and calculations, and quizzes with right answers and a pass mark. Anything your company's plan does not include is left out of the draft.\n- On {plans:ai.brief}, it can build from a brief you paste, a document you upload or one of your existing forms.\n- It rewrites the copy on a form you have already built, writes logic from a description, and suggests a theme.\n## Across your forms\nAsk a question about all your forms at once. It reads up to 10 forms' counts and samples, nothing personal, and uses one AI edit.\n## Any language\nWrite to it in any language and it answers in yours. It remembers the last 20 messages of a chat, and can tell you plan prices and credit packs.\n## You decide what stays\nEverything it builds lands on the canvas as an ordinary draft, and you can edit it, delete parts of it or publish it like any form you built yourself.\n## What it sends\nLivoform AI runs on Google's Gemini. It sends your message, the form and what is on the page you have open, which can include respondents' names, email addresses, phone numbers and answers.\n> {core:{plan:core} has no AI, so Livoform AI is not there in a {plan:core} company. }What is free and what uses your allowance is in AI allowance and credits.",
        "updated": "2026-10-26",
        "related": [
          "ai-credits",
          "ai-live-forms",
          "ai-access"
        ]
      },
      {
        "id": "ai-access",
        "title": "Why can I not see Livoform AI?",
        "summary": "It is on for every account{core: on every plan but {plan:core}}, unless it has been paused or turned off for yours.",
        "body": "Livoform AI is on for every account, on every plan{core: but {plan:core}, which has no AI}. Its launcher floats in the corner of every screen in the app. There is no AI tab or menu entry: select the launcher to open it.{core:\n## In a {plan:core} company\n{plan:core} has no AI at all, so the launcher and every AI control are hidden while a {plan:core} company is open, and nothing it collects is sent to an AI model. Switch to another company, or move this one to {plan:ai.reply}, to use it.}\n## If you cannot see it\nA Livoform administrator can turn it off for one account, for example after misuse. When it is off, nothing about it appears in the app. Write to support if you think that has happened by mistake.\n## If it is paused\nOccasionally the whole feature is paused across the platform, for maintenance or a model change. When the pause lifts, it comes back for everyone, with the allowance and credits you had left.",
        "updated": "2026-10-26"
      },
      {
        "id": "ai-live-forms",
        "title": "Livoform AI on your live forms",
        "summary": "Let the people answering ask what a question means. {plan:forms.helper}, and off until you turn it on.",
        "body": "Open a form's Settings → AI and turn on Let people ask Livoform AI. A button appears in the corner of the live form.\n## What people can ask\nWhat a question means, or what happens after they send the form. It answers from your form's own words. It never answers the questions for them, and for anything else it points them to you.\n## What it costs\nEach question it answers uses one of your company's responses AI works on. Once they run out, AI credits keep it going. When both are used up, people are told help is not available right now, and the form itself works as usual.\n## Limits\nEach form takes at most 300 questions an hour, and 20 an hour from any one device. Past that, people are asked to try again in a few minutes.\n## What it sends\nLivoform AI runs on Google's Gemini. It sends the person's question and the form.\n> Livoform AI on your form is part of {plan:forms.helper}.",
        "related": [
          "ai-what",
          "ai-credits",
          "ai-replies-allowance"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "ai-credits",
        "title": "AI allowance and credits",
        "summary": "What each plan includes a month, and what credits cover once it runs out.",
        "body": "Every company has a monthly AI allowance, shared by everyone in it. It refills on the first of each month.\n## The allowance each month\n- New forms built by AI: {ai:free.builds} on Free, {ai:pro.builds} on {plan:pro}, {ai:business.builds} on Business.\n- AI edits to questions, logic and themes: {ai:free.edits} on Free, {ai:pro.edits} on {plan:pro}, {ai:business.edits} on Business.\n- Responses AI works on (replies, AI logic and pulled facts): {ai:pro.responses} on {plan:pro}, {ai:business.responses} on Business.\n- AI insights reports: {ai:pro.reports} on {plan:pro}, {ai:business.reports} on Business.\n{core:{plan:core} has no AI at all, so it has no allowance and no use for credits.\n}On Free and {plan:pro} the company has its allowance once, however many members it has. On Business each seat adds its allowance to one pool, so a Business company of three has 600 builds a month for whoever needs them.\n## What is free\nChatting with Livoform AI, and asking it about Livoform or about the page you have open, never counts. When it proposes a change on the page, that uses one AI edit. A question across your forms uses one AI edit too.\n## AI credits\nOnce a month's allowance is used, AI credits keep things going. A form build is 2 credits, an edit 1, a response AI works on 1 and an insights report 3. Packs are $5 for 100, $20 for 420 and $50 for 1,050, bought under Settings → Plan by the company's owner or an admin. Credits belong to the company, are only used after the allowance, and last 12 months. Free companies can use them for builds and edits.\n## Working from a brief\nOn {plans:ai.brief}, Livoform AI can also build from a pasted brief, an uploaded document or one of your existing forms.",
        "updated": "2026-10-26",
        "related": [
          "ai-what",
          "seats",
          "plans-overview"
        ]
      }
    ],
    "group": "Build your form"
  },
  {
    "id": "theme",
    "name": "Themes and branding",
    "icon": "palette",
    "desc": "Make the form look like your own, with your colours, type and logo.",
    "articles": [
      {
        "id": "pick-theme",
        "title": "Pick a theme",
        "summary": "Ten presets, and what changes when you choose one.",
        "body": "The Design tab opens on the theme presets. Each one sets the background, the card surface, the accent used by buttons and selected states, and the type pairing. Selecting a preset updates the live preview beside it straight away.\n## Starting from a preset\nYou can change anything after picking a preset. Change one colour and the preset becomes \"Custom\", keeping the rest of its choices.\n## Matching a brand\nIf you have brand colours, set the accent first and the background second. A dark background needs a lighter accent than the same brand would use on white. The preview shows the contrast as you go.",
        "updated": "2026-09-28"
      },
      {
        "id": "colours-type",
        "title": "Colours, type and layout",
        "summary": "The individual controls behind a theme.",
        "body": "## Colours\nFour colours make up a theme: page background, card surface, accent and text. Each has a swatch row of suggestions, a picker and a hex field. Error colouring is recalculated for you so a dark theme stays legible.\n## Type\nPick a font for the form from the picker. Serif families suit long-form applications; the sans families suit short enquiries. Livoform does not offer monospace faces.\n## Layout\nChoose classic, where every question is on one page, or conversational, where questions arrive one at a time with a sticky submit. Conversational suits phones and short forms; classic suits anything somebody needs to review before sending.\n## Your own font and CSS ({plan:design.fonts})\nOn {plans:design.fonts}, upload your brand's font file under Type, and add your own CSS in the CSS section of Design. The CSS applies only inside the form, so it cannot change anything else on the page.\n## What CSS can load\nurl() in your CSS can only load files uploaded to Livoform and Google Fonts (fonts.googleapis.com and fonts.gstatic.com). Anything else is not loaded.",
        "updated": "2026-10-26"
      },
      {
        "id": "logos",
        "title": "Logos and lockups",
        "summary": "Add your mark, and see which one shows when you have several.",
        "body": "Upload a logo in Design and it appears above the form title. A second logo creates a lockup: two marks side by side, separated by a hairline. Use it for a collaboration or a client project.\n## Order\nDrag the logo rows to reorder them. The first is yours; anything after it sits to the right.\n## Which logo appears\nA form published under a company uses that company's logo unless you override it here. A form published as yourself uses whatever you upload on the form itself.\n## Sizing\nLogos are scaled to a fixed height, so supply artwork with transparent padding trimmed off or it will look smaller than the others in the lockup.\n## Which pictures work\nLogos, your photo and pictures in a form must be PNG, JPEG, WebP, GIF, AVIF or SVG, under 5 MB.",
        "updated": "2026-10-26"
      }
    ],
    "group": "Build your form"
  },
  {
    "id": "share",
    "name": "Sharing and embedding",
    "icon": "share-2",
    "desc": "Links, embeds and QR codes: the ways to put a form in front of people.",
    "articles": [
      {
        "id": "share-link",
        "title": "Share a link",
        "summary": "Where the public URL comes from and how to change it.",
        "body": "Open Share from the builder header. The modal shows the form's public link, ready to copy.\n## What the link looks like\nBy default it is livoform.com/f/your-form. If you have claimed a handle, for yourself or for the company the form is published under, the link becomes livoform.com/your-handle/your-form.\n## The slug\nThe last part of the link comes from the form name and can be edited in form settings. Changing it breaks the old link, so change it before you send the link to anyone.\n> The Share modal has no link on/off switch. To stop answers, close or unpublish the form.",
        "updated": "2026-09-28"
      },
      {
        "id": "embed",
        "title": "Embed a form",
        "summary": "Three ways to put a form inside your own site.",
        "body": "The Share modal's Embed tab gives you a snippet to paste into your site's HTML. Three modes:\n- Inline puts the form in the flow of the page, in an iframe that fills its container.\n- Popup adds a button that opens the form over your page.\n- Full screen takes over the window when triggered.\n## Height\nInline embeds are 720 pixels tall by default. Change the height in the snippet, or let a long form scroll inside its frame.\n## Styling\nThe embedded form uses its own theme, not your site's CSS. Match them by setting the form background to the same colour as the section it sits in.",
        "updated": "2026-09-22"
      },
      {
        "id": "qr-code",
        "title": "QR codes",
        "summary": "For print, packaging, events and anywhere there is no link to click.",
        "body": "Every published form has a QR code, generated from its public link, in the Share modal. Download it as a PNG and place it on a poster, a table card, an invoice or a package insert.\n## Print size\nPrint it at 2 cm square or larger for a code people scan from arm's length; larger again for a poster read from across a room.\n## If the link changes\nThe code encodes the current URL. Claiming a handle or changing the slug changes that URL, so download a fresh code afterwards and reprint.",
        "updated": "2026-09-22"
      },
      {
        "id": "form-password",
        "title": "Password-protect a form",
        "summary": "Only people with the password can open it, and wrong guesses are limited.",
        "body": "Open the form's Settings → Security and turn on Password protection. Type a password of at least four characters and choose Set password. People are asked for it before the first question.\n## How long it stays open\nOnce someone has typed the password, the form stays open in that browser for 12 hours. Changing the password ends that for everyone, and they need the new one.\n## Wrong guesses\nEach device can try 10 times in 15 minutes, and each form takes 200 tries an hour. Past that, people see “Too many tries. Wait a few minutes, then try again.”\n## Passwords set before 26 October 2026\nLivoform now keeps form passwords more securely, so passwords set before 26 October 2026 stopped working. Settings → Security shows a note on each form that needs one. Until you set it again, people who open the form see “This form is closed for now: its owner needs to set its password again.” Set it again and the form opens as before.\n## Removing it\nTurn Password protection off and anyone with the link can open the form.\n> A form with a password cannot be filled in by AI agents.",
        "related": [
          "publish-share",
          "cannot-open",
          "share-link"
        ],
        "updated": "2026-10-26"
      }
    ],
    "group": "Share it and collect answers"
  },
  {
    "id": "responses",
    "name": "Responses and exports",
    "icon": "inbox",
    "desc": "Reading, filtering, exporting and acting on what comes back.",
    "articles": [
      {
        "id": "read-responses",
        "title": "Read your responses",
        "summary": "The inbox, the table and the detail drawer.",
        "body": "The Responses tab lists everything the form has collected, newest first. Each row shows the time, the first couple of answers and a status badge.\n## The drawer\nSelect a row to open the full response beside the list. It shows every question and answer in order, any uploaded files, and the time taken.\n## Working through them as a team\nIn the drawer, Assigned to gives a response to anyone who can see the form, and they are told. Filter the inbox for Assigned to me, or Not assigned. Comments under each response are for the team; type @ to mention someone.\n## Search by meaning ({plan:ai.insights})\nTurn on Search responses by meaning in a form's AI insights, then choose By meaning beside the search box. Describe what you are after, like “wants a refund”, and the responses that mean it come first, whatever words people used. Contact details are never sent to be indexed.\n## Statuses\nEvery response arrives New, and opening it makes it Read. Your company can add its own stages, like Waiting on them or Done, and rename or colour any of them: choose Change statuses… in the status filter (owners and admins). Set a response's status in its drawer, or several at once from the selection bar. Taking a status away moves its responses to one you pick.\n## Saved views\nSet the filters you use often, then choose Saved views → Save these filters and give them a name. Pick the view to put those filters back. Views are your own.\n## Filtering\nFilter by completion (all, complete or partial) and search across answers. The counts above the table update with the filter, so you always know what you are looking at.\n## Marking as reviewed\nMark a response reviewed once you have acted on it. Reviewed rows drop their badge but stay in the list.",
        "updated": "2026-09-28"
      },
      {
        "id": "partials",
        "title": "Partial responses",
        "summary": "People who started and stopped, and what you can do about it.",
        "body": "A partial response is one where somebody answered at least one question and left without submitting. Livoform keeps them, badged as partial with the number of questions answered.\n## Where they show up\nPartials are left out of the Completed count and the completion rate, so those numbers only count finished responses. Use the All / Complete / Partial control to see them.\n## Resuming\nEach partial has a resume link in its drawer. Send it to the respondent and they pick up where they stopped, with their answers still there.\n## Save and finish later\nPeople can email the link to themselves with Save and finish later. The address they type is used only for that link and its one reminder. Each form sends at most 100 of these links an hour, and one response can ask for its link once every 2 minutes. When they come back and send the form, it goes through the same spam check as any other.\n## Reminders ({plan:forms.reminders})\nIn Settings → Responses, turn on Remind people who stop partway. Anyone who gave an email address and did not finish gets one email with their link back, after the wait you pick. Nobody is reminded twice. Say on your form that you may remind people.\n## Daily limits\nThese emails count towards the daily limits on emails to the people who answer. See Send a confirmation to the respondent.\n## What partials tell you\nA cluster of partials that all stop at the same question usually means that question is the problem. It may be too personal, too vague or too much work.\n> Partial responses are kept on every plan, Free included.",
        "updated": "2026-10-26"
      },
      {
        "id": "export-responses",
        "title": "Export to CSV, Excel, JSON or PDF",
        "summary": "Get the data out for a spreadsheet, a script or a printer.",
        "body": "Choose Export CSV or Export Excel above the responses table, or open More downloads for JSON or PDFs. The file downloads straight away.\n## Google Sheets\nGoogle Sheets comes first in the export bar. Once a form has a synced sheet, it says Open in Google Sheets and opens it; until then it takes you to Connections to set one up. See Keep a Google Sheet up to date.\n## What is in it\nOne row per response, one column per question, in canvas order, plus the submitted time and the completion status. Uploaded files appear as links.\n## Filters carry over\nThe export respects whatever filter is applied. Filter to complete responses from this month and that is exactly what you get.\n## Selected rows only\nIf you have selected rows with the checkboxes, the export offers those rows on their own.\n## JSON\nEach response as the API returns it: every answer with its question's id and key, the respondent, calculations and payment. Scripts written for the API read the file too.\n## PDFs\nPDFs in a zip gives one file per response; One PDF puts them all in one document, each from a new page. Up to 500 responses at a time. Answers in any language come out right, Arabic, Hindi and Japanese included. One response is also a PDF from its own page.\n## Which plan\nCSV, JSON and PDFs are on every plan. Excel, Google Sheets, and having a copy of every response emailed to you, are on {plans:exports.xlsx}.\n## Extra columns\nForms with calculations get a column for each result, and forms that take payment get a Payment column with the amount and whether it was paid.",
        "updated": "2026-10-26"
      },
      {
        "id": "analytics",
        "title": "Analytics",
        "summary": "Views, starts, completions, where people drop off, and what each question's answers add up to.",
        "body": "Open a form's Analytics tab, or Analytics for all your forms. Pick the last 7, 30 or 90 days, or your own dates. Each figure is compared with the same length of time just before it.\n## What it shows\n- Responses over time.\n- The completion funnel: how many opened the form, started it and finished it.\n- Question drop-off: the question people stopped at.\n- Each question's answers summed up: choices counted, ratings averaged, NPS worked out.\nEverything is counted from what is stored. Answers sent from the builder's preview are you testing, and count nowhere.\n## Where people come from ({plan:analytics.full})\nOn {plans:analytics.full}, see where people came from, their campaigns (from utm_campaign in the link) and their devices.\n## Exporting\nExport the figures as CSV, or as Excel on {plans:exports.xlsx}.\n## AI insights ({plan:ai.insights})\nForms with AI replies also get an AI insights section. See AI insights on your responses.\n> Views, starts, completions and drop-off are on every plan.",
        "related": [
          "partials",
          "ai-insights",
          "notify-summaries"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "bulk-actions",
        "title": "Bulk actions",
        "summary": "Do the same thing to twenty responses at once.",
        "body": "Select rows with their checkboxes and a dark action bar appears at the bottom of the screen with the count and the available actions.\n- Mark reviewed clears the badge on every selected row.\n- Export writes just the selection to a file.\n- Delete moves them to Recently deleted, under the table, and the confirmation says how many. Restore them from there for 30 days; after that they are erased for good.\n## Selecting everything\nThe checkbox in the table header selects everything matching the current filter, not just the rows on screen. The action bar tells you which it is.",
        "updated": "2026-09-22"
      }
    ],
    "group": "Share it and collect answers"
  },
  {
    "id": "notify",
    "name": "Notifications and routing",
    "icon": "bell",
    "desc": "Emails to you when a response arrives, and emails to them when it sends.",
    "articles": [
      {
        "id": "notify-self",
        "title": "Get an email for every response",
        "summary": "The owner notification, and how to make it useful.",
        "body": "Notifications are set per form, in Settings → Notifications. Under Tell me about a response, choose where the alert goes: your own address by default, or any other. Separate several addresses with a comma.\n## Subject and body\nBoth are editable and both accept variables: the form name, the submission time, and any question's answer. A subject like \"New enquiry from {{name}}\" is far easier to triage in a mailbox than \"You have a new response\".\n## Turning it off\nA busy form can produce more email than anyone wants. Switch the alert off and read the inbox instead; nothing is lost either way.\n## For every form at once\nYour own Settings → Notifications → Email me about sets the same for every form, or for one of them. A form's own choices win over these. See Daily summaries and the bell.",
        "updated": "2026-10-26"
      },
      {
        "id": "push-notifications",
        "title": "Push notifications on your phone",
        "summary": "New responses and mentions (and approvals, on Business), even when Livoform isn't open.",
        "body": "Open Settings → Notifications → Push notifications and switch on This device. Your browser asks whether Livoform may send notifications; say yes. Do it on each phone and computer you want them on.\n## What arrives\n- New responses, one notification per form until you look, however busy it gets\n- Someone @mentions you, replies to you, or gives you a response\n- On Business: a form waits for your approval, or yours was approved or sent back\n\nSwitch any of the three off underneath. The bell in Livoform still gets everything.\n## Your devices\nEvery device signed up is listed, with when it last got a notification. Remove one there, or send a test to all of them.\n## On iPhone and iPad\nAdd Livoform to your Home Screen first (Share → Add to Home Screen), open it from there, then switch push on.",
        "updated": "2026-10-17"
      },
      {
        "id": "notify-summaries",
        "title": "Daily summaries and the bell",
        "summary": "One email a day or a week instead of one per response, and what reaches the bell.",
        "body": "Open Settings → Notifications. Email me about works for every form, or for one of them; a form's own choices win over these.\n## By email\n- New response: an email whenever someone submits.\n- Daily summary: one email at 8am with yesterday's responses.\n- Weekly report: completion rate and drop-off, every Monday at 8am.\nTimes follow the time zone in Settings → Account. Nobody is sent an email that would only say nothing happened.\n## In the app\nThe bell collects sharing, comments and @mentions, responses to your forms and to forms shared with you, form changes, and security notices. Switch any of them off under In the app. Livoform announcements and anything about your account's standing always arrive.\n## Replies and mentions you missed\nTurn on Email replies and mentions I have not seen, and a reply or @mention still unread ten minutes later comes by email once.\n## Browser alerts\nBrowser alerts on this device show a system notification when something arrives while Livoform is open in the background. For alerts when it is closed, see Push notifications on your phone.",
        "related": [
          "notify-self",
          "push-notifications",
          "analytics"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "notify-routing",
        "title": "Route by answer",
        "summary": "Send different responses to different people.",
        "body": "In a form's Settings → Notifications, under Send some responses elsewhere, add a routing rule: when a question has a particular answer, send the alert to a particular address instead.\n## First match wins\nRules are evaluated top to bottom and the first match decides where the email goes. Order them from most specific to least.\n## A worked example\nA support form asks \"What is this about?\" with options for billing, technical and something else. Three rules send each to the right inbox, and anything that matches nothing falls back to the default address.\n> Routing changes who is emailed. It does not change who can read the responses in Livoform. The collaborator roles decide that.",
        "updated": "2026-10-26"
      },
      {
        "id": "notify-respondent",
        "title": "Send a confirmation to the respondent",
        "summary": "The receipt people expect after filling something in.",
        "body": "In a form's Settings → Notifications, under Reply to the person who answered, turn on Send a confirmation. It needs an email question on the form.\n## Which address it goes to\nEvery email to the people who answer goes only to the address typed into the form's own email question: the confirmation, an AI reply, quiz results, and the resume link and reminder for a partial response. An address typed for Save and finish later is used only for that link and its one reminder.\n## What to write\nKeep it short: confirm what they sent, say what happens next and by when. A confirmation that says nothing but \"thank you\" generates a follow-up email asking whether it arrived.\n## Replies go to\nSet a Replies go to address so replies reach someone who will read them.\n## Including their answers\nTurn on Include their answers to add a plain summary of what they sent. Useful for applications and quotes, unnecessary for a two-question enquiry.\n## Daily limits\n- Any one address gets at most 5 emails a day from forms across all of Livoform.\n- An account's forms together send at most {mails:free} a day on Free, {core:{mails:core} on {plan:core}, }{mails:pro} on {plan:pro} and {mails:business} on Business.\nPast a limit, the email is skipped and the email log says “Skipped: the daily limit on emails to respondents was reached.” The response is still saved as usual.\n## The email log\nEverything Livoform sends on your behalf is recorded in the form's Settings → Email log, with the recipient, the subject and the time.\n## Their receipt\nEvery confirmation has a Keep a copy button. It opens their receipt: what they sent, when, and a reference number, in your form's look, ready to print or save as a PDF. Hidden fields are never shown on it. When the form allows editing after submit, the email also links to Change your answers.",
        "updated": "2026-10-26"
      }
    ],
    "group": "Share it and collect answers"
  },
  {
    "id": "companies",
    "name": "Companies and people",
    "icon": "users",
    "desc": "Companies, members and guests, roles, and which company a form belongs to.",
    "articles": [
      {
        "id": "add-company",
        "title": "Companies and switching between them",
        "summary": "Separate workspaces, each with its own forms, members and plan. Make as many as you like.",
        "body": "A company is a workspace: its own forms, responses, brand, members and plan. Everyone starts with a personal company in their own name. Make another when you work for something that is not just you: a studio, a client, a side business.\n## Creating one\nOpen the company menu beside the Livoform logo and choose Create a company. Give it a name; add its logos, a handle and brand colours in Settings → Company. You can have as many companies as you like, on any plan.\n## Switching\nThe same menu lists every company you own or are a member of, with your role and its plan. Pick one and the whole app follows: forms, responses, analytics and settings are that company's.\n## Two logos\nA company has a full logo and a square one. The full logo (your wordmark, or the symbol with the name) sits above the form title and in emails. The square logo (just the symbol) is the browser tab icon on your forms and marks the company around Livoform. Until you add a square one, the full logo is shrunk to fit.\n## Plans\nEach company has its own plan. Upgrading one does not touch the others. See Free, {core:{plan:core}, }{plan:pro} and Business.\n## Deleting one\nThe owner can delete a company from Settings → Company. Its members lose access and its forms go back to the owner's personal company. Nothing is deleted. A company on a paid plan is cancelled first.",
        "updated": "2026-09-30",
        "related": [
          "publish-under",
          "team",
          "claim-handle"
        ]
      },
      {
        "id": "members-guests",
        "title": "Members or guests?",
        "summary": "Who to add to the company, and who to invite to a single form.",
        "body": "There are two ways to let someone work with you, and on Business they cost differently.\n## Members\nA member belongs to the company. They see every form in it, as Admin, Editor or Viewer, and new forms appear for them without an invitation. Add them in Settings → Members. On Free{core:, {plan:core}} and {plan:pro}, members are free and unlimited: {core:{plan:core} and {plan:pro} are each|{plan:pro} is} one price for the whole company. On Business each member is a seat.\n## Guests\nA guest is invited to one form, from Collaborators in the form’s actions menu, as Editor, Commenter or Viewer. They see that form and nothing else in the company. Guests are never a seat: three on each form on Free, unlimited on {plans:collaborators}.\n## Which to choose\n- Colleagues who work on most of your forms: members.\n- A client reviewing the wording of one form: a guest, as Commenter.\n- A freelancer helping on one project: a guest, as Editor.\n- Someone who only needs the results of one form: a guest, as Viewer.\n## Changing your mind\nRemove a guest and add them as a member, or the other way round. Their comments and changes stay.",
        "related": [
          "team",
          "invite",
          "seats"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "team",
        "title": "Members of a company",
        "summary": "People who work on every form in a company, as Admin, Editor or Viewer.",
        "body": "Settings → Members, with the company open. Add people by email address, as many as you like, on any plan. They join as soon as they sign in with that address, and the company appears in their company menu.\n- Admin: every form, plus the members, the plan and billing, approvals and the controls.\n- Editor: edits every form and reads its responses.\n- Viewer: reads every form and its responses.\n## Seats\nOn Free{core:, {plan:core}} and {plan:pro}, members are free: {core:{plan:core} and {plan:pro} are each|{plan:pro} is} one price for the whole company. On Business every member is a seat, and the bill follows as people join and leave.\n## Leaving\nAnyone can leave a company from Settings → Members. The owner and admins can remove people.\n## Guests\nInviting someone to a single form still works, from Collaborators in the form’s actions menu. See Members or guests? Guests are never a seat: three a form on Free, unlimited on {plans:collaborators}.",
        "updated": "2026-10-26",
        "related": [
          "members-guests",
          "roles",
          "seats"
        ]
      },
      {
        "id": "invite",
        "title": "Invite someone to a form",
        "summary": "Add a collaborator, and what happens on their side.",
        "body": "Open Collaborators from the form actions menu. Enter an email address, choose a role and send the invitation.\n## Pending invitations\nAn invitation that has not been accepted sits in the pending list, where you can resend or revoke it. Accepting it adds the person to that form, not to your whole account.\n## Access is per form\nCollaboration is scoped to a single form. Somebody who edits your enquiry form has no access to anything else you have built until you invite them to that too.\n## Removing\nRemove a collaborator and they lose access immediately. Anything they wrote stays.\n## How many people\nOn Free, three guests can work on each form besides your company's members. On {plans:collaborators} there is no limit. Members of your company work on every one of its forms without being invited to each. See Members of a company.",
        "updated": "2026-09-29",
        "related": [
          "members-guests",
          "roles",
          "comments-activity"
        ]
      },
      {
        "id": "roles",
        "title": "What each role can do",
        "summary": "Editor, Commenter and Viewer, spelled out.",
        "body": "- Editor can change the form (questions, logic, theme and settings), publish it, and read its responses from their own account.\n- Commenter can read the form and leave comments on questions, but cannot change anything.\n- Viewer can see the form and its responses, and nothing else.\n## Choosing\nEditor is for the person building alongside you. Commenter suits a client reviewing wording before launch. Viewer suits somebody who only needs the results.\n> Editors can read responses. If a form collects anything sensitive, keep that in mind before giving someone the role.",
        "updated": "2026-09-28"
      },
      {
        "id": "comments-activity",
        "title": "Comments and activity",
        "summary": "Discuss a question where it is, and see what changed.",
        "body": "## Comments\nLeave a comment on any question card and it stays attached to that question. Open comments show a count in the builder header, so a review pass is visible without hunting. Resolve a comment when it has been dealt with.\n## Comments on a response\nOpen a response and comment under it to talk it over with your team. Type @ to mention someone who can see the form; they are told, with a link straight to the response. Comments go when the response is deleted. The team note above them is one shared note that anyone who can edit may change.\n## Activity\nThe Activity tab records what happened to the form and when: published, unpublished, questions added or removed, collaborators invited, theme changed. It is per form and cannot be edited.",
        "updated": "2026-09-22"
      },
      {
        "id": "publish-under",
        "title": "Move a form to another company",
        "summary": "Every form belongs to you or to one of your companies. Moving it changes its link, its brand and its plan.",
        "body": "Every form belongs to one company: your personal one, in your own name, or another company you are part of. Its link, logo, brand and plan all come from that company.\n## Moving a form\nOpen the form, then Settings → General → Owner and links, and pick a company under Published under. The same picker is in Design → Branding. It shows when you made the form and belong to at least one company.\n## What changes\n- The link moves to the new company's handle, like livoform.com/studio/intake. Send the new link to anyone who has the old one.\n- The form takes the new company's logo and brand.\n- The form uses the new company's plan. Moving it into a Free company turns off the paid features it used, and moving it into a paid company turns on the ones its plan includes.\n- The new company's members can work on it.\n## Responses\nResponses move with the form. Nothing is lost or copied.",
        "updated": "2026-09-30",
        "related": [
          "add-company",
          "claim-handle",
          "custom-domain"
        ]
      },
      {
        "id": "claim-handle",
        "title": "Claim your Livoform link",
        "summary": "Turn livoform.com/f/enquiry into livoform.com/your-name/enquiry.",
        "body": "Every company can claim a handle, including your personal one. Open Settings → Company with that company open and choose a handle.\n## What changes\nEvery form in that company moves to livoform.com/handle/form-name. Forms in your other companies use their own handles.\n## Rules\nHandles are unique across Livoform, so two companies can never share one. Letters, numbers and hyphens only.\n## Releasing it\nRelease a handle and the company's links fall back to livoform.com/f/form-name. The handle becomes available to somebody else, so release one only when you are sure.\n## Your own domain ({plan:domains})\nOn {plans:domains} you can put a company's forms on a domain of its own, like forms.acme.com, as well as its livoform.com link. See Use your own domain.",
        "updated": "2026-09-30",
        "related": [
          "publish-under",
          "custom-domain",
          "share-link"
        ]
      }
    ],
    "group": "Work as a team"
  },
  {
    "id": "business",
    "name": "Teams and controls",
    "icon": "building-2",
    "desc": "On Business: approvals, the audit log, retention and single sign-on.",
    "articles": [
      {
        "id": "approvals",
        "title": "Approvals before publishing",
        "summary": "Editors ask; you or an Admin approve, and approving publishes.",
        "body": "Turn it on in Settings → Members. From then on, anyone who is not the owner or an Admin sees Ask for approval where Publish was, with room for a note.\nYou and your Admins hear about each request, and the form's Publish dialog shows Approve and publish or Send back. Sending it back tells the person why.",
        "updated": "2026-09-29"
      },
      {
        "id": "audit-retention",
        "title": "Audit log and data retention",
        "summary": "Who did what, and responses that erase themselves when they are old enough.",
        "body": "## Audit log\nSettings → Controls lists publishing, approvals, team changes, API keys, sign-in rules and retention: who did what, and when. Entries are kept for a year.\n## Data retention\nChoose how long responses are kept: 30 days to two years, or until you delete them. Older responses, and the files uploaded with them, are erased every hour. It cannot be undone, so export first if you need a copy.",
        "updated": "2026-09-28"
      },
      {
        "id": "sso",
        "title": "Single sign-on for your domain",
        "summary": "Everyone at your company signs in with Google.",
        "body": "Settings → Controls → Single sign-on. Enter your company's email domain and add the TXT record shown where its DNS is managed, then check.\nOnce the domain is verified, turn on Require. Anyone with an address at that domain then signs in with Google; the password form turns them away. Livoform checks the email domain, not membership of your Google Workspace, and turning on Require does not sign out anyone already signed in.\n> Sign in once with Google yourself before requiring it, so you are not locked out.",
        "updated": "2026-10-17"
      },
      {
        "id": "dpa-support",
        "title": "DPA and priority support",
        "summary": "The paperwork, and getting a person quickly.",
        "body": "The data processing agreement is at livoform.com/dpa and is included with Business. If you need a countersigned copy, ask support.\nContact support from Settings → Controls. Business messages go to the top of the queue and are answered within one business day.",
        "updated": "2026-09-28"
      }
    ],
    "group": "Work as a team"
  },
  {
    "id": "plans",
    "name": "Plans and billing",
    "icon": "credit-card",
    "desc": "Free, {core:{plan:core}, }{plan:pro} and Business, seats on Business, upgrading and switching, auto-renew, cancelling and receipts.",
    "articles": [
      {
        "id": "plans-overview",
        "title": "Free, {core:{plan:core}, }{plan:pro} and Business",
        "summary": "What each plan includes, what a seat on Business is, and how a form decides which features it has.",
        "body": "Livoform has {core:four|three} plans. Free is the whole form builder, with no time limit; {core:{plan:core}, }{plan:pro} and Business add to it. Plans belong to a company. {core:{plan:core} and {plan:pro} are each|{plan:pro} is} one price for the whole company; Business is per seat.\n## Free: $0\nUnlimited forms, responses and members, every question type, pages and logic, themes, your own livoform.com link, embedding, the API and AI assistants, notifications and confirmation emails, partial responses, drop-off by question, CSV, JSON and PDF export, passkeys and Google sign-in, push notifications, three guests on each form, 20 MB uploads, 30 days of version history, and AI for {ai:free.builds} new forms and {ai:free.edits} edits a month.{core:\n## {plan:core}: {price:core} a month, or {price:core/year} a year, for the whole company\nEverything in Free except Livoform AI, plus your own domain, no “Powered by Livoform”, emails from your own domain, custom fonts and CSS, where people come from and their devices, calculations, answer piping and redirects, several endings, hidden options and limited places, reminders to people who stopped partway, quizzes and exams, webhooks (for automation tools or your own code), Slack, Discord, Microsoft Teams, Google Sheets, Notion, Airtable and HubSpot, payments with your own Stripe, Excel export, unlimited guests, 150 MB uploads and a year of version history. {plan:core} has no AI at all: nothing your company collects is sent to an AI model.}\n## {plan:pro}: {price:pro} a month, or {price:pro/year} a year, for the whole company\n{core:Everything in {plan:core}, plus|Everything in Free, plus your own domain, no “Powered by Livoform”, emails from your own domain, custom fonts and CSS, where people come from and their devices, calculations, answer piping and redirects, several endings, hidden options and limited places, reminders to people who stopped partway, quizzes and exams, webhooks (for automation tools or your own code), Slack, Discord, Microsoft Teams, Google Sheets, Notion, Airtable and HubSpot, payments with your own Stripe, Excel export, unlimited guests, 150 MB uploads and a year of version history,} AI replies, AI logic and AI insights, Livoform AI on your live forms and voice answers written out. The company gets {ai:pro.builds} AI form builds, {ai:pro.edits} AI edits, {ai:pro.responses} responses AI works on and {ai:pro.reports} insights reports a month, however many members it has.\n## Business: {price:business} a seat a month, or {price:business/year} a seat a year\nEverything in {plan:pro}, plus shared templates, approval before publishing, an audit log, data retention rules, Google sign-in required for your email domain, priority support, 250 MB uploads and all of your version history. Each seat adds {ai:business.builds} AI form builds, {ai:business.edits} AI edits, {ai:business.responses} responses AI works on and {ai:business.reports} insights reports a month.\n## Seats\nOnly Business has seats. Every member of a Business company is a seat, the owner included, so a company of three pays $57 a month. Add a member and the next bill adds a seat; remove one and it drops. Guests invited to a single form are free on every plan and never a seat. On Free{core:, {plan:core}} and {plan:pro}, members are free and unlimited.\n## Whose plan counts\nA form uses its company’s plan. Everyone working in a company works with that company’s features, whatever plan their own companies are on.\n> Features that are not on your company’s plan still show in the app, with a small label naming the plan that has them. Select it to see what it does and upgrade.",
        "updated": "2026-10-26",
        "related": [
          "seats",
          "billing",
          "auto-renew"
        ]
      },
      {
        "id": "seats",
        "title": "How seats are counted on Business",
        "summary": "Only Business is priced per seat: who is a seat, what a seat costs, and what happens when people join or leave.",
        "body": "Only Business is priced per seat. Every member of a Business company is a seat, the owner included. Free{core:, {plan:core}} and {plan:pro} are one price for the whole company, however many members it has.\n## What a seat costs\n- Business: {price:business} a seat a month, or {price:business/year} a seat a year.\nA company of three on Business pays $57 a month. For comparison, {core:{plan:core} is {price:core} a month and {plan:pro} {price:pro} a month|{plan:pro} is {price:pro} a month, or {price:pro/year} a year}, for the whole company.\n## Who is not a seat\nGuests invited to a single form are never a seat, on any plan. On Free{core:, {plan:core}} and {plan:pro}, members are not seats either: add as many as you like.\n## People joining and leaving\nOn Business, add a member and the subscription adds a seat; remove one and it drops. Polar works out the difference for the rest of the period, so you pay for the time each seat was there.\n## Seats and the AI allowance\nOn Business each seat adds its monthly AI allowance to the company’s shared pool, so a bigger team gets more AI to share. On Free and {plan:pro} the allowance is the company’s, the same however many members it has.{core: {plan:core} has no AI, so no allowance.} See AI allowance and credits.\n## Seeing the count\nSettings → Plan shows how many seats a Business company is billed for, and what the next renewal comes to.",
        "related": [
          "members-guests",
          "plans-overview",
          "ai-credits"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "billing",
        "title": "Upgrading and switching plans",
        "summary": "Checkout, switching between paid plans or monthly and yearly, and what a downgrade does.",
        "body": "Upgrade from Settings → Plan, from the Upgrade button beside Create form, or from any plan label in the app. Only a company’s owner and its admins can change its plan. Payment is handled by Polar, who act as the merchant of record: they take the card, add any sales tax or VAT, and send the receipt.\n## Switching plans\nOn a paid plan, pick another plan, or monthly or yearly, under Settings → Plan and confirm. It changes on the same subscription: Polar credits what is left of the period and charges the difference. Yearly is two months free.\n## Seats on the bill\n{core:{plan:core} and {plan:pro} are each|{plan:pro} is} one price, however many members the company has. On Business the subscription follows the company’s members. See How seats are counted on Business.\n## If you paid for {plan:pro} per seat\n{plan:pro} used to be priced per seat. Those subscriptions have moved to the single price. Polar prorates the change, and if you paid for several seats, the difference comes back as credit on your next bill.\n## If a payment does not show\nPolar tells Livoform the moment a payment goes through, and Livoform asks Polar again when you come back from checkout. If a company still shows the wrong plan, see I paid but my plan has not changed.\n## What a downgrade does\nNothing is deleted. Features outside your new plan stop: a custom domain goes back to your livoform.com link and the “Powered by Livoform” badge comes back. Everything you built or collected stays yours and exportable. Upgrade again and they come back as they were.\n## Cancelling\nSee Auto-renew and cancelling.",
        "updated": "2026-10-26",
        "related": [
          "auto-renew",
          "invoices",
          "seats"
        ]
      },
      {
        "id": "auto-renew",
        "title": "Auto-renew and cancelling",
        "summary": "Turn renewal off in one click, see the day your plan ends, and change your mind until then.",
        "body": "A paid plan renews on its own until you say otherwise. Settings → Plan shows exactly what happens next: the day it renews and for how much, or the day it ends.\n## Turning auto-renew off\nSwitch Auto-renew off under Settings → Plan. The plan stays on until the end of the period you have paid for, and nothing more is charged. Then the company moves to Free.\n## Cancelling\nCancel plan does the same thing, with one confirmation that names the day it ends. There is no survey and no offer to talk you out of it.\n## Changing your mind\nUntil the period ends, switch Auto-renew back on and the plan carries on as before, renewing on the same day.\n## What happens on Free\nNothing is deleted. Features outside Free stop: a custom domain goes back to your livoform.com link, the “Powered by Livoform” badge comes back, and the AI allowance drops to Free’s. Everything you built or collected stays yours and exportable.\n## Who can do this\nThe company’s owner and its admins.",
        "related": [
          "billing",
          "invoices",
          "plans-overview"
        ],
        "updated": "2026-09-30"
      },
      {
        "id": "invoices",
        "title": "Invoices, receipts and your card",
        "summary": "Where to find every receipt, and how to change the card a plan is paid with.",
        "body": "Livoform’s payments are handled by Polar, who act as the merchant of record. Receipts come from them, with any sales tax or VAT shown.\n## Opening your billing page\nSettings → Plan → Invoices and billing opens Polar’s page for the company. It lists every order and receipt, and the card on file.\n## Changing your card\nUpdate the payment method on that page. The next renewal uses the new card.\n## A receipt by email\nPolar emails a receipt for every payment to the address used at checkout.\n## Company details on an invoice\nPolar’s checkout lets you buy as a business, with your company’s name, address and tax ID.\n## Who can open it\nThe company’s owner and its admins.\n> If the button says billing could not open, try again in a moment. If it keeps failing, contact us and we will send the receipts directly.",
        "related": [
          "auto-renew",
          "billing",
          "plan-not-showing"
        ],
        "updated": "2026-09-30"
      }
    ],
    "group": "Plans and paid features"
  },
  {
    "id": "brand",
    "name": "Branding and smarter forms",
    "icon": "sparkles",
    "desc": "{plan:domains}: your own domain and sender, fonts and CSS, and forms that fill themselves in, add up and send people on.",
    "articles": [
      {
        "id": "custom-domain",
        "title": "Use your own domain",
        "summary": "Put your forms on forms.yourcompany.com.",
        "body": "Settings → Company → Custom domains. Enter a subdomain you own, like forms.acme.com. It is for the company you have open.\n## The DNS record\nLivoform shows one CNAME record to add where your domain's DNS is managed. It usually takes a few minutes, occasionally a few hours. Livoform checks every ten minutes, or select Check now.\n## What changes\nOnce it is live, share links for that company use your domain: forms.acme.com/intake. The domain's home page lists the company's open forms. Your livoform.com links keep working.\n## If the plan ends\nVisits to your domain are sent on to the matching livoform.com link, so old links still work.\n> Custom domains are part of {plan:domains}.\n## If it will not connect\nSee My custom domain is not working.",
        "updated": "2026-09-30",
        "related": [
          "domain-not-working",
          "email-domain",
          "claim-handle"
        ]
      },
      {
        "id": "email-domain",
        "title": "Send emails from your own domain",
        "summary": "Confirmation emails from hello@yourcompany.com.",
        "body": "Settings → Notifications → Send from your own domain. Enter the address and the name people should see.\n## Verifying\nLivoform shows the DNS records to add, usually a few TXT and MX records. When they are in place the domain shows as Live, and confirmation emails to the people who answer your forms come from your address.\n## Replies\nReplies still go to the Replies go to address set on each form.\n## Limits\nThe daily limits on emails to the people who answer apply whichever address they come from. See Send a confirmation to the respondent.\n> Sending from your own domain is part of {plan:email.domain}.",
        "updated": "2026-10-26"
      },
      {
        "id": "hidden-fields",
        "title": "Hidden fields and pre-filled answers",
        "summary": "Carry a campaign, an ID or an answer in through the link.",
        "body": "Give a question a key in its settings, say source. A link with ?source=newsletter fills that question in for the person answering.\n## Hidden fields\nAdd a Hidden field from the Smart group. People never see it, but its value is saved with the response: a campaign name, a customer ID, a referral code. Set a default value for when the link has none. Anyone can change a link, so don't treat the value as proof of who someone is.\n## Pre-filling visible questions\nAny question with a key can be pre-filled the same way. The person sees the answer and can change it.\n> Hidden fields and pre-filled answers work on every plan.",
        "updated": "2026-09-28"
      },
      {
        "id": "calculations",
        "title": "Calculations and scoring",
        "summary": "Add up answers into a total, a score or a price.",
        "body": "Give a choice question's options points in its settings, or use number, rating and scale questions as they are.\n## Writing a calculation\nIn the Logic tab, under Calculations, give it a name and a formula over question keys, like quality + value * 2, using + − × ÷, brackets, and min, max, round and abs. Each calculation can use the ones above it.\n## Using the result\nResults are worked out when the form is sent, saved with the response, shown in the inbox and exported as columns. Quote them on the thank-you screen with {{total}}, or charge the amount with payments.\n> Calculations are part of {plan:logic.calc}.",
        "updated": "2026-09-28"
      },
      {
        "id": "piping-redirects",
        "title": "Quote answers, and send people on",
        "summary": "“Thanks {{name}}”, and a page of yours after.",
        "body": "Once a question has a key, write {{key}} in any later question, help text, page name, the welcome screen or the thank-you screen, and it is replaced with the person's answer.\n## Redirecting after\nIn Settings → Submission, a redirect address sends people straight to a page of yours when they finish. Keys work there too: https://acme.com/thanks?name={{name}}.\n> Answer piping and redirects are part of {plan:logic.piping}.",
        "updated": "2026-09-28"
      }
    ],
    "group": "Plans and paid features"
  },
  {
    "id": "ai-business",
    "name": "AI replies, insights and quizzes",
    "icon": "sparkles",
    "desc": "A reply written for everyone who answers and what the AI reads in your responses ({plan:ai.reply}), and quizzes and exams ({plan:quiz}).",
    "articles": [
      {
        "id": "ai-replies",
        "title": "AI replies to every response",
        "summary": "A personal reply for each person who answers, on the form, by email or both.",
        "body": "Open a form's Settings → AI and turn on Write a reply to every response.\n## Your instructions\nTell the AI what the reply should do, as you would brief a colleague: who it is from, what to look at in their answers, what to offer. Start from an example if you like. Add background it may use: your services, prices, links, answers to common questions. It only uses what you give it and does not make these up.\n## Where it goes\n- On the form: the reply appears on the thank-you screen as soon as it's written.\n- By email: sent to the address typed into the form's email question, in place of your usual confirmation. The daily limits on emails to the people who answer apply.\n- Both.\n## The email\nPlain text, or your branded template with the form's logo and colour. Set the sender name, a subject (or let the AI write one) and a signature. It comes from your own address when you've set one up under Settings → Notifications → Send from your own domain.\n## Try it\nWrite a sample reply to your latest response before turning it on. Nothing is sent.\n## In your responses\nEach response shows the reply, whether it was emailed and whether the person found it helpful. Edit it, send it again, or write it again if it failed.\n> AI replies are part of {plan:ai.reply}.",
        "updated": "2026-10-26"
      },
      {
        "id": "ai-replies-allowance",
        "title": "How many responses AI works on",
        "summary": "{ai:pro.responses} a month for the company on {plan:ai.reply}, {ai:business.responses} a seat on Business, then AI credits.",
        "body": "On {plan:ai.reply} the company has {ai:pro.responses} responses AI works on a month, however many members it has.{core: {plan:core} has none: it has no AI.} On Business each seat adds {ai:business.responses} to the company’s monthly pool. It refills on the first, and Settings → Plan shows how many are left.\n## What counts\nA response counts once, whether the AI writes it a reply, reads it for AI logic, pulls facts from it, or all three.\n## Adding more\nOnce the month’s are gone, AI credits keep it going at 1 credit a response. Packs start at $5 for 100, under Settings → Plan, and last 12 months.\n## When both run out\nNew responses get your usual confirmation email instead, and you’re told once that month. The form keeps working as usual.\n## Failed replies\nIf the AI can’t write a reply, it doesn’t count, and the person gets your usual confirmation instead.",
        "updated": "2026-10-26"
      },
      {
        "id": "ai-insights",
        "title": "AI insights on your responses",
        "summary": "How people feel, what they want, and which responses to follow up.",
        "body": "For forms with AI replies, the AI also reads each response for its sentiment, what the person wants, the topics it touches, a lead score out of 100 by your goal, and how urgent it is.\n## Where to see it\nA form's Analytics tab gains an AI insights section: how people feel, what comes up and how promising each topic is, the most promising responses, the ones worth a personal reply, and how the replies landed.\n## The AI's report\nSelect Write a report and the AI reads across your latest responses and says what stands out: themes, opportunities, things worth watching and what to do next.\n## In exports\nExports gain Sentiment, Lead score, Urgency, AI summary and AI reply columns.\n> AI insights are part of {plan:ai.insights}. Each report uses one of your company’s insights reports for the month: {ai:pro.reports} for the company on {plan:pro}, {ai:business.reports} a seat on Business.\n## Across your forms\nOn Analytics for all your forms, Ask across your forms takes one question, like “what do people complain about most?”, and answers it from the AI’s notes on every response to the forms you pick, with where they differ. It uses one insights report, and reads the notes, never the answers or contact details.",
        "updated": "2026-10-26"
      },
      {
        "id": "quizzes",
        "title": "Quizzes and exams",
        "summary": "Right answers, marks, a timer and results, shown straight away or released later.",
        "body": "Open a form's Settings → Quiz and turn on This form is a quiz.\n## Right answers and marks\nIn Build, each question gains a Quiz section. Pick the right option (or every right option on a multiple-choice question), or type accepted answers separated by |. Set what it's worth. Written answers and uploads have no key: you mark them by hand.\n## The timer\nSet a time limit and a countdown shows from the moment people start. At zero the quiz sends itself with whatever is answered. The clock is kept by Livoform, not the person's browser.\n## Fair attempts\nShuffle the questions on each page, and the options of choice questions, into each person's own order. One attempt each allows one go per device and email address.\n## Pass mark\nSet a percentage and results say Pass or Not a pass.\n> Quizzes are part of {plan:quiz}.",
        "updated": "2026-09-29"
      },
      {
        "id": "quiz-results",
        "title": "Marking and releasing results",
        "summary": "Mark written answers, then show results straight away or when you're ready.",
        "body": "## Results straight away\nPeople see their mark on the thank-you screen and get a link to their results page. Turn on Show the right answers and they also see each question with the right answer.\n## Results later\nFor exams you mark first, choose Later. People are told their results are coming. Release them from Settings → Quiz with Release results now, or set a time and they go out on their own.\n## Marking by hand\nOpen a response under Responses. The Quiz section lists every question with its marks; type a mark for anything waiting, or change an automatic one. Settings → Quiz shows how many are waiting.\n## Emailing results\nTurn on Email people their results and everyone with an email answer gets a link to their results once they're out and fully marked.\n## The numbers\nSettings → Quiz shows the average, the pass rate, the spread of scores and how many got each question right. Exports gain Score, Out of, Percent, Result and To mark columns.",
        "updated": "2026-09-28"
      }
    ],
    "group": "Plans and paid features"
  },
  {
    "id": "connect",
    "name": "Connections and payments",
    "icon": "share-2",
    "desc": "Send responses to other tools as they arrive, and take payment when a form is sent.",
    "articles": [
      {
        "id": "webhooks",
        "title": "Webhooks",
        "summary": "Send each new response as JSON to an address of yours, signed so you can trust it.",
        "body": "Open a form's Settings → Connections, choose Webhook and paste the address that should receive each response. It works with your own code and with any automation tool that has a webhook trigger, often called a catch hook. Every new response is sent as it arrives. All of it is part of {plan:connect.webhooks}.\n## Adding a webhook\nThe dialog shows three steps and links to this guide.\n- Get an https address that takes a POST: from your own code, or from an automation tool's webhook trigger.\n- In Livoform, choose Webhook, paste the address, name it (say, Add to CRM) and choose Connect.\n- Copy the secret, which is shown once.\n- Choose Send a test, so the other end sees a sample response and its answers become fields you can use.\n## Which addresses work\nOnly public https addresses. Addresses on your own computer (localhost), on a private network, or a cloud provider's internal metadata address are refused. Livoform looks the address up again before every delivery, and if it no longer points to the public internet the delivery is not sent and says “Not sent: that address does not point to the public internet.”\n## What arrives\nA POST with the form, the respondent, every answer with its question and key, the calculations and any payment. A file upload or voice recording also carries a fileUrl to download it from. The Livoform-Event header says response.created, response.updated (the person changed a response they had sent), response.paid, response.deleted (you deleted it; only its id is sent) or response.test. Under each connection, pick which of these it is sent.\n## Checking the signature\nWhen you add a webhook you are shown its secret once. New secret makes another, and the old one stops matching at once. Each delivery carries Livoform-Signature: t=…,v1=…, an HMAC-SHA256 of the timestamp and the body. The API page has code for checking it.\n## When a delivery fails\nLivoform tries again after a minute, then after ten. Recent deliveries are listed under the connection with the status code the other end returned, not what it sent back, and Send again resends one. Send a test to set things up before real answers arrive.\n## Discord and Microsoft Teams\nEach new response can also post to a Discord or Teams channel. Each has a guide of its own.\n> Connections are part of {plan:connect.webhooks}.",
        "updated": "2026-10-26"
      },
      {
        "id": "api",
        "title": "The API and AI assistants",
        "summary": "Build, publish and read forms from your own code, or from Claude, ChatGPT or Cursor.",
        "body": "Every plan has the API. Make a key in Settings → Developers, tick only what it may do, and copy it: it is shown once. Send it as Authorization: Bearer lf_live_… to https://livoform.com/api/v2.\n## What it does\nList and read forms, make new ones from a spec, change drafts, publish, close and reopen them, and read, search, mark and tag responses. On {plan:ai.insights}, per-question summaries and AI insight reports too. Forms and responses can't be deleted through it. It can remove questions from a draft and remove a webhook subscription it made, and edits stay in the draft until it is published.\n## AI assistants\nIn Claude or ChatGPT, add a custom connector with the address https://livoform.com/api/mcp. You sign in to Livoform and choose what it may do. Claude Code and Cursor can use a key instead; Settings → Developers has the lines to copy. Disconnect an app there at any time.\n## In the chat\nIn assistants that show apps, reading a form shows a preview of its questions, and listing responses shows a table you can search, filter and sort, with links back into Livoform.\n## Limits\n60 requests a minute on Free, 600 on every paid plan. The limit is for the whole account, across every key and connected app, and applies to the older v1 API as well as v2. Past it, requests get a 429 status and “Too many requests this minute.” Wait a little and try again. The full reference, with examples, is at livoform.com/api-docs.",
        "updated": "2026-10-26"
      },
      {
        "id": "agent-forms",
        "title": "Let AI agents fill in a form",
        "summary": "Someone's AI assistant answers your form for them, without a browser.",
        "body": "Some people ask an AI assistant to book, enquire or apply for them. Switch on Settings → Security → Let AI agents fill it in, and their assistant can read your form's questions and send the answers. It's off until you switch it on, form by form, on every plan.\n## What agents see\nThe address shown under the switch, livoform.com/api/agent/forms/your-form, lists the questions, their options and which are required. The form's own page points agents to it.\n## The same checks\nAnswers go through everything a browser's do: your rules, required questions, places left and one answer per person. A spam check runs too, and each form takes at most 60 agent responses an hour, 10 from any one caller.\n## Labelled\nThe response arrives marked Sent by an AI agent, with the name the agent gave and who it was acting for.\n## Forms agents can't fill in\nOne with a password, a payment, a quiz, or a required upload, signature or recording. The address says so, so the agent hands the person the link instead.",
        "updated": "2026-10-15"
      },
      {
        "id": "slack",
        "title": "Post new responses to Slack",
        "summary": "A short message in a Slack channel for each response, step by step.",
        "body": "Each new response can post a short message in a Slack channel. Slack gives you an address for that channel, called an incoming webhook, and you paste it into Livoform. You need to be allowed to add apps to your Slack workspace; if you are not, ask whoever runs it.\n## Make the address in Slack\n- Open api.slack.com/apps, signed in to your workspace, and choose Create New App, then From scratch.\n- Name it Livoform, pick your workspace, and choose Create App.\n- Under Features, open Incoming Webhooks and switch Activate Incoming Webhooks on.\n- At the bottom of that page, choose Add New Webhook to Workspace.\n- Pick the channel new responses should post in, and choose Allow.\n- Back on the Incoming Webhooks page, copy the Webhook URL from the list. It starts https://hooks.slack.com/services/.\n## Connect it in Livoform\nIn a form's Settings → Connections, choose Slack; the dialog shows the three steps above in short, with a link to this guide. Paste the address, give it a name you will recognise, like #new-leads, and choose Connect. Then choose Send a test: a message should appear in the channel within a few seconds.\n## What gets posted\nEach new response posts the form's name and its first few answers, with a link to the response. A payment posts a line of its own.\n## If nothing arrives\n- The address must start https://hooks.slack.com/services/. A link to the channel, or a Slack app's other addresses, will not work.\n- If the app or its webhook was removed in Slack, make a new address and connect again.\n- Under the connection, recent deliveries show the status code Slack returned, and Send again resends one.\n- A message for a private channel needs the webhook made by someone in that channel.\n> Slack is part of {plan:connect.slack}.",
        "updated": "2026-10-26"
      },
      {
        "id": "discord",
        "title": "Post new responses to Discord",
        "summary": "A message in a Discord channel for each response, step by step.",
        "body": "Each new response can post a message in a Discord channel. Discord gives you an address for that channel, called a webhook, and you paste it into Livoform. You need permission to manage webhooks on the server; if you do not have it, ask a server admin.\n## Make the address in Discord\n- Hover over the channel in the channel list and choose the gear to edit it.\n- Open Integrations, then Webhooks, and choose New Webhook.\n- Choose the new webhook to open it. Name it Livoform, and check it posts in the right channel.\n- Choose Copy Webhook URL. It starts https://discord.com/api/webhooks/.\n## Connect it in Livoform\nIn a form's Settings → Connections, choose Discord; the dialog shows the three steps above in short, with a link to this guide. Paste the address, give it a name you will recognise, like #signups, and choose Connect. Then choose Send a test: a message should appear in the channel within a few seconds.\n## If nothing arrives\n- The address must start https://discord.com/api/webhooks/. A link to the channel will not work.\n- If the webhook was deleted in Discord, make a new one and connect again.\n- Under the connection, recent deliveries show the status code Discord returned, and Send again resends one.\n> Discord is part of {plan:connect.slack}.",
        "updated": "2026-10-26"
      },
      {
        "id": "microsoft-teams",
        "title": "Post new responses to Microsoft Teams",
        "summary": "A card in a Teams channel for each response, step by step.",
        "body": "Each new response can post a card in a Microsoft Teams channel. Teams makes the address with a workflow, and you paste it into Livoform. Your organisation may limit who can add workflows; if the option is missing, ask your Teams admin.\n## Make the address in Teams\n- In Teams, find the channel, hover over its name and choose ••• (More options), then Workflows.\n- Search for Post to a channel when a webhook request is received, and choose it.\n- Name it Livoform and choose Next. Check the team and the channel, and choose Add workflow.\n- When it is added, Teams shows an address. Copy it: it is long, and comes from logic.azure.com or powerplatform.com.\n## Connect it in Livoform\nIn a form's Settings → Connections, choose Microsoft Teams; the dialog shows the three steps above in short, with a link to this guide. Paste the address, give it a name you will recognise, like Sales channel, and choose Connect. Then choose Send a test: a card should appear in the channel shortly.\n## If nothing arrives\n- The workflow runs as the person who made it. If they leave or lose access to the channel, make the workflow again.\n- If the workflow was turned off or deleted, add it again and paste the new address.\n- Under the connection, recent deliveries show the status code Teams returned, and Send again resends one.\n> Microsoft Teams is part of {plan:connect.slack}.",
        "updated": "2026-10-26"
      },
      {
        "id": "google-sheets",
        "title": "Keep a Google Sheet up to date",
        "summary": "Connect Google for a sheet Livoform keeps up to date, or use a private link your sheet pulls from.",
        "body": "In a form's Settings → Connections, choose Google Sheets. There are two ways to do it.\n## Connect Google\nSign in with Google and choose Make the spreadsheet. The Google sign-in opens in a new tab, which closes itself when you are done, and this page carries on where you were. Livoform makes a spreadsheet in your Google Drive with a column for each question and adds a row for each response, kept up to date. Livoform can only open the files it makes, never the rest of your Drive.\n## From the export bar\nGoogle Sheets comes first in the export bar above your responses. It opens the synced sheet, or brings you here to set one up.\n## By link: the quick way\nIn any cell of a sheet, type the =IMPORTDATA(\"…\") formula shown. Google refreshes it about once an hour. Uploaded files and voice recordings arrive as links.\n## By link: every few minutes\nUse the Apps Script instead: Extensions → Apps Script, paste the script Livoform gives you, then add a time-driven trigger.\n## Keep it private\nAnyone with the link can read the responses. If it gets out, make a new link and the old one stops working at once.\n> Google Sheets is part of {plan:connect.sheets}.",
        "updated": "2026-10-26"
      },
      {
        "id": "notion-airtable-hubspot",
        "title": "Notion, Airtable and HubSpot",
        "summary": "Each response becomes a page, a record or a contact, in the place you pick.",
        "body": "Open a form's Settings → Connections and choose Notion, Airtable or HubSpot; each shows its own logo. Sign in to that app and allow Livoform; it only gets the access it asks for. The sign-in opens in a new tab, which closes itself when you are done, and you stay signed in to Livoform.\n## Where responses go\n- Notion: pick a page you shared with Livoform. Livoform makes a database in it, with a column for each question, and each response becomes a row.\n- Airtable: pick a base. Livoform makes a table in it, with a field for each question, and each response becomes a record.\n- HubSpot: each response with an email address creates that contact, or updates the one with the same email, and adds a note with every answer.\n## When a response changes\nIf someone edits a response they sent, the page, record or note it made is updated rather than duplicated.\n## Disconnecting\nRemove the connection from the form at any time. What was already sent stays in your app.\n## Limits\nAirtable's free plan allows 1,000 API calls a month per workspace, about one per response; past it, Airtable pauses deliveries until the month resets.\n> Notion, Airtable and HubSpot are part of {plan:connect.apps}.",
        "updated": "2026-10-26"
      },
      {
        "id": "payments",
        "title": "Take a payment with a form",
        "summary": "People pay through your own Stripe account as they send the form, and the answers arrive once they have.",
        "body": "Livoform never holds the money: payments go straight to your Stripe account, and Livoform takes no cut.\n## Connect Stripe\nIn Stripe, open Developers → API keys → Create restricted key. Give it Write access to Checkout Sessions, and to Webhook Endpoints so payments are confirmed the moment they go through. Paste it in a form's Settings → Payments. A test key (rk_test_…) lets you try it without real money. If you'd rather not allow webhooks, add one by hand in Stripe and paste its signing secret; without one, payments are confirmed as people come back and checked every 20 minutes.\n## Set the amount\nCharge a fixed amount, the result of one of the form's calculations (such as a quote that adds up the options someone picked), or let people pay what they want above a minimum you set.\n## How many\nOne, the answer to a number question (seats, tickets), or picked on Stripe's page up to a limit.\n## Discounts and tax\nTurn on promotion codes to let people enter one you made in Stripe. Stripe Tax can add tax from the person's address, on top of the price or already in it; set it up in Stripe first.\n## What people see\nThe last button says Pay and send. Stripe's checkout opens, and the answers are sent once the payment has gone through. If they leave without paying, nothing is sent, and the answers are forgotten after two days.\n## In your responses\nEach response shows what was paid, with how many, any discount and any tax, and exports gain a Payment column. Refunds are made in Stripe.\n> Payments are part of {plan:payments}.",
        "updated": "2026-10-15"
      }
    ],
    "group": "Plans and paid features"
  },
  {
    "id": "account",
    "name": "Account and privacy",
    "icon": "shield",
    "desc": "Your account, your respondents’ data, and keeping junk out of the inbox.",
    "articles": [
      {
        "id": "account-basics",
        "title": "Your account",
        "summary": "Name, photo, email, sign-in and what you see across the app.",
        "body": "Settings → Account holds your photo, your name, your email address, your password, your passkeys and two-factor. The name is what collaborators see on invitations and comments.\n## Your photo\nUse a PNG, JPEG, WebP, GIF, AVIF or SVG picture, under 5 MB.\n## Signing in with Google\nChoose Continue with Google on the sign-in page to use your Google account instead of a password.\n## Your account and your companies\nYour account is you. Your forms live in companies: everyone has a personal company, and can make more from the company menu beside the logo. Plans belong to companies, not to your account, so one account can be on Free in one company and on Business in another.\n## Sign-in alerts\nWith Sign-in alerts on, you get a New sign-in notice, in the app and by email, when your account signs in from a browser it has not used before. Signing a browser out makes Livoform forget it, so the next sign-in there sends an alert again.\n## Two-factor\nTwo-factor asks for a code from your authenticator app at sign-in. See Two-factor sign-in.\n## Language\nThe app is in English (US). The forms you publish can be offered in twelve languages: see Forms in other languages.\n## Signing out\nSign out from the account menu in the top right.",
        "updated": "2026-10-26",
        "related": [
          "two-factor",
          "passkeys",
          "data"
        ]
      },
      {
        "id": "passkeys",
        "title": "Sign in with a passkey",
        "summary": "Face ID, a fingerprint or your device's PIN instead of the password.",
        "body": "A passkey lets you sign in with whatever unlocks your phone or computer. Your password still works; a passkey is another way in.\n## Add one\nOpen Settings → Account → Passkeys and choose Add a passkey. Your device asks you to confirm it's you, and the passkey is added. Add one on each device you use, up to ten.\n## Sign in with it\nOn the sign-in page, choose Sign in with a passkey. You don't need to type your email: your device offers the passkeys it holds for Livoform.\n## Two-factor\nA passkey checks you as well as the device, so a passkey sign-in counts as two-factor too, and does not ask for a code. See Two-factor sign-in.\n## Lost a device?\nRemove its passkey in Settings → Account. You get an email whenever a passkey is added or removed.\n## Sign-in alerts\nA sign-in from a browser your account has not used before sends a New sign-in alert, whichever way you signed in.\n> If your company requires single sign-on, sign in that way instead.",
        "updated": "2026-10-26",
        "related": [
          "two-factor",
          "account-basics"
        ]
      },
      {
        "id": "two-factor",
        "title": "Two-factor sign-in",
        "summary": "A code from your authenticator app at sign-in, recovery codes, and what happens after wrong codes.",
        "body": "Open Settings → Account → Security and turn on Two-factor authentication. Scan the code with an authenticator app (1Password, Google Authenticator, Authy), then type the six digits it shows. From then on, signing in asks for a code from your app.\n## Recovery codes\nYou are given recovery codes when you turn it on. Keep them somewhere safe: each one works once in place of a code. New recovery codes makes a fresh set, and the old ones stop working.\n## Wrong codes\nAfter 5 wrong codes, the code step locks for 5 minutes. Each lock after that is twice as long, 10 minutes, then 20, and so on, up to a day. The count is kept for your account, not for one browser, so signing in somewhere else does not reset it. A right code clears it.\n## If someone else is trying\nThe first time it locks, a security notice in the app says someone entered several wrong codes for your account. If it was not you, change your password.\n## Turning it off\nTurn it off in the same place. Livoform tells you in the app whenever two-factor is turned on or off.\n> Authenticator secrets are stored encrypted.",
        "related": [
          "account-basics",
          "passkeys"
        ],
        "updated": "2026-10-26"
      },
      {
        "id": "data",
        "title": "Data, retention and deletion",
        "summary": "What Livoform stores, and how to get rid of it.",
        "body": "## What is stored\nResponses, uploaded files, the forms themselves and the email log of everything Livoform has sent on your behalf, including emails it skipped.\n## Where it is kept\nLivoform stores data in the United States. Livoform does not promise backups, so export anything you need to keep a copy of.\n## What goes to other services\n- Livoform AI runs on Google's Gemini. When you use it, it sends your message, the form and what is on the page you have open, which can include respondents' names, email addresses, phone numbers and answers.\n- Errors in the website, forms and back end are reported to Sentry, with tokens stripped and email addresses masked.\n## Emails to the people who answer\nThey go only to the address typed into the form's own email question, within daily limits. See Send a confirmation to the respondent.\n## Deleting responses\nDelete individual responses from the drawer, or in bulk from the responses table. Deleted responses move to Recently deleted, below the responses table, with their comments. Anyone who can edit the form can restore them from there for 30 days. After 30 days they are erased for good, with the files uploaded with them, by a check that runs once a day. Recently deleted cannot be emptied by hand.\n## Deleting a form\nDeleting a form moves it, with its responses, to Deleted for 60 days, then erases it. The confirmation says how many responses go with it.\n## Deleting your account\nSettings → Account → Delete account removes your account, your forms, your responses and your uploaded files. Type the confirmation phrase and it cannot be undone.\n> Read the privacy notice for the full picture of what is held and for how long.\n## Automatic deletion (Business)\nOn Business, Settings → Controls → Data retention erases responses, and the files uploaded with them, once they reach an age you choose, from 30 days to two years. It runs every hour and cannot be undone, so export first if you need a copy.\n## Who did what (Business)\nBusiness accounts also get an audit log of publishing, team changes, API keys and sign-in rules, kept for a year.",
        "updated": "2026-10-26"
      },
      {
        "id": "spam",
        "title": "Spam protection",
        "summary": "Keep bots out of a public form.",
        "body": "Public forms attract automated submissions. Livoform applies two defences, both in a form's Settings → Security.\n## Spam check\nEvery finished submission needs a one-time pass. Usually Cloudflare Turnstile gives it without being seen. When Turnstile cannot run, for example because it is blocked or the browser is old, the browser solves a puzzle by itself instead, in a second or two. Nobody is asked to tick a box. Finishing a response saved with Save and finish later is checked too. The spam check is on by default.\n## One submission a minute per device\nTurn it on and each device can send the form once a minute. A form linked from a newsletter will never notice; a script hammering the form will.\n## If something slips through\nDelete it from the responses table and note the pattern, such as a repeated address or a nonsense answer in the same field, so you can filter for it next time.",
        "updated": "2026-10-26"
      }
    ],
    "group": "Account and troubleshooting"
  },
  {
    "id": "trouble",
    "name": "Troubleshooting",
    "icon": "life-buoy",
    "desc": "The things that go wrong most often, and what to check first.",
    "articles": [
      {
        "id": "cannot-publish",
        "title": "My form will not publish",
        "summary": "The three things that block a publish.",
        "body": "- The form has no questions. A welcome screen on its own is not publishable.\n- A logic rule points at a question that has been deleted. Open the Logic tab; the broken rule is flagged, and deleting or repointing it clears the block.\n- You are in support view. If the dark banner is across the top of the screen, somebody is viewing your account read-only and every change is refused. Close the banner to leave it.\n## Still stuck\nCheck the publish modal itself. It lists anything that is missing above the confirm button.",
        "updated": "2026-09-22"
      },
      {
        "id": "no-responses",
        "title": "Responses are not arriving",
        "summary": "Work through this in order.",
        "body": "## Is the form published?\nA draft link does not accept answers. The builder header shows the state.\n## Is it closed?\nA closed form shows your closing message instead of the questions. Reopen it from the same menu.\n## Are you looking at the right filter?\nThe responses table remembers its filter. Set it to All.\n## Is the email notification on?\nAnswers can be arriving while the alert is off. Check the inbox before assuming the form is broken.\n## Did the link change?\nClaiming a handle or editing the slug changes the public URL, and anyone holding the old link gets nothing. Re-share the current link from the Share modal.\n## Does its password need setting again?\nPasswords set before 26 October 2026 stopped working. Until you set it again in Settings → Security, nobody can open the form. See Password-protect a form.",
        "updated": "2026-10-26"
      },
      {
        "id": "embed-blank",
        "title": "My embed shows nothing",
        "summary": "A blank iframe usually has one of four causes.",
        "body": "- The form is not published. An embed of a draft renders empty.\n- The snippet was pasted into a rich-text editor that strips iframes and script tags. Paste it into a raw HTML or custom code block instead.\n- The container has no height. An inline embed fills its parent; if the parent is zero pixels tall, so is the form.\n- The embed points at the wrong page. Only published forms can be embedded. Livoform's sign-in and app pages refuse to load inside another site.\n## Testing it\nOpen the public link directly in a browser. If the form loads there, the problem is the page it is embedded in, not the form.",
        "updated": "2026-10-26"
      },
      {
        "id": "cannot-open",
        "title": "Someone cannot open my form",
        "summary": "What respondents see when something is wrong on your side.",
        "body": "## \"This form is not available\"\nThe form is a draft, or it has been unpublished. Publish it and the link works again.\n## The closing message\nThe form is closed. Reopen it to take answers again.\n## \"This form is closed for now: its owner needs to set its password again.\"\nThe form had a password set before 26 October 2026, and those stopped working. Set it again in Settings → Security.\n## \"Too many tries\"\nSomeone typed the form's password wrong too many times. Each device can try 10 times in 15 minutes, and each form takes 200 tries an hour. Wait a few minutes and try again.\n## They typed the password yesterday\nA password opens the form for 12 hours in that browser, and changing the password ends that early. After that they type it again.\n## A page that does not load at all\nThe link is wrong. Compare it against the link in the Share modal, character for character. A changed handle or slug is the usual cause.\n## It works for you but not for them\nYou are signed in and they are not. Open the public link in a private window to see exactly what a respondent sees.",
        "updated": "2026-10-26",
        "related": [
          "form-password",
          "publish-share",
          "no-responses"
        ]
      },
      {
        "id": "plan-not-showing",
        "title": "I paid but my plan has not changed",
        "summary": "What to check when a payment went through and the app still shows the old plan.",
        "body": "Polar tells Livoform the moment a payment goes through, so a new plan usually shows within seconds of returning from checkout.\n## Check with Polar\nOpen Settings → Plan and select Check with Polar. Livoform asks Polar directly and applies whatever it finds.\n## Is it the right company?\nPlans belong to companies. If you paid while another company was open, the plan is on that one. Check with Polar says so when it finds a plan on another company; switch company with the menu beside the logo to see it.\n## Still on the old plan\nIf you were charged and nothing shows, contact us with the email you paid with. We will match the payment and put it right.",
        "related": [
          "billing",
          "invoices",
          "add-company"
        ],
        "updated": "2026-09-30"
      },
      {
        "id": "domain-not-working",
        "title": "My custom domain is not working",
        "summary": "The usual reasons a domain stays on Waiting for DNS, and how to fix each one.",
        "body": "Settings → Company → Custom domains shows each domain’s state, the exact record to add, and what public DNS shows right now. Select Check again after any change.\n## You typed the whole domain in Host\nMost DNS providers add your domain for you. For forms.acme.com, type only forms in the Host or Name field, not forms.acme.com.\n## There is already a record with that name\nA name can have only one CNAME, and a CNAME cannot sit next to an A record. Delete or edit the old record.\n## Your DNS is on Cloudflare\nSet the record to DNS only (the grey cloud). The orange proxy hides the record from Livoform.\n## You changed nameservers recently\nAdd the record where the domain’s nameservers point now, not at your old host. The setup guide shows the current nameservers.\n## It has been more than a day\nRemove the domain, add it again, and check the record matches exactly. If it still will not connect, contact us.\n## It worked, then stopped\nIf the company moved to Free, visits to your domain go on to the matching livoform.com link. Custom domains are part of {plan:domains}.",
        "related": [
          "custom-domain",
          "email-domain",
          "cannot-open"
        ],
        "updated": "2026-09-30"
      }
    ],
    "group": "Account and troubleshooting"
  }
];

export const HELP_ARTICLES: (HelpArticle & { category: HelpCategory })[] =
  HELP_CATEGORIES.flatMap((category) =>
    category.articles.map((a) => ({ ...a, category })),
  );

export function helpArticle(id: string) {
  return HELP_ARTICLES.find((a) => a.id === id) ?? null;
}

const drawn = new Map<boolean, { categories: HelpCategory[]; articles: (HelpArticle & { category: HelpCategory })[] }>();

/** The help centre with its plan names worked out, for whether Core is on sale. */
export function helpFor(core: boolean) {
  let out = drawn.get(core);
  if (!out) {
    const categories = withPlans(HELP_CATEGORIES, core);
    out = { categories, articles: categories.flatMap((category) => category.articles.map((a) => ({ ...a, category }))) };
    drawn.set(core, out);
  }
  const { categories, articles } = out;
  return { categories, articles, article: (id: string) => articles.find((a) => a.id === id) ?? null };
}
