import { Router } from "express";
import passport from "passport";
import { User } from "@port-of-mars/server/entity";
import { settings } from "@port-of-mars/server/settings";
import { getServices } from "@port-of-mars/server/services";
import { toUrl } from "@port-of-mars/server/util";
import { LOGIN_PAGE, CONSENT_PAGE, FREE_PLAY_LOBBY_PAGE } from "@port-of-mars/shared/routes";
import { isDevOrStaging } from "@port-of-mars/shared/settings";

const logger = settings.logging.getLogger(__filename);

export const authRouter = Router();

if (isDevOrStaging()) {
  authRouter.post("/login", passport.authenticate("local"), function (req, res) {
    res.cookie("connect.sid", req.sessionID, { signed: true });
    const sessionCookie = res.getHeader("set-cookie");
    logger.info("Test sign-in succeeded for user ID %d", (req.user as User).id);
    res.json({ user: req.user, sessionCookie });
  });
}

authRouter.get("/logout", function (req, res, next) {
  req.logout(function (err) {
    if (err) {
      return next(err);
    }
    return res.json({ user: {} });
  });
});

authRouter.get("/google", passport.authenticate("google", { scope: ["email", "profile"] }));

authRouter.get(
  "/google/callback",
  passport.authenticate("google", {
    successRedirect: "/auth/google/success",
    failureRedirect: "/auth/google/failure",
  })
);

authRouter.get("/google/failure", function (req, res) {
  logger.warn("Google sign-in failed");
  res.redirect(toUrl(LOGIN_PAGE));
});

authRouter.get("/google/success", function (req, res) {
  if (req.user) {
    const user = req.user as User;
    if (!user.isActive) {
      logger.warn("Google sign-in rejected for inactive user ID %d", user.id);
      res.redirect(toUrl(LOGIN_PAGE));
    } else if (getServices().account.isRegisteredAndValid(user)) {
      res.redirect(toUrl(FREE_PLAY_LOBBY_PAGE));
    } else {
      logger.info("Google sign-in sent user ID %d to registration", user.id);
      res.redirect(toUrl(CONSENT_PAGE));
    }
  } else {
    logger.warn("Google sign-in completed without a user");
    res.redirect(toUrl(LOGIN_PAGE));
  }
});
