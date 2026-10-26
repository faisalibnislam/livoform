# Formkit for Zapier

The official Zapier app: **New Response** (a trigger, sent the moment a response arrives) and **Find Response** (a search).

It talks to API v2 (`formkit.app/api/v2`) with an account's API key, made in Settings → Developers with *Read your forms* and *Read responses* ticked. The trigger subscribes with `POST /api/v2/hooks` and unsubscribes with `DELETE /api/v2/hooks/{id}`; sending responses on is part of Pro, like every webhook.

## Publishing (Formkit's team)

1. `npm install -g zapier-platform-cli` and `zapier login` with the Formkit Zapier account.
2. In this folder: `npm install`, then `zapier register "Formkit"` the first time.
3. `zapier push` uploads a private version to test in a Zap.
4. `npx zapier-platform-cli validate` runs Zapier's own publishing checks; they should all pass.
5. When it works end to end, submit it for review from the Zapier developer platform.

### Before submitting for review

Zapier checks these by hand, so they are not in the code:

- **Live test Zaps.** One Zap per trigger and search, each turned on with at least one successful run. Keep them and their history; reviewers ask to see them.
- **A test account** for `integration-testing@zapier.com` on Pro (the trigger needs webhooks), not a trial, with a form that has responses.
- **Listing:** name `Formkit`; homepage `https://formkit.app`; description: *Formkit is a form builder for making forms, quizzes and surveys, and collecting the responses.*
- **API docs:** `https://formkit.app/help/api`.
- **Team:** at least one admin with an `@formkit.app` or company email address.

Each form's questions show up as their own fields in Zapier (read from `GET /api/v2/forms/{id}`), so a Zap can map them before the form has any responses. Test responses and live ones have the same fields.

`npm test` checks how responses are flattened and how the fields are named.
