import React, { useEffect, useState } from "react";
import { Cookies } from "meteor/ostrio:cookies";
import {
  Button,
  Typography,
  Box,
  Container,
  Grid,
  makeStyles,
  useTheme,
  Link,
  Snackbar,
  useMediaQuery,
  Slide,
  Card,
  CardContent,
  CardActions,
  CardHeader,
  CardMedia,
} from "@material-ui/core";

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const useStyles = makeStyles((theme) => ({
  card: {
    width: "100%",
    borderRadius: 25,
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(3),
  },
  header: {
    color: theme.palette.type === "light" ? "#2050E9" : "#28A6ED",
    paddingBottom: 0,
    "& .MuiCardHeader-title": {
      fontSize: "1rem",
    },
  },
  message: {
    color: theme.palette.type === "light" ? "#424242" : "#92A4C5",
    padding: theme.spacing(1.5),
    fontSize: "0.9rem",
  },
  button: {
    color: "#fff",
    backgroundColor:
      theme.palette.type === "light"
        ? theme.palette.primary.light
        : theme.palette.primary.dark,
  },
  footer: {
    fontSize: ".9rem",
    paddingTop: theme.spacing(4),
    backgroundColor: theme.palette.type === "light" ? "#fff" : "#151c2b",
    color: theme.palette.type === "light" ? "#646464" : "#92A4C5",
  },
  grid: {
    display: "flex",
    alignItems: "center",
  },
}));

const CookieConsent = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const cookies = new Cookies();
  const opts = {};
  opts.maxAge = 31536000 / 2;
  const [showConsent, setShowConsent] = useState(
    !cookies.get("_cookie_consent")
  );

  const handleClick = (event, reason) => {
    if (reason !== "clickaway") {
      cookies.set("_cookie_consent", "true", opts);
      setShowConsent(false);
    }
  };

  useEffect(() => {
    if (cookies.get("_cookie_consent") === undefined) {
      setShowConsent(true);
    } else {
      setShowConsent(false);
    }
    return () => {};
  }, [cookies.get("_cookie_consent")]);

  const classes = useStyles();

  return showConsent ? (
    <Snackbar
      open={open}
      TransitionComponent={Transition}
      keepMounted
      elevation={0}
      style={{ width: "100%", bottom: 0 }}
      onClose={handleClick}
    >
      <Card elevation={0} style={{ display: "flex", borderRadius: 0 }}>
        {!isMobile && (
          <CardMedia
            style={{ width: "256px", marginRight: 56 }}
            image={
              theme.palette.type === "light"
                ? "cookie_light.png"
                : "cookie_dark.png"
            }
            title="Live from space album cover"
          />
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: !isMobile ? "50%" : "100%",
          }}
        >
          <CardHeader title={"Use of cookies"} className={classes.header} />
          <CardContent className={classes.message}>
            We use cookies and stores them on your computer. Some cookies are
            essential, others help us to improve your experience by providing
            insights into how the site is being used.
          </CardContent>
          <CardActions>
            <Button
              onClick={handleClick}
              color="inherit"
              className={classes.button}
            >
              Accept
            </Button>
          </CardActions>
        </div>
      </Card>
    </Snackbar>
  ) : null;
};

const Footer = () => {
  const classes = useStyles();
  return (
    <Box component="footer" color="default" className={classes.footer}>
      <Container maxWidth="lg">
        <Grid container className={classes.grid}>
          <Grid item>
            <Box mb={2}>
              <Typography variant="caption" style={{ fontSize: "inherit" }}>
                The services are provided “as is” and “as available” without
                warranties of any kind. We do not guarantee, represent or
                warrant that your use of our service will be uninterrupted,
                timely, secure or error-free. We do not warrant that the results
                that may be obtained from the use of the service will be
                accurate or reliable. You agree that from time to time we may
                remove the service for indefinite periods of time or cancel the
                service at any time, without notice to you. You expressly agree
                that your use of, or inability to use, the service is at your
                sole risk. The service and all products and services delivered
                to you through the service are (except as expressly stated by
                us) provided 'as is' and 'as available' for your use, without
                any representation, warranties or conditions of any kind, either
                express or implied, including all implied warranties or
                conditions of merchantability, merchantable quality, fitness for
                a particular purpose, durability, title, and non-infringement.
                All information should be independently verified before making
                an investment or delegation decision and/or submitting for the
                tax or other reporting.
              </Typography>
            </Box>
          </Grid>
          <Grid item>
            <Box mb={2}>
              <Typography align="left" style={{ fontSize: "inherit" }}>
                <Link target="_blank" color="inherit" href="/">
                  near-staking.com
                </Link>{" "}
                &copy; 2020 - {new Date().getFullYear()} Copyright. All Rights
                Reserved.
              </Typography>
            </Box>
          </Grid>
        </Grid>
        <CookieConsent />
      </Container>
    </Box>
  );
};

export default Footer;
