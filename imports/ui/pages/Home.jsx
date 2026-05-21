import React from "react";
//import { Meteor } from "meteor/meteor";
//import { useGlobalMutation, useGlobalState } from "../../container";
//import ArrowDropDown from "@material-ui/icons/ArrowDropDown";
import { EJSON } from "meteor/ejson";
import { Decimal } from "decimal.js";
import Navbar from "./Navbar";

import {
  //Card,
  Container,
  Grid,
  makeStyles,
  CssBaseline,
  //Box,
  //Button,
} from "@material-ui/core";
import TopBanner from "../components/Banners/TopBanner";
import { useValidatorsDetails } from "../../hooks/useValidatorsDetails";
import ValidatorsContainer from "../components/Validator/ValidatorsContainer";
import AccountMonitorContainer from "../components/AccountMonitor/AccountMonitorContainer";
import Promo from "../components/Promo/Promo";
import PriceInfo from "../components/PriceInfo/PriceInfo";

//const InputUserAccountMonitor = React.lazy(() => import('./UserAccountMonitor'));
EJSON.addType("Decimal", function fromJSONValue(json) {
  return !json.value ? json.value : new Decimal(json.value);
});

const Home = () => {
  const { allValidatorsDetails } = useValidatorsDetails();

  const useStyles = makeStyles((theme) => ({
    top: {
      backgroundColor: theme.palette.type === "light" ? "#f5f5f5" : "#0d121e",
    },
    root: {
      marginTop: 0,
    },
    card: {
      width: "100%",
      borderRadius: 16,
    },
    grid: {
      marginTop: 15,
      marginBottom: 25,
      "& .MuiGrid-item .MuiPaper-root .MuiGrid-root .MuiTableContainer-root": {
        background: theme.palette.type === "light" ? "#f5f5f5" : "#202839",
      },
    },
    gridItem: {
      marginTop: theme.spacing(3),
      marginBottom: theme.spacing(2),
    },
  }));
  /*const stateCtx = useGlobalState();
  const mutationCtx = useGlobalMutation();

  function Iframe(props) {
    return (
      <div
        dangerouslySetInnerHTML={{ __html: props.iframe ? props.iframe : "" }}
      />
    );
  }

  const iframe =
    '<iframe id="Iframe" frameBorder="0" width="100%" style="height: 358px; width: 100%;" ' +
    'scrolling="auto" src="' +
    Meteor.settings.public.nearweek_widget_url +
    "?colorTheme=" +
    stateCtx.config.darkMode +
    '"></iframe>';

  const handleHideNearWeekWidget = () => {
    mutationCtx.updateConfig({
      hideNearWeekWidget: !stateCtx.config.hideNearWeekWidget,
    });
  };*/

  const classes = useStyles();
  return (
    <div className={classes.top}>
      <CssBaseline>
        <Navbar />
        <TopBanner />
        <Container maxWidth="lg" className={classes.root}>
          <Grid container direction="row">
            <Grid item xs={12} mt={4}>
              <PriceInfo />
            </Grid>
          </Grid>
          <Grid container spacing={3} direction="row">
            <Grid item xs={12} className={classes.gridItem}>
              <Promo />
            </Grid>
          </Grid>
          {/*{!stateCtx.config.hideNearWeekWidget ? (
            <>
              <Grid container justifyContent="flex-end">
                <Box pb={1}>
                  <Button
                    onClick={handleHideNearWeekWidget}
                    size="small"
                    variant="outlined"
                    endIcon={<ArrowDropDown />}
                  >
                    Hide NEARWEEK widget
                  </Button>
                </Box>
              </Grid>
              <Grid container spacing={3} direction="row">
                <Grid item xs>
                  <Card elevation={0} className={classes.card}>
                    <Iframe iframe={iframe} />
                  </Card>
                </Grid>
              </Grid>
            </>
          ) : (
            <Grid container justifyContent="flex-end">
              <Box pt={1} pb={0}>
                <Button
                  onClick={handleHideNearWeekWidget}
                  size="small"
                  variant="outlined"
                  endIcon={<ArrowDropDown />}
                >
                  Show NEARWEEK widget
                </Button>
              </Box>
            </Grid>
          )}*/}
        </Container>
        <Container maxWidth="lg" className={classes.root}>
          <AccountMonitorContainer />
          <ValidatorsContainer allValidatorsDetails={allValidatorsDetails} />
        </Container>
      </CssBaseline>
    </div>
  );
};

export default Home;
