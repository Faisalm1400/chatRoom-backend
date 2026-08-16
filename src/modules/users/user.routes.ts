import { Router } from "express";

import { UserController } from "./user.controller";
import {
    searchUsersSchema,
  updateProfileSchema,
  userIdSchema,
} from "./user.validation";

import { authMiddleware } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";

const router = Router();

const usersController = new UserController();

router.use(authMiddleware);

router.get(
  "/me",
  usersController.getMe.bind(usersController),
);

router.patch(
  "/me",
  validate(updateProfileSchema),
  usersController.updateMe.bind(usersController),
);

router.get(
  "/search",
  validate(searchUsersSchema, "query"),
  usersController.searchUsers.bind(usersController),
);

router.get(
  "/:userId",
  validate(userIdSchema),
  usersController.getUser.bind(usersController),
);

export const userRouter = router;