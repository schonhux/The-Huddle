const express = require("express");
const jwt = require("jsonwebtoken");
const Favorite = require("../models/Favorite");
const FeaturedEvent = require("../models/FeaturedEvent");
const Game = require("../models/Game");
const User = require("../models/User");
const Watchlist = require("../models/Watchlist");

const router = express.Router();
const geminiModel = process.env.GEMINI_MODEL || "gemini-2.5-flash";

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

async function attachOptionalUser(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-secret-change-me");
    req.user = await User.findById(decoded.id).select("-passwordHash");
  } catch {
    req.user = null;
  }

  return next();
}

function gamePopulateQuery(query) {
  return query
    .populate("awayTeam", "name shortName abbreviation league city conference division primaryColor secondaryColor")
    .populate("homeTeam", "name shortName abbreviation league city conference division primaryColor secondaryColor");
}

function watchlistPopulateQuery(query) {
  return query.populate({
    path: "game",
    populate: [
      { path: "awayTeam", select: "name shortName abbreviation league city conference division primaryColor secondaryColor" },
      { path: "homeTeam", select: "name shortName abbreviation league city conference division primaryColor secondaryColor" },
    ],
  });
}

function teamLabel(team) {
  return team?.abbreviation || team?.shortName || team?.name || "TBD";
}

function fullTeamName(team) {
  return team?.name || team?.shortName || team?.abbreviation || "TBD";
}

function formatTime(value) {
  if (!value) {
    return "time TBD";
  }

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Chicago",
  }).format(new Date(value));
}

function computedStatus(item) {
  if (!item) return "scheduled";
  if (item.status === "final" || item.status === "offseason") return item.status;

  const now = Date.now();
  const startsAt = item.startsAt ? new Date(item.startsAt).getTime() : Number.NaN;
  const endsAt = item.endsAt ? new Date(item.endsAt).getTime() : Number.NaN;
  const gameWindow = 4 * 60 * 60 * 1000;

  if (Number.isFinite(endsAt) && endsAt < now) return "final";
  if (Number.isFinite(startsAt) && startsAt <= now) {
    return startsAt + gameWindow >= now ? "live" : "final";
  }

  return item.status || "scheduled";
}

function formatGame(game) {
  const item = typeof game.toObject === "function" ? game.toObject() : game;
  const matchup = `${teamLabel(item.awayTeam)} at ${teamLabel(item.homeTeam)}`;
  const stageText = item.stage || "";

  return {
    id: String(item._id),
    type: "game",
    league: item.league,
    title: item.title,
    matchup,
    awayTeam: fullTeamName(item.awayTeam),
    homeTeam: fullTeamName(item.homeTeam),
    awayAbbreviation: teamLabel(item.awayTeam),
    homeAbbreviation: teamLabel(item.homeTeam),
    awayTeamId: item.awayTeam?._id ? String(item.awayTeam._id) : "",
    homeTeamId: item.homeTeam?._id ? String(item.homeTeam._id) : "",
    startsAt: item.startsAt,
    displayTime: formatTime(item.startsAt),
    venue: item.venue || "Venue TBD",
    broadcast: item.broadcast || "Broadcast TBD",
    status: computedStatus(item),
    stage: stageText,
    summary: item.summary || "",
    storyline: item.storyline || "",
    tags: item.tags || [],
    priority: item.priority || 5,
    context: [
      item.league,
      item.title,
      matchup,
      stageText,
      item.summary,
      item.storyline,
      (item.tags || []).join(" "),
    ].filter(Boolean).join(" | "),
  };
}

function formatEvent(event) {
  const item = typeof event.toObject === "function" ? event.toObject() : event;

  return {
    id: String(item._id),
    type: "event",
    league: item.league,
    title: item.title,
    matchup: item.title,
    startsAt: item.startsAt,
    displayTime: formatTime(item.startsAt),
    venue: item.venue || item.location || "Venue TBD",
    broadcast: item.broadcast || "Broadcast TBD",
    status: computedStatus(item),
    stage: item.eventType || "event",
    summary: item.summary || "",
    storyline: item.fieldNotes || "",
    tags: item.tags || [],
    priority: item.priority || 5,
    context: [
      item.league,
      item.title,
      item.eventType,
      item.venue,
      item.location,
      item.summary,
      item.fieldNotes,
      (item.tags || []).join(" "),
    ].filter(Boolean).join(" | "),
  };
}

