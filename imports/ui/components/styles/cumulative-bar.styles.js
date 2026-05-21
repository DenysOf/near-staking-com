import { makeStyles } from "@material-ui/core";

const useStyles = makeStyles(() => ({
  bar: {
    width: "100%",
    height: "100%",
    position: "absolute",
    left: "0px",
    top: "0px",
  },
  mobileViewBar: {
    top: "24px !important",
  },
  cellWrapper: {
    height: "100%",
    width: "100%",
    display: "flex",
  },
  chartContainer: {
    display: "flex",
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  mobileViewStakeNumber: {
    padding: "0 !important",
    justifyContent: "flex-start !important",
  },
  chart: {
    backgroundColor: (props) => (props.declined ? "#ff4d4d" : "#429572"),
  },
  stakeNumber: {
    top: "0px",
    position: "absolute",
    height: "100%",
    width: "100%",
    padding: "5px",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    fontSize: "14px",
    "& > span": {
      minWidth: "52px",
      padding: 16,
    },
  },
}));

export { useStyles };
