import * as journeyDomain from "../../domain/journey.ts";
import type {
  Actions,
  ControllerContext,
  FormHandlers,
} from "../../domain/types.ts";
import { createHoursController } from "../../features/locations/hours-controller.ts";
import { createPaymentsController } from "../../features/payments/controller.ts";
import { createRegistrationController } from "../../features/registration/controller.ts";
import { createFieldController } from "./fields.ts";
import { createFlowScope } from "./scope.ts";

export function createJourneyController(ctx: ControllerContext) {
  const scope = createFlowScope(ctx);
  const controllers = [
    createRegistrationController(scope),
    createHoursController(scope),
    createPaymentsController(scope),
  ];
  const actions: Actions = {};
  const forms: FormHandlers = {};
  for (const controller of controllers) {
    Object.assign(actions, controller.actions);
    Object.assign(forms, controller.forms);
  }
  let previousRoute = "";
  function before(route: string, section = "") {
    const destination = route + "/" + section;
    if (
      destination !== previousRoute &&
      route === "identidad" &&
      ["tributarios", "locales", "banca"].includes(section)
    )
      scope.journey().step = ["tributarios", "locales", "banca"].indexOf(
        section,
      );
    previousRoute = destination;
    if (route === "nueva-cuenta-bancaria" && !scope.journey().bankEditor)
      scope.journey().bankEditor = journeyDomain.clone(
        journeyDomain.initial().bank,
      );
  }
  async function submit(form: HTMLFormElement, button: HTMLElement | null) {
    const handler = forms[form.id];
    if (!handler) return false;
    await handler(form, button);
    return true;
  }
  return { before, ...createFieldController(scope), submit, actions };
}
export type JourneyController = ReturnType<typeof createJourneyController>;
