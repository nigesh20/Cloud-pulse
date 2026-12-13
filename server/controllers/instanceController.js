const mongoose = require('mongoose');
const { Instance, STATUSES, REGIONS } = require('../models/Instance');

const SORT_MAP = {
  rate_asc: { hourlyRate: 1, createdAt: -1 },
  rate_desc: { hourlyRate: -1, createdAt: -1 },
  newest: { createdAt: -1 },
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/instances
 * Supports optional filters: ?status=running|stopped, ?region=..., ?search=..., ?sort=rate_asc|rate_desc|newest
 */
const getInstances = async (req, res, next) => {
  try {
    const { status, region, search, sort } = req.query;
    const filter = { user: req.user.id };

    if (status && STATUSES.includes(status)) {
      filter.status = status;
    }

    if (region && REGIONS.includes(region)) {
      filter.region = region;
    }

    if (search && typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { gpuType: regex },
        { tags: regex },
      ];
    }

    const sortOption = SORT_MAP[sort] || SORT_MAP.newest;
    const instances = await Instance.find(filter).sort(sortOption);

    return res.status(200).json({
      success: true,
      count: instances.length,
      data: instances,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/instances/summary
 * Aggregates total/active/stopped counts and hourly/daily/monthly burn projections.
 */
const getInstancesSummary = async (req, res, next) => {
  try {
    const matchStage = {
      user: new mongoose.Types.ObjectId(req.user.id),
    };
    if (req.query.region && REGIONS.includes(req.query.region)) {
      matchStage.region = req.query.region;
    }

    const aggregated = await Instance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalInstances: { $sum: 1 },
          activeCount: {
            $sum: { $cond: [{ $eq: ['$status', 'running'] }, 1, 0] },
          },
          stoppedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'stopped'] }, 1, 0] },
          },
          activeHourlyRate: {
            $sum: { $cond: [{ $eq: ['$status', 'running'] }, '$hourlyRate', 0] },
          },
        },
      },
    ]);

    if (aggregated.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          totalInstances: 0,
          activeCount: 0,
          stoppedCount: 0,
          activeHourlyRate: 0,
          projectedDailyCost: 0,
          projectedMonthlyCost: 0,
        },
      });
    }

    const row = aggregated[0];
    const activeHourlyRate = Number(row.activeHourlyRate.toFixed(2));
    const projectedDailyCost = Number((row.activeHourlyRate * 24).toFixed(2));
    const projectedMonthlyCost = Number((row.activeHourlyRate * 24 * 30).toFixed(2));

    return res.status(200).json({
      success: true,
      data: {
        totalInstances: row.totalInstances,
        activeCount: row.activeCount,
        stoppedCount: row.stoppedCount,
        activeHourlyRate,
        projectedDailyCost,
        projectedMonthlyCost,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/instances/:id
 */
const getInstanceById = async (req, res, next) => {
  try {
    const instance = await Instance.findOne({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!instance) {
      return res.status(404).json({
        success: false,
        message: 'Instance not found',
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: instance,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/instances
 */
const createInstance = async (req, res, next) => {
  try {
    const instance = await Instance.create({
      ...req.body,
      user: req.user.id,
    });
    return res.status(201).json({
      success: true,
      data: instance,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/instances/:id
 */
const updateInstance = async (req, res, next) => {
  try {
    const instance = await Instance.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      {
        new: true,
        runValidators: true,
        context: 'query',
      }
    );

    if (!instance) {
      return res.status(404).json({
        success: false,
        message: 'Instance not found',
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      data: instance,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/instances/:id
 */
const deleteInstance = async (req, res, next) => {
  try {
    const instance = await Instance.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!instance) {
      return res.status(404).json({
        success: false,
        message: 'Instance not found',
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Instance deleted successfully',
      data: { id: req.params.id },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getInstances,
  getInstancesSummary,
  getInstanceById,
  createInstance,
  updateInstance,
  deleteInstance,
};
