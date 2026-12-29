/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as adminAsk from "../adminAsk.js";
import type * as adminCompanies from "../adminCompanies.js";
import type * as adminReports from "../adminReports.js";
import type * as adminTally from "../adminTally.js";
import type * as agents from "../agents.js";
import type * as ai from "../ai.js";
import type * as aiLogic from "../aiLogic.js";
import type * as aiReply from "../aiReply.js";
import type * as aiSafety from "../aiSafety.js";
import type * as aiUsage from "../aiUsage.js";
import type * as analytics from "../analytics.js";
import type * as apiResponses from "../apiResponses.js";
import type * as apiV2 from "../apiV2.js";
import type * as approvals from "../approvals.js";
import type * as auth from "../auth.js";
import type * as billing from "../billing.js";
import type * as blocks from "../blocks.js";
import type * as collaborators from "../collaborators.js";
import type * as comments from "../comments.js";
import type * as companies from "../companies.js";
import type * as connections from "../connections.js";
import type * as controls from "../controls.js";
import type * as credits from "../credits.js";
import type * as crons from "../crons.js";
import type * as devSeed from "../devSeed.js";
import type * as digests from "../digests.js";
import type * as domains from "../domains.js";
import type * as email from "../email.js";
import type * as emailDomains from "../emailDomains.js";
import type * as emails_authCode from "../emails/authCode.js";
import type * as emails_kit from "../emails/kit.js";
import type * as emails_response from "../emails/response.js";
import type * as emails_support from "../emails/support.js";
import type * as exports from "../exports.js";
import type * as files from "../files.js";
import type * as flags from "../flags.js";
import type * as formCheck from "../formCheck.js";
import type * as folders from "../folders.js";
import type * as formHelper from "../formHelper.js";
import type * as forms from "../forms.js";
import type * as handles from "../handles.js";
import type * as helpSignals from "../helpSignals.js";
import type * as history from "../history.js";
import type * as http from "../http.js";
import type * as importForm from "../importForm.js";
import type * as inbox from "../inbox.js";
import type * as insights from "../insights.js";
import type * as integrations from "../integrations.js";
import type * as logic from "../logic.js";
import type * as model_access from "../model/access.js";
import type * as model_aiForms from "../model/aiForms.js";
import type * as model_aiIntent from "../model/aiIntent.js";
import type * as model_aiMeter from "../model/aiMeter.js";
import type * as model_aiPolicy from "../model/aiPolicy.js";
import type * as model_aiPrices from "../model/aiPrices.js";
import type * as model_aiReply from "../model/aiReply.js";
import type * as model_apiAuth from "../model/apiAuth.js";
import type * as model_apiKeys from "../model/apiKeys.js";
import type * as model_appGuide from "../model/appGuide.js";
import type * as model_avatar from "../model/avatar.js";
import type * as model_builtinTemplates from "../model/builtinTemplates.js";
import type * as model_calc from "../model/calc.js";
import type * as model_callerIp from "../model/callerIp.js";
import type * as model_contacts from "../model/contacts.js";
import type * as model_draftForm from "../model/draftForm.js";
import type * as model_erase from "../model/erase.js";
import type * as model_exportSheet from "../model/exportSheet.js";
import type * as model_exportTickets from "../model/exportTickets.js";
import type * as model_flags from "../model/flags.js";
import type * as model_folders from "../model/folders.js";
import type * as model_forms from "../model/forms.js";
import type * as model_gemini from "../model/gemini.js";
import type * as model_grants from "../model/grants.js";
import type * as model_grid from "../model/grid.js";
import type * as model_handles from "../model/handles.js";
import type * as model_history from "../model/history.js";
import type * as model_identity from "../model/identity.js";
import type * as model_importParse from "../model/importParse.js";
import type * as model_inbox from "../model/inbox.js";
import type * as model_jumps from "../model/jumps.js";
import type * as model_keptFiles from "../model/keptFiles.js";
import type * as model_langs from "../model/langs.js";
import type * as model_logicCopy from "../model/logicCopy.js";
import type * as model_logicEval from "../model/logicEval.js";
import type * as model_logicOps from "../model/logicOps.js";
import type * as model_mailCaps from "../model/mailCaps.js";
import type * as model_money from "../model/money.js";
import type * as model_moreTemplates from "../model/moreTemplates.js";
import type * as model_oauthProfile from "../model/oauthProfile.js";
import type * as model_phishing from "../model/phishing.js";
import type * as model_places from "../model/places.js";
import type * as model_plans from "../model/plans.js";
import type * as model_providers from "../model/providers.js";
import type * as model_publicUrl from "../model/publicUrl.js";
import type * as model_push from "../model/push.js";
import type * as model_pwned from "../model/pwned.js";
import type * as model_questionTypes from "../model/questionTypes.js";
import type * as model_quiz from "../model/quiz.js";
import type * as model_rateLimit from "../model/rateLimit.js";
import type * as model_responseById from "../model/responseById.js";
import type * as model_responseCounts from "../model/responseCounts.js";
import type * as model_responseJson from "../model/responseJson.js";
import type * as model_responseSearch from "../model/responseSearch.js";
import type * as model_safeInput from "../model/safeInput.js";
import type * as model_scan from "../model/scan.js";
import type * as model_sealed from "../model/sealed.js";
import type * as model_security from "../model/security.js";
import type * as model_securityAlert from "../model/securityAlert.js";
import type * as model_sentry from "../model/sentry.js";
import type * as model_served from "../model/served.js";
import type * as model_sheet from "../model/sheet.js";
import type * as model_siteKnowledge from "../model/siteKnowledge.js";
import type * as model_spaces from "../model/spaces.js";
import type * as model_spamText from "../model/spamText.js";
import type * as model_standing from "../model/standing.js";
import type * as model_statuses from "../model/statuses.js";
import type * as model_submitArgs from "../model/submitArgs.js";
import type * as model_summary from "../model/summary.js";
import type * as model_team from "../model/team.js";
import type * as model_templateKit from "../model/templateKit.js";
import type * as model_templateSetup from "../model/templateSetup.js";
import type * as model_templates_extra from "../model/templates/extra.js";
import type * as model_templates_health from "../model/templates/health.js";
import type * as model_templates_legal from "../model/templates/legal.js";
import type * as model_templates_tech from "../model/templates/tech.js";
import type * as model_templates_trades from "../model/templates/trades.js";
import type * as model_themePresets from "../model/themePresets.js";
import type * as model_totp from "../model/totp.js";
import type * as model_turnstile from "../model/turnstile.js";
import type * as model_uploads from "../model/uploads.js";
import type * as model_validate from "../model/validate.js";
import type * as model_video from "../model/video.js";
import type * as model_visitor from "../model/visitor.js";
import type * as model_voice from "../model/voice.js";
import type * as model_webPush from "../model/webPush.js";
import type * as model_webauthn from "../model/webauthn.js";
import type * as moderationMail from "../moderationMail.js";
import type * as notifications from "../notifications.js";
import type * as oauth from "../oauth.js";
import type * as passkeys from "../passkeys.js";
import type * as payments from "../payments.js";
import type * as presence from "../presence.js";
import type * as publicForm from "../publicForm.js";
import type * as push from "../push.js";
import type * as pushSend from "../pushSend.js";
import type * as quiz from "../quiz.js";
import type * as rateLimits from "../rateLimits.js";
import type * as responses from "../responses.js";
import type * as restApi from "../restApi.js";
import type * as revenue from "../revenue.js";
import type * as security from "../security.js";
import type * as semantic from "../semantic.js";
import type * as siteAssistant from "../siteAssistant.js";
import type * as spaces from "../spaces.js";
import type * as sso from "../sso.js";
import type * as statuses from "../statuses.js";
import type * as support from "../support.js";
import type * as team from "../team.js";
import type * as templates from "../templates.js";
import type * as transcribe from "../transcribe.js";
import type * as translations from "../translations.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  adminAsk: typeof adminAsk;
  adminCompanies: typeof adminCompanies;
  adminReports: typeof adminReports;
  adminTally: typeof adminTally;
  agents: typeof agents;
  ai: typeof ai;
  aiLogic: typeof aiLogic;
  aiReply: typeof aiReply;
  aiSafety: typeof aiSafety;
  aiUsage: typeof aiUsage;
  analytics: typeof analytics;
  apiResponses: typeof apiResponses;
  apiV2: typeof apiV2;
  approvals: typeof approvals;
  auth: typeof auth;
  billing: typeof billing;
  blocks: typeof blocks;
  collaborators: typeof collaborators;
  comments: typeof comments;
  companies: typeof companies;
  connections: typeof connections;
  controls: typeof controls;
  credits: typeof credits;
  crons: typeof crons;
  devSeed: typeof devSeed;
  digests: typeof digests;
  domains: typeof domains;
  email: typeof email;
  emailDomains: typeof emailDomains;
  "emails/authCode": typeof emails_authCode;
  "emails/kit": typeof emails_kit;
  "emails/response": typeof emails_response;
  "emails/support": typeof emails_support;
  exports: typeof exports;
  files: typeof files;
  flags: typeof flags;
  formCheck: typeof formCheck;
  folders: typeof folders;
  formHelper: typeof formHelper;
  forms: typeof forms;
  handles: typeof handles;
  helpSignals: typeof helpSignals;
  history: typeof history;
  http: typeof http;
  importForm: typeof importForm;
  inbox: typeof inbox;
  insights: typeof insights;
  integrations: typeof integrations;
  logic: typeof logic;
  "model/access": typeof model_access;
  "model/aiForms": typeof model_aiForms;
  "model/aiIntent": typeof model_aiIntent;
  "model/aiMeter": typeof model_aiMeter;
  "model/aiPolicy": typeof model_aiPolicy;
  "model/aiPrices": typeof model_aiPrices;
  "model/aiReply": typeof model_aiReply;
  "model/apiAuth": typeof model_apiAuth;
  "model/apiKeys": typeof model_apiKeys;
  "model/appGuide": typeof model_appGuide;
  "model/avatar": typeof model_avatar;
  "model/builtinTemplates": typeof model_builtinTemplates;
  "model/calc": typeof model_calc;
  "model/callerIp": typeof model_callerIp;
  "model/contacts": typeof model_contacts;
  "model/draftForm": typeof model_draftForm;
  "model/erase": typeof model_erase;
  "model/exportSheet": typeof model_exportSheet;
  "model/exportTickets": typeof model_exportTickets;
  "model/flags": typeof model_flags;
  "model/folders": typeof model_folders;
  "model/forms": typeof model_forms;
  "model/gemini": typeof model_gemini;
  "model/grants": typeof model_grants;
  "model/grid": typeof model_grid;
  "model/handles": typeof model_handles;
  "model/history": typeof model_history;
  "model/identity": typeof model_identity;
  "model/importParse": typeof model_importParse;
  "model/inbox": typeof model_inbox;
  "model/jumps": typeof model_jumps;
  "model/keptFiles": typeof model_keptFiles;
  "model/langs": typeof model_langs;
  "model/logicCopy": typeof model_logicCopy;
  "model/logicEval": typeof model_logicEval;
  "model/logicOps": typeof model_logicOps;
  "model/mailCaps": typeof model_mailCaps;
  "model/money": typeof model_money;
  "model/moreTemplates": typeof model_moreTemplates;
  "model/oauthProfile": typeof model_oauthProfile;
  "model/phishing": typeof model_phishing;
  "model/places": typeof model_places;
  "model/plans": typeof model_plans;
  "model/providers": typeof model_providers;
  "model/publicUrl": typeof model_publicUrl;
  "model/push": typeof model_push;
  "model/pwned": typeof model_pwned;
  "model/questionTypes": typeof model_questionTypes;
  "model/quiz": typeof model_quiz;
  "model/rateLimit": typeof model_rateLimit;
  "model/responseById": typeof model_responseById;
  "model/responseCounts": typeof model_responseCounts;
  "model/responseJson": typeof model_responseJson;
  "model/responseSearch": typeof model_responseSearch;
  "model/safeInput": typeof model_safeInput;
  "model/scan": typeof model_scan;
  "model/sealed": typeof model_sealed;
  "model/security": typeof model_security;
  "model/securityAlert": typeof model_securityAlert;
  "model/sentry": typeof model_sentry;
  "model/served": typeof model_served;
  "model/sheet": typeof model_sheet;
  "model/siteKnowledge": typeof model_siteKnowledge;
  "model/spaces": typeof model_spaces;
  "model/spamText": typeof model_spamText;
  "model/standing": typeof model_standing;
  "model/statuses": typeof model_statuses;
  "model/submitArgs": typeof model_submitArgs;
  "model/summary": typeof model_summary;
  "model/team": typeof model_team;
  "model/templateKit": typeof model_templateKit;
  "model/templateSetup": typeof model_templateSetup;
  "model/templates/extra": typeof model_templates_extra;
  "model/templates/health": typeof model_templates_health;
  "model/templates/legal": typeof model_templates_legal;
  "model/templates/tech": typeof model_templates_tech;
  "model/templates/trades": typeof model_templates_trades;
  "model/themePresets": typeof model_themePresets;
  "model/totp": typeof model_totp;
  "model/turnstile": typeof model_turnstile;
  "model/uploads": typeof model_uploads;
  "model/validate": typeof model_validate;
  "model/video": typeof model_video;
  "model/visitor": typeof model_visitor;
  "model/voice": typeof model_voice;
  "model/webPush": typeof model_webPush;
  "model/webauthn": typeof model_webauthn;
  moderationMail: typeof moderationMail;
  notifications: typeof notifications;
  oauth: typeof oauth;
  passkeys: typeof passkeys;
  payments: typeof payments;
  presence: typeof presence;
  publicForm: typeof publicForm;
  push: typeof push;
  pushSend: typeof pushSend;
  quiz: typeof quiz;
  rateLimits: typeof rateLimits;
  responses: typeof responses;
  restApi: typeof restApi;
  revenue: typeof revenue;
  security: typeof security;
  semantic: typeof semantic;
  siteAssistant: typeof siteAssistant;
  spaces: typeof spaces;
  sso: typeof sso;
  statuses: typeof statuses;
  support: typeof support;
  team: typeof team;
  templates: typeof templates;
  transcribe: typeof transcribe;
  translations: typeof translations;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