function normalize(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function questionTokens(question) {
  return normalize(question).split(" ").filter((token) => token.length > 2);
}

function textOverlap(tokens, text) {
  const source = new Set(normalize(text).split(" ").filter(Boolean));
  return tokens.reduce((score, token) => score + (source.has(token) ? 7 : 0), 0);
}

function requestedLeague(question) {
  const text = normalize(question);
  return ["NBA", "MLB", "NHL", "NFL", "PGA"].find((league) => text.split(" ").includes(league.toLowerCase())) || "";
}

function leagueQuestionScore(item, league) {
  if (!league) return 0;
  return item.league === league ? 85 : -45;
}

function startsSoonScore(item) {
  const startsAt = new Date(item.startsAt).getTime();
  if (!Number.isFinite(startsAt)) return 0;

  const hoursAway = (startsAt - Date.now()) / 36e5;
  if (hoursAway >= -4 && hoursAway <= 36) return 22;
  if (hoursAway > 36 && hoursAway <= 168) return 12;
  if (item.status === "live") return 28;
  return 0;
}

function stakesScore(item) {
  const text = normalize(`${item.stage} ${item.summary} ${item.storyline} ${(item.tags || []).join(" ")}`);
  let score = 0;

  /* Completed games should almost never be the top recommendation */
  if (item.status === "final") return -80;
  if (item.status === "offseason") score -= 15;

  if (text.includes("playoff") || text.includes("semifinal")) score += 20;
  if (text.includes("elimination") || text.includes("leads 3 1")) score += 15;
  if (text.includes("series tied") || text.includes("rivalry")) score += 10;
  if (text.includes("if necessary")) score += 5;
  if (item.league === "NBA" || item.league === "NHL") score += 10;
  if (item.league === "MLB") score += 5;
  if (item.league === "PGA") score += 6;

  return score;
}

function savedScore(item, favoriteTeamIds, watchlistGameIds) {
  let score = 0;

  if (favoriteTeamIds.has(item.awayTeamId) || favoriteTeamIds.has(item.homeTeamId)) {
    score += 35;
  }

  if (watchlistGameIds.has(item.id)) {
    score += 28;
  }

  return score;
}

function rankBoard(items, question, favoriteTeamIds, watchlistGameIds) {
  const tokens = questionTokens(question);
  const league = requestedLeague(question);

  return items
    .map((item) => ({
      ...item,
      relevanceScore:
        100 - item.priority * 3 +
        startsSoonScore(item) +
        stakesScore(item) +
        savedScore(item, favoriteTeamIds, watchlistGameIds) +
        leagueQuestionScore(item, league) +
        textOverlap(tokens, item.context),
      savedTeamMatch: favoriteTeamIds.has(item.awayTeamId) || favoriteTeamIds.has(item.homeTeamId),
      watchlistMatch: watchlistGameIds.has(item.id),
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
}

function formatFavorite(favorite) {
  if (!favorite.team) return "Favorite team unavailable";
  return `${favorite.team.name} (${favorite.team.league}) priority ${favorite.priority || 1}; notes: ${favorite.notes || "none"}`;
}

function formatWatchlist(entry) {
  if (!entry.game) return "Watchlist game unavailable";
  const game = formatGame(entry.game);
  return `${game.matchup} (${game.league}) status ${entry.status || "planned"}; notes: ${entry.notes || "none"}`;
}

function bettingStyleAngle(item) {
  const text = normalize(`${item.stage} ${item.summary} ${item.storyline}`);

  if (text.includes("okc wins") || text.includes("swept") || text.includes("closed the series")) {
    return "OKC closed this one out — the Thunder were the better team wire to wire. File this as context for the next round.";
  }

  if (text.includes("series tied")) {
    return "Lean toward watchability over a side: tied series, pressure possessions, and late-game volatility.";
  }

  if (text.includes("elimination") || text.includes("leads 3 1")) {
    return "Lean toward the team with the series lead, but flag the opponent's urgency as the upset angle.";
  }

  if (item.league === "MLB") {
    return "Use this as a matchup angle, not a betting line: rivalry, ballpark, and broadcast value are the clean read until starters are added.";
  }

  if (item.league === "PGA") {
    return "Tournament angle: prioritize weekend broadcast windows and leaderboard movement instead of team matchup logic.";
  }

  return "Best angle is watch value: stakes, saved-team relevance, and start time make this worth the board.";
}

function buildFallbackAnswer(question, rankedItems, favorites, watchlist) {
  const lowerQuestion = normalize(question);
  const top = rankedItems[0];
  const second = rankedItems[1];
  const third = rankedItems[2];

  if (!top) {
    return "No games on the board right now. Add some games through the admin panel, then ask me what's worth watching.";
  }

  // Team-specific queries — search for the team in context
  const teamKeywords = [
    "okc", "thunder", "lakers", "lal", "celtics", "bos", "yankees", "nyy", "dodgers", "lad",
    "cavaliers", "cle", "pistons", "det", "wolves", "timberwolves", "min", "spurs", "sas",
    "knicks", "nyk", "sixers", "76ers", "phi", "cubs", "chc", "rangers", "tex",
    "brewers", "mil", "braves", "atl", "rays", "red sox", "mets", "nym", "orioles", "bal",
    "phillies", "astros", "hou", "mariners", "sea", "giants",
    "avalanche", "col", "wild", "hurricanes", "car", "flyers", "golden knights", "vgk",
    "ducks", "ana", "canadiens", "mtl", "sabres", "buf",
    "chiefs", "49ers",
  ];
  const matchedTeamKeyword = teamKeywords.find((keyword) => lowerQuestion.includes(keyword));
  if (matchedTeamKeyword) {
    const teamGame = rankedItems.find((item) => normalize(item.context).includes(matchedTeamKeyword));
    if (teamGame) {
      const statusNote = teamGame.status === "final"
        ? `This one is final. ${teamGame.stage || teamGame.summary}`
        : `${teamGame.stage || teamGame.league} — ${teamGame.displayTime} on ${teamGame.broadcast}.`;
      return [
        `${teamGame.matchup}: ${statusNote}`,
        teamGame.summary || teamGame.storyline,
        `Angle: ${bettingStyleAngle(teamGame)}`,
      ].filter(Boolean).join("\n");
    }
  }

  // Betting / odds / angle questions — only recommend live/upcoming games
  if (lowerQuestion.includes("bet") || lowerQuestion.includes("odds") || lowerQuestion.includes("angle") || lowerQuestion.includes("gambl")) {
    const liveItems = rankedItems.filter((item) => item.status !== "final" && item.status !== "offseason");
    const pick = liveItems[0] || top;
    const alt = liveItems[1] || second;
    return [
      `Best angle on the board: ${pick.matchup}.`,
      `${pick.stage || pick.league}: ${pick.summary || pick.storyline}`,
      bettingStyleAngle(pick),
      alt ? `Second look: ${alt.matchup} — ${alt.stage || alt.summary}.` : "",
    ].filter(Boolean).join("\n");
  }

  // Playoff / stakes / energy questions
  if (lowerQuestion.includes("playoff") || lowerQuestion.includes("energy") || lowerQuestion.includes("stakes") || lowerQuestion.includes("intense")) {
    const playoff = rankedItems.find((item) => item.status !== "final" && normalize(`${item.stage} ${item.tags?.join(" ")}`).includes("playoff")) || rankedItems.find((item) => item.status !== "final") || top;
    return [
      `Highest-stakes matchup: ${playoff.matchup}.`,
      `${playoff.stage || "Playoff card"} — ${playoff.displayTime} on ${playoff.broadcast}.`,
      playoff.summary,
      `Why this one: ${playoff.storyline || bettingStyleAngle(playoff)}`,
    ].filter(Boolean).join("\n");
  }

  // Schedule / time / when questions
  if (lowerQuestion.includes("when") || lowerQuestion.includes("time") || lowerQuestion.includes("schedule") || lowerQuestion.includes("tonight") || lowerQuestion.includes("today")) {
    const upcoming = rankedItems.filter((item) => item.status === "scheduled" || item.status === "live").slice(0, 3);
    if (upcoming.length === 0) {
      return `No upcoming games on the board right now. The slate has ${rankedItems.length} total matchups, but they are all marked as final or offseason.`;
    }
    return [
      `Here's what's coming up:`,
      ...upcoming.map((item) => `${item.matchup} (${item.league}) — ${item.displayTime} on ${item.broadcast} at ${item.venue}.`),
      upcoming.length > 1 ? `\nTop pick: ${upcoming[0].matchup} for ${upcoming[0].stage || "the strongest slate fit"}.` : "",
    ].filter(Boolean).join("\n");
  }

  // "What's live" questions
  if (lowerQuestion.includes("live") || lowerQuestion.includes("happening now") || lowerQuestion.includes("right now")) {
    const liveGames = rankedItems.filter((item) => item.status === "live");
    if (liveGames.length === 0) {
      return `Nothing is live on the board right now. Next up: ${top.matchup} at ${top.displayTime} on ${top.broadcast}.`;
    }
    return [
      `Live right now:`,
      ...liveGames.slice(0, 3).map((item) => `${item.matchup} (${item.league}) — ${item.stage || item.summary} on ${item.broadcast}.`),
    ].join("\n");
  }

  // League-specific questions
  const askedLeague = requestedLeague(question);
  if (askedLeague) {
    const leagueItems = rankedItems.filter((item) => item.league === askedLeague).slice(0, 3);
    if (leagueItems.length === 0) {
      return `No ${askedLeague} matchups on the board right now.`;
    }
    return [
      `${askedLeague} slate (${leagueItems.length} matchup${leagueItems.length > 1 ? "s" : ""}):`,
      ...leagueItems.map((item) => `${item.matchup} — ${item.stage || item.status} at ${item.displayTime}. ${item.summary}`),
      `\nTop pick: ${leagueItems[0].matchup}. ${bettingStyleAngle(leagueItems[0])}`,
    ].filter(Boolean).join("\n");
  }

  // Default: best watch recommendation — skip finished games
  const liveTop = rankedItems.find((item) => item.status !== "final" && item.status !== "offseason") || top;
  const liveSecond = rankedItems.filter((item) => item.status !== "final" && item.status !== "offseason")[1] || second;
  return [
    `Best watch on the board: ${liveTop.matchup}.`,
    `${liveTop.stage || liveTop.league} — ${liveTop.displayTime} on ${liveTop.broadcast}.`,
    liveTop.summary || liveTop.storyline,
    `Why: ${liveTop.savedTeamMatch ? "includes one of your favorite teams" : liveTop.watchlistMatch ? "already in your watchlist" : "strongest mix of stakes, timing, and league relevance"}.`,
    liveSecond ? `Also worth a look: ${liveSecond.matchup} (${liveSecond.league}) — ${liveSecond.stage || liveSecond.summary}.` : "",
    favorites.length ? `\nUsing your favorites: ${favorites.slice(0, 2).map(formatFavorite).join("; ")}.` : "",
  ].filter(Boolean).join("\n");
}

function buildGeminiPrompt(question, rankedItems, favorites, watchlist) {
  const contextLines = rankedItems.slice(0, 12).map((item, index) => (
    `${index + 1}. ${item.matchup} | ${item.league} | ${item.status} | ${item.stage} | ${item.displayTime} | ${item.venue} | ${item.broadcast} | ${item.summary} | ${item.storyline} | market angle: ${bettingStyleAngle(item)}`
  ));

  const hasFavorites = favorites.length > 0;
  const hasWatchlist = watchlist.length > 0;

  return [
    "You are Huddle AI — the matchup assistant for The Huddle, a five-league sports dashboard (NBA, MLB, NHL, NFL, PGA).",
    "",
    "RULES:",
    "- Answer ONLY from the slate context below. Never invent scores, injuries, betting lines, or facts not in the context.",
    "- If the user asks about a team or game not on the slate, say so clearly instead of guessing.",
    "- If the user asks who will win, give a careful lean based on series/stage context and note it is not guaranteed.",
    "- Write in a confident, conversational sports-analyst tone — like an ESPN segment, not a textbook.",
    "- Structure: 3-5 short lines. Lead with the direct answer, then supporting context (time, venue, broadcast, stage).",
    "- If the user has favorites or watchlist items, weave that into your answer naturally (e.g. 'Your saved team X is playing...').",
    "- Never start with 'Based on the context' or similar AI preamble. Jump straight into the sports answer.",
    "- For schedule/time questions, include the day, time, and broadcast channel.",
    "- For PGA events, reference the course, key competitors, and broadcast window.",
    "- For completed games (status: final), clearly state the result and what it means going forward. NEVER recommend a final game as something to watch or bet on.",
    "- When asked 'what to watch' or 'what to bet on', ONLY recommend games with status 'scheduled' or 'live'. Skip any game marked 'final'.",
    "",
    `USER QUESTION: ${question}`,
    "",
    "CURRENT SLATE:",
    ...contextLines,
    "",
    hasFavorites ? `USER FAVORITES: ${favorites.map(formatFavorite).join(" | ")}` : "USER FAVORITES: none saved",
    hasWatchlist ? `USER WATCHLIST: ${watchlist.map(formatWatchlist).join(" | ")}` : "USER WATCHLIST: none saved",
  ].join("\n");
}

async function askGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || typeof fetch !== "function") return "";

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 800,
      },
    }),
  });

  if (!response.ok) {
    return "";
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n").trim() || "";
}

