import {useTracker} from "meteor/react-meteor-data";
import {Blocks} from "../api/models";

export const useBStats = () =>
    useTracker(() => {
        const subscription = Meteor.subscribe("Blocks");
        const bStats = Blocks.findOne({}, {sort: {blockHeight: -1}});
        const meteorStatus = Meteor.status();
        passed = false;

        return {
            bStats: bStats,
            isLoading: !subscription.ready(),
            meteorStatus: meteorStatus,
        };
    }, []);