const express = require("express");
const Favorite = require("../models/Favorite");
const { protect } = require("../middleware/auth");

const router = express.Router();

function userFavorite(favorite) {
  return {
    id: favorite._id,
    user: favorite.user,
    team: favorite.team,
    notes: favorite.notes,
    priority: favorite.priority,
  };
}

router.post("/favorites", protect, async (req, res) => {
  try {
    const { team, notes, priority } = req.body;

    if (!team) {
      return res.status(400).json({
        message: "Team is required.",
      });
    }

    const favorite = await Favorite.create({
      user: req.user._id,
      team,
      notes,
      priority,
    });

    res.status(201).json({
      favorite: userFavorite(favorite),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not set favorite.",
      detail: error.message,
    });
  }
});

router.get("/favorites", protect, async (req, res) => {
  try {
    const favorites = await Favorite.find({
      user: req.user._id,
    }).populate("team");

    res.json({
      favorites: favorites.map(userFavorite),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch favorites.",
      detail: error.message,
    });
  }
});

router.put("/favorites/:id", protect, async (req, res) => {
  try {
    const { notes, priority } = req.body;

    const favorite = await Favorite.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!favorite) {
      return res.status(404).json({
        message: "Favorite not found.",
      });
    }

    if (notes !== undefined) favorite.notes = notes;
    if (priority !== undefined) favorite.priority = priority;

    await favorite.save();

    res.json({
      favorite: userFavorite(favorite),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not update favorite.",
      detail: error.message,
    });
  }
});

router.delete("/favorites/:id", protect, async (req, res) => {
  try {
    const favorite = await Favorite.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!favorite) {
      return res.status(404).json({
        message: "Favorite not found.",
      });
    }

    await favorite.deleteOne();

    res.json({
      message: "Favorite deleted successfully.",
    });

  } catch (error) {
    res.status(500).json({
      message: "Could not delete favorite.",
      detail: error.message,
    });
  }
});

module.exports = router;