function isUsableAiAnswer(answer) {
  const text = String(answer || "").trim();
  if (text.length < 60) return false;
  if (text.endsWith(":")) return false;
  if (/i don.t have|no (data|information|context)/i.test(text)) return false;

  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return lines.length >= 1 && text.split(/[.!?]+/).filter((line) => line.trim()).length >= 2;
}

router.post("/assistant/matchup", attachOptionalUser, asyncHandler(async (req, res) => {
  const question = String(req.body?.question || "").trim();

  if (!question) {
    return res.status(400).json({ message: "Ask a question about the slate first." });
  }

  const userId = req.user?._id;
  const [games, events, favorites, watchlist] = await Promise.all([
    gamePopulateQuery(Game.find()).sort({ priority: 1, startsAt: 1 }).limit(40),
    FeaturedEvent.find().sort({ priority: 1, startsAt: 1 }).limit(8),
    userId
      ? Favorite.find({ user: userId }).populate("team", "name shortName abbreviation league conference division").sort({ priority: 1 }).limit(12)
      : Promise.resolve([]),
    userId
      ? watchlistPopulateQuery(Watchlist.find({ user: userId }).sort({ priority: 1 }).limit(12))
      : Promise.resolve([]),
  ]);

  const favoriteTeamIds = new Set(favorites.map((favorite) => String(favorite.team?._id || "")));
  const watchlistGameIds = new Set(watchlist.map((entry) => String(entry.game?._id || "")));
  const boardItems = [
    ...games.map(formatGame),
    ...events.map(formatEvent),
  ];
  const rankedItems = rankBoard(boardItems, question, favoriteTeamIds, watchlistGameIds);
  const prompt = buildGeminiPrompt(question, rankedItems, favorites, watchlist);
  let geminiAnswer = "";

  try {
    geminiAnswer = await askGemini(prompt);
  } catch {
    geminiAnswer = "";
  }

  const usableGeminiAnswer = isUsableAiAnswer(geminiAnswer) ? geminiAnswer : "";
  const answer = usableGeminiAnswer || buildFallbackAnswer(question, rankedItems, favorites, watchlist);

  res.json({
    answer,
    aiEnabled: Boolean(usableGeminiAnswer),
    mode: usableGeminiAnswer ? "gemini-2.5-flash" : "context-engine",
    recommendedGames: rankedItems.filter((item) => item.status !== "final").slice(0, 5).map((item) => ({
      id: item.id,
      type: item.type,
      league: item.league,
      matchup: item.matchup,
      title: item.title,
      stage: item.stage,
      status: item.status,
      startsAt: item.startsAt,
      displayTime: item.displayTime,
      broadcast: item.broadcast,
      venue: item.venue,
      summary: item.summary,
      savedTeamMatch: item.savedTeamMatch,
      watchlistMatch: item.watchlistMatch,
      relevanceScore: Math.round(item.relevanceScore),
      marketAngle: bettingStyleAngle(item),
    })),
    retrievedContext: rankedItems.slice(0, 6).map((item) => ({
      type: item.type,
      league: item.league,
      title: item.title,
      stage: item.stage,
    })),
    marketAngles: rankedItems.filter((item) => item.status !== "final").slice(0, 3).map((item) => ({
      id: item.id,
      matchup: item.matchup,
      lean: bettingStyleAngle(item),
    })),
    disclaimer: "Huddle AI uses your MongoDB slate, favorites, and watchlist. Market-style angles are analysis context only, not real betting odds or gambling advice.",
  });
}));

module.exports = router;
