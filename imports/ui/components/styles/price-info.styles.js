import { makeStyles } from "@material-ui/core";
import { red } from "@material-ui/core/colors";

const useStyles = makeStyles((theme) => ({
  root: {
    flexGrow: 1,
    "& > .fa": {
      margin: theme.spacing(2),
    },
  },
  card: {
    width: "100%",
    borderRadius: 16,
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  table: {
    width: "100%",
    borderRadius: 12,
  },
  cellTitle: {
    fontSize: "1rem",
    lineHeight: "2rem",
    letterSpacing: ".1rem",
    color: "#5b6a87",
  },
  divider: {
    marginBottom: 10,
    marginTop: 10,
  },
  grid: {
    marginTop: 10,
  },
  mobileBox: {
    minWidth: "196px",
    "@media (max-width: 600px)": {
      minWidth: "126px",
    },
  },
  currencySelector: {
    [theme.breakpoints.down("sm")]: {
      fontSize: 12,
    },
  },
  mobileGrid: {
    "@media (max-width: 600px)": {
      display: "flex",
      flexDirection: "row",
      flexWrap: "wrap",
      width: "100%",
    },
  },
  mobileGridCell: {
    "@media (max-width: 600px)": {
      width: "50%",
      minWidth: "50%",
    },
    borderTop:
      theme.palette.type === "light"
        ? "1px solid #f5f5f5"
        : "1px solid #0d121e",
    borderBottom:
      theme.palette.type === "light"
        ? "1px solid #f5f5f5"
        : "1px solid #0d121e",
  },
  priceChangeUp: {
    color: theme.palette.table.success.main,
    fontSize: 16,
    marginLeft: 5,
  },
  priceChangeDown: {
    color: red[theme.palette.type === "light" ? 700 : 500],
    fontSize: 18,
    marginLeft: 5,
  },
}));

export { useStyles };
