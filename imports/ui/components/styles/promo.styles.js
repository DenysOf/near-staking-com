import { makeStyles } from "@material-ui/core";
import { isMobile } from "react-device-detect";

const useStyles = makeStyles((theme) => ({
  card: {
    width: "100%",
    borderRadius: 16,
    paddingBottom: theme.spacing(3),
  },
  divider: {
    marginBottom: 10,
    marginTop: 10,
  },
  grid: {
    marginTop: 15,
  },
  gridTitle: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingLeft: "13px",
  },
  gridTitleBox: {
    display: "flex",
    flexDirection: "column",
    marginRight: theme.spacing(5),
    "@media (max-width: 600px)": {
      minWidth: "50%",
      width: "50%",
      flexWrap: "wrap",
      marginRight: 0,
    },
  },
  gridTitleBoxItem: {
    fontSize: 12,
    color: "#5b6a87",
  },
  percentage: {
    display: "flex",
    alignSelf: "flex-end",
    color: theme.palette.primary.contrastText,
    fontSize: !isMobile ? "1rem" : "0.75rem",
    marginLeft: theme.spacing(2),
    marginRight: theme.spacing(2),
  },
  times: {
    fontSize: !isMobile ? "2rem" : "1rem",
    fontWeight: [500],
  },
  timeLetter: {
    fontSize: !isMobile ? "1.5rem" : "0.75rem",
    fontWeight: "normal",
    marginRight: theme.spacing(2),
  },
  scale: {
    width: "25%",
    height: "25px",
    borderRight:
      theme.palette.type === "light"
        ? "1px solid #ffffff"
        : "1px solid #151c2b",
    marginTop: "-20px",
    position: "relative",
    float: "left",
  },
}));

export { useStyles };
