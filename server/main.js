import { Meteor } from "meteor/meteor";
import "../imports/api/nearf";
import "../imports/api/server/coingecko";
import "../imports/api/server/near";
import "../imports/api/server/validatorsDetails";
import "../imports/api/server/stakingrewards-api";
import "../imports/api/server/rest-balances-api";
import "../imports/api/server/rest-staking-stats-api";
import { SyncedCron } from "meteor/quave:synced-cron";

Meteor.startup(() => {
  SyncedCron.start();
});
