const express = require("express");
const Team = require("../models/Team");
const Game = require("../models/Game");
const FeaturedEvent = require("../models/FeaturedEvent");
const { protect, requireRole } = require("../middleware/auth");

const router = express.Router();
const adminOnly = [protect, requireRole("admin")];

function normalizeLeague(value) {
  return value ? value.toUpperCase() : "";
}

function parseLimit(value, fallback = 50) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 100) : fallback;
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function gamePopulateQuery(query) {
  return query
    .populate("awayTeam", "name shortName abbreviation league city logoUrl primaryColor secondaryColor")
    .populate("homeTeam", "name shortName abbreviation league city logoUrl primaryColor secondaryColor");
}

function computedStatus(item) {
  if (!item) {
    return "scheduled";
  }

  if (item.status === "final" || item.status === "offseason") {
    return item.status;
  }

  const now = Date.now();
  const startsAt = item.startsAt ? new Date(item.startsAt).getTime() : Number.NaN;
  const endsAt = item.endsAt ? new Date(item.endsAt).getTime() : Number.NaN;
  const eventWindow = 4 * 60 * 60 * 1000;

  if (Number.isFinite(endsAt) && endsAt < now) {
    return "final";
  }

  if (Number.isFinite(startsAt) && startsAt <= now) {
    if (Number.isFinite(endsAt) && now <= endsAt) {
      return "live";
    }

    return startsAt + eventWindow >= now ? "live" : "final";
  }

  return item.status || "scheduled";
}

function withComputedStatus(document) {
  const item = typeof document.toObject === "function" ? document.toObject() : document;
  return {
    ...item,
    status: computedStatus(item),
  };
}

function cleanString(value) {
  return typeof value === "string" ? value.trim() : value;
}

function buildGamePayload(body) {
  const payload = {
    league: normalizeLeague(body.league),
    title: cleanString(body.title),
    gameType: body.gameType || "matchup",
    awayTeam: body.awayTeam || undefined,
    homeTeam: body.homeTeam || undefined,
    venue: cleanString(body.venue) || "",
    startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
    status: body.status || "scheduled",
    stage: cleanString(body.stage) || "",
    broadcast: cleanString(body.broadcast) || "",
    summary: cleanString(body.summary) || "",
    storyline: cleanString(body.storyline) || "",
    sourceLabel: cleanString(body.sourceLabel) || "Admin managed",
    imageUrl: cleanString(body.imageUrl) || "",
    priority: Number.isFinite(Number(body.priority)) ? Number(body.priority) : 5,
    tags: Array.isArray(body.tags)
      ? body.tags.map(cleanString).filter(Boolean)
      : String(body.tags || "")
        .split(",")
        .map(cleanString)
        .filter(Boolean),
  };

  return payload;
}

function buildTeamPayload(body) {
  return {
    name: cleanString(body.name),
    shortName: cleanString(body.shortName),
    abbreviation: cleanString(body.abbreviation)?.toUpperCase(),
    league: normalizeLeague(body.league),
    city: cleanString(body.city),
    logoUrl: cleanString(body.logoUrl) || "",
    primaryColor: cleanString(body.primaryColor) || "#101828",
    secondaryColor: cleanString(body.secondaryColor) || "#e5e7eb",
    conference: cleanString(body.conference) || "",
    division: cleanString(body.division) || "",
    active: body.active !== false,
  };
}

async function validateTeamPayload(payload, teamId = null) {
  if (!payload.name || !payload.shortName || !payload.abbreviation || !payload.city) {
    return "Team name, short name, abbreviation, and city are required.";
  }

  if (!["NBA", "MLB", "NHL", "NFL"].includes(payload.league)) {
    return "Use a supported team sport league.";
  }

  const existingTeam = await Team.findOne({
    league: payload.league,
    abbreviation: payload.abbreviation,
    ...(teamId ? { _id: { $ne: teamId } } : {}),
  });

  if (existingTeam) {
    return "That league and abbreviation already exists.";
  }

  return "";
}

async function validateGamePayload(payload) {
  if (!payload.league || !["NBA", "MLB", "NHL", "NFL"].includes(payload.league)) {
    return "Use a supported team sport league.";
  }

  if (!payload.title) {
    return "Game title is required.";
  }

  if (!payload.startsAt || Number.isNaN(payload.startsAt.getTime())) {
    return "Use a valid start date and time.";
  }

  if (payload.awayTeam || payload.homeTeam) {
    const teamIds = [payload.awayTeam, payload.homeTeam].filter(Boolean);
    const teams = await Team.find({ _id: { $in: teamIds }, league: payload.league });

    if (teams.length !== teamIds.length) {
      return "Selected teams must exist in the same league as the game.";
    }
  }

  if (payload.awayTeam && payload.homeTeam && String(payload.awayTeam) === String(payload.homeTeam)) {
    return "Away and home teams must be different.";
  }

  return "";
}

