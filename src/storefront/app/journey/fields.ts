// Actualiza los datos del recorrido, los catálogos y las vistas previas de adjuntos.

import * as domain from "../../domain/base.ts";
import { institutionType } from "../../features/banking/institutions.ts";
import type { BankAccount, Local } from "../../domain/types.ts";
import type { FormControl } from "../../ui/dom.ts";
import type { FlowScope } from "./scope.ts";
import { loadLocationCatalog } from "../../features/registration/service.ts";
export function createFieldController(scope: FlowScope) {
  const { ctx, state, journey, get, set, current } = scope;
  function input(el: FormControl) {
    const name = el.name || "";
    if (el.closest("#flow-tax-form") && name === "businessName") {
      state().business.businessName = el.value;
      if (state().registrationRequested) state().signupPayload = undefined;
      return true;
    }
    if (/^(tax|locals|bank|bankEditor|adDraft)\./.test(name)) {
      set(
        journey(),
        name,
        el instanceof HTMLInputElement && el.type === "checkbox"
          ? el.checked
          : el.value,
      );
      return true;
    }
    return false;
  }
  function change(el: FormControl) {
    if (/^(bank|bankEditor)\.bank$/.test(el.name)) {
      input(el);
      const account = get<BankAccount>(journey(), el.name.split(".")[0]);
      account.institutionType = institutionType(account.bank);
      if (account.institutionType !== "Banco") account.accountType = "Ahorro";
      ctx.render({ focus: false, field: el.id });
      return true;
    }
    if (el instanceof HTMLInputElement && el.dataset.flowFile) {
      const file = el.files?.[0];
      if (!file) return true;
      const path = el.dataset.flowFile,
        photo = el.accept === "image/jpeg,image/png",
        error = domain.fileError(file, photo ? "photo" : "document");
      if (error) {
        ctx.showErrors({ [path]: error });
        return true;
      }
      const meta = { name: file.name, type: file.type, size: file.size },
        key = path === "paymentReceipt" ? "receipt:" + current()?.id : path;
      if (ctx.previews[key]) URL.revokeObjectURL(ctx.previews[key]);
      delete ctx.previews[key];
      ctx.previews[key] = URL.createObjectURL(file);
      ctx.localFiles[key] = file;
      if (path === "paymentReceipt") {
        const order = current();
        if (order) order.receipt = meta;
      } else set(journey(), path, meta);
      delete state().errors[path];
      ctx.render({ focus: false });
      return true;
    }
    if (el.id === "subscription-local") {
      journey().subscriptionLocal = el.value;
      ctx.render({ focus: false });
      return true;
    }
    if (el.id === "payment-method") {
      const order = current();
      if (order) order.method = "transfer";
      ctx.render({ focus: false });
      return true;
    }
    if (
      el.name === "tax.personType" ||
      /^(bank|bankEditor)\.institutionType$/.test(el.name) ||
      /^locals\.\d+\.(provinceId|cantonId|parishId)$/.test(el.name) ||
      /^locals\.\d+\.hours\..+\.closed$/.test(el.name)
    ) {
      input(el);
      if (el.name.endsWith(".institutionType")) {
        const v = get<BankAccount>(journey(), el.name.split(".")[0]);
        v.bank = "";
        if (v.institutionType !== "Banco") v.accountType = "Ahorro";
      }
      if (/^locals\.\d+\.(provinceId|cantonId|parishId)$/.test(el.name)) {
        const v = get<Local>(
          journey(),
          el.name.split(".").slice(0, 2).join("."),
        );
        if (el.name.endsWith(".provinceId")) v.cantonId = "";
        if (!el.name.endsWith(".parishId")) v.parishId = "";
        v.point = null;
        if (el.name.endsWith(".cantonId")) void loadLocationCatalog(v, ctx);
      }
      ctx.render({ focus: false, field: el.id });
      return true;
    }
    return false;
  }
  return { input, change };
}
