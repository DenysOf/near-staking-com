import { makeStyles } from "@material-ui/core";

const useStyles = makeStyles((theme) => ({
  success: {
    color: "#4c9c7a",
    background: theme.palette.type === "light" ? "#d8f8ea" : "#2d384b",
    borderRadius: "2px",
    margin: "0 2px",
  },
  warning: {
    backgroundColor: theme.palette.warning.main,
  },
  error: {
    color: "#ff4d4d",
    backgroundColor: theme.palette.type === "light" ? "#ffe1e1" : "#2d384b",
    borderRadius: "2px",
    margin: "0 2px",
  },
  textError: {
    color: theme.palette.error.main,
    "& img": {
      filter:
        "invert(47%) sepia(78%) saturate(2841%) hue-rotate(332deg) brightness(107%) contrast(101%);",
      transform: "rotate(90deg)",
    },
  },
  textWarning: {
    color: theme.palette.warning.main,
  },
  textSuccess: {
    color: theme.palette.success.main,
    "& img": {
      filter:
        "invert(54%) sepia(55%) saturate(468%) hue-rotate(73deg) brightness(96%) contrast(90%);",
    },
  },
  contrastText: {
    color: theme.palette.primary.contrastText,
  },
  textAmber: {
    color: "#FFC107",
  },
  lineError: {
    display: "inline-flex",
    height: "100%",
    position: "absolute",
    left: "0",
    color: "#ff4d4d",
    background: theme.palette.table.error.main,
    top: "0",
    width: "3px",
    bottom: "0",
    flexWrap: "nowrap",
    alignItems: "flex-start",
    alignContent: "flex-start",
    justifyContent: "center",
    flexDirection: "column",
  },
  lineSuccess: {
    display: "inline-flex",
    height: "100%",
    position: "absolute",
    left: "0",
    color: "#429572",
    background: theme.palette.table.success.main,
    top: "0",
    width: "3px",
    bottom: "0",
    flexWrap: "nowrap",
    alignItems: "flex-start",
    alignContent: "flex-start",
    justifyContent: "center",
    flexDirection: "column",
  },
  lineWarning: {
    display: "inline-flex",
    height: "100%",
    position: "absolute",
    left: "0",
    background: theme.palette.warning.main,
    top: "0",
    width: "3px",
    bottom: "0",
    flexWrap: "nowrap",
    alignItems: "flex-start",
    alignContent: "flex-start",
    justifyContent: "center",
    flexDirection: "column",
  },
  highlight: {
    backgroundColor:
      theme.palette.type === "light"
        ? "rgba(0, 0, 0, 0.04)"
        : "rgba(255, 255, 255, 0.08)",
  },
  cellItem: {
    color: theme.palette.table.cell.main,
  },
  textGray: {
    color: "#445066",
  },
  mobileGrid: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
  },
  mobileGridCell: {
    display: "flex",
    flexDirection: "column",
    position: "relative",
    width: "50%",
  },
}));

export { useStyles };
