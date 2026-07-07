const express = require("express");
const Watchlist = require("../models/Watchlist");
const { protect } = require("../middleware/auth");

const router = express.Router();

function withGameDetails(query) {
  return query.populate({
    path: "game",
    populate: [
      { path: "awayTeam" },
      { path: "homeTeam" },
    ],
  });
}

function setWatchlist(watchlist) {
  return {
    id: watchlist._id,
    user: watchlist.user,
    game: watchlist.game,
    notes: watchlist.notes,
    status: watchlist.status,
  };
}

router.post("/watchlist", protect, async (req, res) => {
  try {
    const { game, notes, status } = req.body;

    if (!game) {
      return res.status(400).json({
        message: "Game is required.",
      });
    }

    const existingWatchlist = await Watchlist.findOne({
      user: req.user._id,
      game,
    });

    if (existingWatchlist) {
      return res.status(409).json({
        message: "Game is already in your watchlist.",
      });
    }

    const watchlist = await Watchlist.create({
      user: req.user._id,
      game,
      notes,
      status,
    });

    const savedWatchlist = await withGameDetails(
      Watchlist.findById(watchlist._id),
    );

    res.status(201).json({
      watchlist: setWatchlist(savedWatchlist),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not add to watchlist.",
      detail: error.message,
    });
  }
});

router.get("/watchlist", protect, async (req, res) => {
  try {
    const watchlist = await withGameDetails(
      Watchlist.find({
        user: req.user._id,
      }),
    );

    res.json({
      watchlist: watchlist.map(setWatchlist),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch the watchlist.",
      detail: error.message,
    });
  }
});

router.put("/watchlist/:id", protect, async (req, res) => {
  try {
    const { notes, status } = req.body;

    const watchlist = await Watchlist.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!watchlist) {
      return res.status(404).json({
        message: "Watchlist entry not found.",
      });
    }

    if (notes !== undefined) watchlist.notes = notes;
    if (status !== undefined) watchlist.status = status;

    await watchlist.save();

    const updatedWatchlist = await withGameDetails(
      Watchlist.findById(watchlist._id),
    );

    res.json({
      watchlist: setWatchlist(updatedWatchlist),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not update watchlist.",
      detail: error.message,
    });
  }
});

router.delete("/watchlist/:id", protect, async (req, res) => {
  try {
    const watchlist = await Watchlist.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!watchlist) {
      return res.status(404).json({
        message: "Watchlist entry not found.",
      });
    }

    await watchlist.deleteOne();

    res.json({
      message: "Watchlist entry deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not delete watchlist entry.",
      detail: error.message,
    });
  }
});

module.exports = router;
