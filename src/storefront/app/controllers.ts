import type { Actions, FormHandlers } from "../domain/types.ts";
import { createAccountController } from "../features/account/controller.ts";
import { createLandingController } from "../features/landing/controller.ts";
import { createLocationController } from "../features/locations/controller.ts";
import { createNotificationsController } from "../features/notifications/controller.ts";
import { createProfileController } from "../features/profile/controller.ts";
import { createActivityController } from "../features/registration/activity-controller.ts";
import { createSharedActions } from "./actions.ts";
import { createJourneyController } from "./journey/controller.ts";
import type { AppRuntime } from "./runtime.ts";

export function createControllers(runtime: AppRuntime) {
  const flow = createJourneyController(runtime);
  const account = createAccountController(runtime);
  const controllers = [
    account,
    createLandingController(runtime),
    createProfileController(runtime),
    createNotificationsController(runtime),
    createActivityController(runtime),
    createLocationController(runtime),
  ];
  const actions: Actions = createSharedActions(runtime);
  const forms: FormHandlers = {};
  for (const controller of controllers) {
    Object.assign(actions, controller.actions);
    Object.assign(forms, controller.forms);
  }
  return { flow, account, actions, forms };
}
