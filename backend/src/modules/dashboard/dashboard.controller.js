// Admin dashboard request handlers.
import * as dashboardService from './dashboard.service.js';
import { catchAsync } from '../../utils/catchAsync.js';
import { ok } from '../../utils/ApiResponse.js';

export const counts = catchAsync(async (req, res) => ok(res, await dashboardService.getCounts()));
export const dashboard = catchAsync(async (req, res) => ok(res, await dashboardService.getDashboard()));
export const earnings = catchAsync(async (req, res) => ok(res, await dashboardService.getEarnings(req.valid.query)));
