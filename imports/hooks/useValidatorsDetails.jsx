import { useTracker } from "meteor/react-meteor-data";
import { ValidatorsDetails } from "../api/models";

export const useValidatorsDetails = () =>
  useTracker(() => {
    const subscription = Meteor.subscribe("ValidatorsDetails");
    const allValidatorsDetails = ValidatorsDetails.find({}).fetch();
    const meteorStatus = Meteor.status();

    return {
      allValidatorsDetails: allValidatorsDetails,
      isPoolsLoading: !subscription.ready(),
      meteorStatus: meteorStatus,
    };
  }, []);
