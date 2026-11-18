# CODING AGENTS: READ THIS FIRST

This is a handoff bundle from Claude Design (claude.ai/design).

A user mocked up designs in HTML/CSS/JS with an AI design tool, then exported this bundle so a coding agent can build them for real.

## What to do

Read the chat transcripts first. There are 10 chat transcript(s) in `chats/`. They hold the full back-and-forth between the user and the design assistant, so they show what the user wants and where they landed after iterating. The final HTML files are the output, but the intent is in the chats.

Read `project/Formkit Pricing.dc.html` in full. The user had this file open when they started the handoff, so it is almost certainly the main design they want built. Read it top to bottom without skimming. Then follow its imports: open every file it pulls in (shared components, CSS, scripts) so you understand how the pieces fit together before you start.

If anything is ambiguous, ask the user to confirm before you start building. Clarifying scope up front costs much less than building the wrong thing.

## About the design files

The designs are HTML/CSS/JS prototypes, not production code. Recreate them pixel for pixel in whatever technology suits the target codebase (React, Vue, native or anything else). Match the visual output, and copy the prototype's internal structure only if it happens to fit.

Don't render these files in a browser or take screenshots unless the user asks. The source spells out everything you need, including dimensions, colors and layout rules. Read the HTML and CSS directly; a screenshot won't tell you anything they don't.

## Bundle contents

- `README.md`: this file
- `chats/`: conversation transcripts (read these)
- `project/`: the `Formkit (with AI Agent)` project files (HTML prototypes, assets, components)
