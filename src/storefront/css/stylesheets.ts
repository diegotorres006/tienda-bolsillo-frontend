// Declara el orden de la cascada; lo comparten la compilación y las pruebas de estilos.

export const stylesheetGroups = {
  styles: [
    "base.css",
    "layout.css",
    "forms.css",
    "dialogs.css",
    "responsive.css",
    "components.css",
  ],
  flow: ["flow.css"],
  landing: ["landing.css"],
  registration: ["registration.css"],
} as const;
