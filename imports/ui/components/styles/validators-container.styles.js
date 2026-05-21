import { makeStyles } from "@material-ui/core";

const useStyles = makeStyles((theme) => ({
  top: {
    backgroundColor: theme.palette.type === "light" ? "#f5f5f5" : "#0d121e",
  },
  root: {
    marginTop: 25,
  },
  container: {
    marginTop: 25,
  },
  card: {
    width: "100%",
    borderRadius: 16,
  },
  grid: {
    marginTop: 15,
    marginBottom: 12,
    "& .MuiGrid-item .MuiPaper-root .MuiGrid-root .MuiTableContainer-root": {
      background: theme.palette.type === "light" ? "#f5f5f5" : "#202839",
    },
  },
  gridItem: {
    marginTop: theme.spacing(2),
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
  },
  line: {
    width: "100%",
    borderTop:
      theme.palette.type === "light"
        ? "1px solid #f5f5f5"
        : "1px solid #0d121e",
    marginTop: 16,
  },
  divider: {
    marginBottom: 15,
    marginTop: 10,
  },
  table: {
    width: "100%",
    borderRadius: "16px",
  },
  tableCellText: {
    color: theme.palette.table.cell.main,
  },
  cellTitle: {
    fontSize: "1rem",
    lineHeight: "2rem",
    letterSpacing: ".1rem",
    color: theme.palette.table.cell.main,
  },
  tableContrastText: {
    color: theme.palette.primary.contrastText,
  },
  tabs: {
    border: "1px solid",
    borderColor: theme.palette.type === "light" ? "#868686" : "#5B6A87",
    borderRadius: theme.spacing(0.75),
    "& .MuiTab-root:hover": {
      color: theme.palette.type === "light" ? "#646464" : "#fff",
    },
    "& .MuiTab-textColorPrimary": {
      color: theme.palette.type === "light" ? "#424242" : "#92A4C5",
    },
    "& .MuiTab-textColorPrimary.Mui-selected": {
      color: theme.palette.type === "light" ? "#424242" : "#92A4C5",
    },
    "& .MuiTab-textColorPrimary.Mui-selected:hover": {
      color: "#3f50b5",
    },
    "& .Mui-selected": {
      background: theme.palette.type === "light" ? "#E1E1E1" : "#2D384B",
      borderRadius: theme.spacing(0.75),
    },
  },
}));

export { useStyles };
