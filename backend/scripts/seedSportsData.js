require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Team = require("../api/models/Team");
const Game = require("../api/models/Game");
const FeaturedEvent = require("../api/models/FeaturedEvent");
const { teams, games, featuredEvents } = require("../api/data/sportsSeed");

function teamKey(team) {
  return `${team.league}:${team.abbreviation}`;
}

async function seedSportsData() {
  await connectDB();

  await Promise.all([
    Team.deleteMany({}),
    Game.deleteMany({}),
    FeaturedEvent.deleteMany({}),
  ]);

  const insertedTeams = await Team.insertMany(teams);
  const teamMap = new Map(insertedTeams.map((team) => [teamKey(team), team._id]));

  const gameDocs = games.map((game) => ({
    ...game,
    awayTeam: teamMap.get(game.awayTeam),
    homeTeam: teamMap.get(game.homeTeam),
  }));

  await Promise.all([
    Game.insertMany(gameDocs),
    FeaturedEvent.insertMany(featuredEvents),
  ]);

  console.log(`Seeded ${insertedTeams.length} teams, ${gameDocs.length} games, and ${featuredEvents.length} featured events.`);
}

seedSportsData()
  .then(() => mongoose.connection.close())
  .catch((error) => {
    console.error("Sports seed failed:", error);
    mongoose.connection.close().finally(() => process.exit(1));
  });
