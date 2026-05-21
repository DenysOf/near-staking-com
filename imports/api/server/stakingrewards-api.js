import { ValidatorsDetails } from "../models";
import { createAsynchronousTask } from "./near";
import { Meteor } from "meteor/meteor";

const STAKINGREWARDS_API_KEY = process.env.STAKINGREWARDS_API_KEY;

async function getVerifiedProviders() {
  const endpoint = "https://api.stakingrewards.com/public/query";
  const query = `
    {
      rewardOptions(where: 
        {inputAsset: {slugs: ["near-protocol"]}, 
          providers: {isVerified: true}, 
          typeKeys: ["pos"]}, 
          limit: 500, order: {metricKey_desc: "staked_tokens"}) {
        providers(limit: 1) {
          name,
          slug,
          isVerified
        }
        validators(limit: 100) {
          address
        }
      }
    }`;
  let rewardOptions = [];

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": STAKINGREWARDS_API_KEY,
    },
    body: JSON.stringify({ query }),
  });

  const result = await response.json();

  if (result?.data?.rewardOptions) {
    let stakingAddresses = new Set();
    for (const options of result.data.rewardOptions) {
      for (const { address } of options.validators) {
        if (address) {
          stakingAddresses.add({
            provider_name: options.providers[0].name,
            address: address,
            provider_slug: options.providers[0].slug,
          });
        }
      }
    }
    for (const [value] of stakingAddresses.entries()) {
      rewardOptions.push(value);
    }
  }

  return rewardOptions;
}

export const updateVerifiedProviders = async () => {
  const providers = await getVerifiedProviders();

  if (providers.length) {

    for (const provider of providers) {
      const validatorExist = await ValidatorsDetails.findOneAsync({
        account_id: provider.address,
      });

      if (validatorExist) {
        await ValidatorsDetails.updateAsync(
          { account_id: provider.address },
          {
            account_id: validatorExist.account_id,
            details: validatorExist.details,
            last_update: validatorExist.last_update,
            isVerified: true,
            provider,
          },
        );
      }
    }
  }
};

if (Meteor.isServer) {
  createAsynchronousTask("Pull Verified Providers", "every 1 hours", updateVerifiedProviders);
}
