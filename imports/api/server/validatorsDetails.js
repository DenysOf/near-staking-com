import { ValidatorsDetails, ValidatorStats } from "../models";
import { createAsynchronousTask, getPoolDetailsByPoolId } from "./near";
import { Meteor } from "meteor/meteor";
import moment from "moment";

export const updateValidators = async () => {
  const stats = await ValidatorStats.findOneAsync({}, { sort: { blockHeight: -1 } });
  if (stats?.validators) {
    for (const validator of stats.validators) {
      const validatorExist = await ValidatorsDetails.findOneAsync({
        account_id: validator.account_id,
      });

      if (!validatorExist) {
        await ValidatorsDetails.updateAsync(
          { account_id: validator.account_id },
          {
            account_id: validator.account_id,
            details: null,
            isVerified: false,
            provider: null,
            last_update: Date.now(),
          },
          { upsert: true }
        );
      }
    }
  }
};

export const updateValidatorsDetails = async () => {
  const validators = await ValidatorsDetails.find(
    {},
    { sort: { last_update: 1 } }
  ).fetchAsync();

  if (validators) {
    const diff = (a, b) => {
      return a.diff(b, "minutes");
    };
    const filteredValidators = validators
      .filter((item1) => !item1?.details)
      .filter((item2) => diff(moment(), moment(item2.last_update)) > 60);

    for (const validator of filteredValidators) {
      const details = await getPoolDetailsByPoolId(validator.account_id);

      const storedValidator = await ValidatorsDetails.findOneAsync({
        account_id: validator.account_id,
      });

      if (storedValidator) {
        await ValidatorsDetails.updateAsync(
          { account_id: storedValidator.account_id },
          {
            account_id: storedValidator.account_id,
            isVerified: storedValidator.isVerified,
            provider: storedValidator.provider,
            details,
            last_update: Date.now()
          },
        );
      }
    }
  }
};

if (Meteor.isServer) {
  createAsynchronousTask("Update Providers", "every 1 min", updateValidators);
  createAsynchronousTask("Update Providers Details", "every 5 min", updateValidatorsDetails);
}
