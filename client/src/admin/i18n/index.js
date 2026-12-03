// Admin Bangla dictionary: one file per area under ./bn, merged here.
import shared from '@/shared/i18n/bn';
import common from './bn/common';
import ui from './bn/ui';
import auth from './bn/auth';
import ops from './bn/ops';
import content from './bn/content';
import products from './bn/products';

export const ADMIN_BN = { ...shared, ...common, ...ui, ...auth, ...ops, ...content, ...products };
