import { FungibleTokens } from "../api/models";
import { useTracker } from "meteor/react-meteor-data";

export const useFungibleTokens = () =>
  useTracker(() => {
    const subscription = Meteor.subscribe("FungibleTokens");
    const tokens = FungibleTokens.find().fetch({}, {sort: {symbol: 1}});

    return {
      ftTokens: tokens,
      isTokensLoading: !subscription.ready(),
    };
  }, []);
