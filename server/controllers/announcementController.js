const Announcement = require('../models/Announcement');
const { escapeRegex } = require('../utils/regexHelper');

/**
 * List announcements (all active announcements, important first, then newest).
 * GET /api/announcements
 */
const getAnnouncements = async (req, res, next) => {
  try {
    const { importantOnly = '', category = '', search = '' } = req.query;
    const filter = { isActive: true };

    if (importantOnly === 'true') {
      filter.isImportant = true;
    }
    if (category) {
      filter.category = category;
    }
    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const announcements = await Announcement.find(filter)
      .populate({
        path: 'createdBy',
        select: 'email role employee',
        populate: { path: 'employee', select: 'firstName lastName designation' },
      })
      .sort({ isImportant: -1, publishedAt: -1 });

    res.json({
      success: true,
      count: announcements.length,
      data: announcements,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create and publish a company announcement (HR only).
 * POST /api/announcements
 */
const createAnnouncement = async (req, res, next) => {
  try {
    const { title, description, category = 'General', isImportant = false, publishedAt } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Announcement title and description are required.',
      });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      description: description.trim(),
      category,
      isImportant: Boolean(isImportant),
      publishedAt: publishedAt || new Date(),
      createdBy: req.user._id,
    });

    const populated = await Announcement.findById(announcement._id).populate({
      path: 'createdBy',
      select: 'email role employee',
      populate: { path: 'employee', select: 'firstName lastName designation' },
    });

    res.status(201).json({
      success: true,
      message: 'Announcement published successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an announcement (HR only).
 * PUT /api/announcements/:id
 */
const updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found.',
      });
    }

    const { title, description, category, isImportant, isActive } = req.body;
    if (title !== undefined) announcement.title = title.trim();
    if (description !== undefined) announcement.description = description.trim();
    if (category !== undefined) announcement.category = category;
    if (isImportant !== undefined) announcement.isImportant = Boolean(isImportant);
    if (isActive !== undefined) announcement.isActive = Boolean(isActive);

    await announcement.save();

    const populated = await Announcement.findById(announcement._id).populate({
      path: 'createdBy',
      select: 'email role employee',
      populate: { path: 'employee', select: 'firstName lastName designation' },
    });

    res.json({
      success: true,
      message: 'Announcement updated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete an announcement (HR only).
 * DELETE /api/announcements/:id
 */
const deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found.',
      });
    }

    await announcement.deleteOne();

    res.json({
      success: true,
      message: 'Announcement deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
