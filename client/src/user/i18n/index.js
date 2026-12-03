// Website Bangla dictionary: one file per area under ./bn, merged here.
import shared from '@/shared/i18n/bn';
import common from './bn/common';
import home from './bn/home';
import shop from './bn/shop';
import order from './bn/order';
import account from './bn/account';

export const USER_BN = { ...shared, ...common, ...home, ...shop, ...order, ...account };
