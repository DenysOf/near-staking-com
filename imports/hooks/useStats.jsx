import {useTracker} from "meteor/react-meteor-data";
import {ValidatorStats} from "../api/models";

export const useStats = () =>
    useTracker(() => {
        let passed = false;
        const subscription = Meteor.subscribe("ValidatorStats");
        const stats = ValidatorStats.findOne({}, {sort: {blockHeight: -1}});
        const meteorStatus = Meteor.status();
        passed = false;

        return {
            stats: stats,
            isLoading: !subscription.ready(),
            meteorStatus: meteorStatus,
            passed,
        };
    }, []);