router.get("/teams", asyncHandler(async (req, res) => {
  const league = normalizeLeague(req.query.league);
  const search = req.query.search?.trim();
  const filter = {};

  if (league && league !== "ALL") {
    filter.league = league;
  }

  if (search) {
    filter.$or = [
      { name: new RegExp(search, "i") },
      { city: new RegExp(search, "i") },
      { shortName: new RegExp(search, "i") },
      { abbreviation: new RegExp(search, "i") },
    ];
  }

  const teams = await Team.find(filter).sort({ league: 1, city: 1, name: 1 });
  res.json({ teams });
}));

router.post("/teams", ...adminOnly, asyncHandler(async (req, res) => {
  const payload = buildTeamPayload(req.body);
  const validationMessage = await validateTeamPayload(payload);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const team = await Team.create(payload);
  res.status(201).json({ team });
}));

router.get("/teams/:id", asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  res.json({ team });
}));

router.put("/teams/:id", ...adminOnly, asyncHandler(async (req, res) => {
  const payload = buildTeamPayload(req.body);
  const validationMessage = await validateTeamPayload(payload, req.params.id);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const team = await Team.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });

  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  res.json({ team });
}));

router.delete("/teams/:id", ...adminOnly, asyncHandler(async (req, res) => {
  const linkedGames = await Game.countDocuments({
    $or: [{ awayTeam: req.params.id }, { homeTeam: req.params.id }],
  });

  if (linkedGames > 0) {
    return res.status(409).json({ message: "Team is used by games on the slate. Remove or update those games first." });
  }

  const deletedTeam = await Team.findByIdAndDelete(req.params.id);

  if (!deletedTeam) {
    return res.status(404).json({ message: "Team not found." });
  }

  res.json({ message: "Team removed from the directory." });
}));

router.get("/games", asyncHandler(async (req, res) => {
  const league = normalizeLeague(req.query.league);
  const limit = parseLimit(req.query.limit);
  const includePast = req.query.includePast === "true";
  const filter = {};

  if (league && league !== "ALL") {
    filter.league = league;
  }

  if (!includePast) {
    const now = new Date();
    const windowStart = new Date(now.getTime() - 6 * 60 * 60 * 1000);
    const windowEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    filter.$or = [
      { startsAt: { $gte: windowStart, $lte: windowEnd } },
      { status: "offseason" },
    ];
  }

  const games = await gamePopulateQuery(Game.find(filter))
    .sort({ priority: 1, startsAt: 1 })
    .limit(limit);

  res.json({ games: games.map(withComputedStatus) });
}));

router.post("/games", ...adminOnly, asyncHandler(async (req, res) => {
  const payload = buildGamePayload(req.body);
  const validationMessage = await validateGamePayload(payload);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const createdGame = await Game.create(payload);
  const game = await gamePopulateQuery(Game.findById(createdGame._id));

  res.status(201).json({ game });
}));

router.get("/games/:id", asyncHandler(async (req, res) => {
  const game = await gamePopulateQuery(Game.findById(req.params.id));

  if (!game) {
    return res.status(404).json({ message: "Game not found." });
  }

  res.json({ game: withComputedStatus(game) });
}));

router.put("/games/:id", ...adminOnly, asyncHandler(async (req, res) => {
  const payload = buildGamePayload(req.body);
  const validationMessage = await validateGamePayload(payload);

  if (validationMessage) {
    return res.status(400).json({ message: validationMessage });
  }

  const updatedGame = await Game.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });

  if (!updatedGame) {
    return res.status(404).json({ message: "Game not found." });
  }

  const game = await gamePopulateQuery(Game.findById(updatedGame._id));
  res.json({ game });
}));

router.delete("/games/:id", ...adminOnly, asyncHandler(async (req, res) => {
  const deletedGame = await Game.findByIdAndDelete(req.params.id);

  if (!deletedGame) {
    return res.status(404).json({ message: "Game not found." });
  }

  res.json({ message: "Game removed from the slate." });
}));

router.get("/events", asyncHandler(async (req, res) => {
  const league = normalizeLeague(req.query.league);
  const limit = parseLimit(req.query.limit);
  const filter = {};

  if (league && league !== "ALL") {
    filter.league = league;
  }

  const events = await FeaturedEvent.find(filter).sort({ priority: 1, startsAt: 1 }).limit(limit);
  res.json({ events: events.map(withComputedStatus) });
}));

router.get("/overview", asyncHandler(async (req, res) => {
  const [teamsCount, games, events] = await Promise.all([
    Team.countDocuments(),
    gamePopulateQuery(Game.find())
      .sort({ priority: 1, startsAt: 1 })
      .limit(8),
    FeaturedEvent.find().sort({ priority: 1, startsAt: 1 }).limit(4),
  ]);

  res.json({
    teamsCount,
    games: games.map(withComputedStatus),
    events: events.map(withComputedStatus),
    leagues: ["NBA", "MLB", "NHL", "NFL", "PGA"],
  });
}));

module.exports = router;
