"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import {
  probeEetConnectionAction,
  removeEetCertAction,
  updateEetConfigAction,
  uploadEetCertAction,
  type EetSettingsFormState,
} from "@/app/(app)/settings/eet/actions";
import { CsrfField } from "@/components/csrf-field";
import { Switch } from "@/components/ui/switch";
import type { TenantSettings } from "@/lib/settings/schema";

const fieldClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export function EetSettingsForm({
  csrf,
  settings,
  hasCert,
}: {
  csrf: string;
  settings: TenantSettings;
  hasCert: boolean;
}) {
  const router = useRouter();
  const [configState, configAction] = useActionState<
    EetSettingsFormState,
    FormData
  >(updateEetConfigAction, {});
  const [uploadState, uploadAction] = useActionState<
    EetSettingsFormState,
    FormData
  >(uploadEetCertAction, {});
  const [removeState, removeAction] = useActionState<
    EetSettingsFormState,
    FormData
  >(removeEetCertAction, {});
  const [probeState, probeAction] = useActionState<
    EetSettingsFormState,
    FormData
  >(probeEetConnectionAction, {});

  const [environment, setEnvironment] = useState<"playground" | "production">(
    settings.eetPlayground === false ? "production" : "playground"
  );
  const [autoSend, setAutoSend] = useState(settings.eetAutoSend);

  const feedback =
    configState.error ||
    uploadState.error ||
    removeState.error ||
    (configState.success || uploadState.success || removeState.success
      ? "Uloženo."
      : undefined);

  useEffect(() => {
    if (configState.success || uploadState.success || removeState.success) {
      router.refresh();
    }
  }, [configState.success, uploadState.success, removeState.success, router]);

  useEffect(() => {
    setEnvironment(
      settings.eetPlayground === false ? "production" : "playground"
    );
    setAutoSend(settings.eetAutoSend);
  }, [settings.eetPlayground, settings.eetAutoSend]);

  return (
    <div className="mx-auto w-full max-w-lg space-y-8">
      {feedback && (
        <p
          className={
            feedback === "Uloženo."
              ? "text-sm text-green-700 dark:text-green-400"
              : "text-sm text-destructive"
          }
        >
          {feedback}
        </p>
      )}

      <form action={configAction} className="space-y-4 rounded-lg border border-border p-4">
        <CsrfField token={csrf} />
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Číslo evidenční jednotky</span>
          <input
            name="eetPremiseId"
            defaultValue={settings.eetPremiseId}
            className={fieldClass}
            inputMode="numeric"
            placeholder="21"
            required
          />
          <span className="block text-xs text-muted-foreground">
            Najdeš v DIS+ u evidenční jednotky (provozovny). Do zprávy jde jako{" "}
            <span className="font-mono">id_jednotky</span>.
          </span>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Označení pokladního zařízení</span>
          <input
            name="eetRegisterId"
            defaultValue={settings.eetRegisterId}
            className={fieldClass}
            placeholder="CVAKNITO"
            required
          />
          <span className="block text-xs text-muted-foreground">
            Zvolíš sám (1–20 znaků) — na portálu FS se nehledá. Musí být unikátní
            v rámci evidenční jednotky (
            <span className="font-mono">id_pokl</span>).
          </span>
        </label>
        <fieldset className="space-y-2 text-sm">
          <legend className="font-medium">Prostředí EET</legend>
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-accent/40">
            <input
              type="radio"
              name="eetEnvironment"
              value="playground"
              className="mt-0.5"
              checked={environment === "playground"}
              onChange={() => setEnvironment("playground")}
            />
            <span>
              Playground (test)
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Certifikát z testovací sady FS. POK není ostrá evidence.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-accent/40">
            <input
              type="radio"
              name="eetEnvironment"
              value="production"
              className="mt-0.5"
              checked={environment === "production"}
              onChange={() => setEnvironment("production")}
            />
            <span>
              Ostrý provoz
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Pokladní certifikát z DIS+ / portálu Finanční správy (to, co máš
                nyní nahráno).
              </span>
            </span>
          </label>
        </fieldset>
        <div className="flex items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-medium">Odesílat do EET automaticky</p>
            <p className="text-xs text-muted-foreground">
              Po zaplacení účtenky (hotově nebo spárovanou platbou).
            </p>
          </div>
          <Switch
            checked={autoSend}
            onCheckedChange={setAutoSend}
            aria-label="Odesílat do EET automaticky po zaplacení"
          />
          <input type="hidden" name="eetAutoSend" value={autoSend ? "on" : "off"} />
        </div>
        <SubmitButton label="Uložit nastavení EET" pendingLabel="Ukládám…" />
      </form>

      <section className="space-y-3 rounded-lg border border-dashed border-border p-4">
        <h2 className="text-sm font-medium">Spojení se serverem GFŘ</h2>
        <p className="text-xs text-muted-foreground">
          Testuje jen HTTPS z VPS (bez odeslání tržby). Ostrý provoz z Hetzneru
          často padá na TLS — pak nastav v Coolify env{" "}
          <span className="font-mono">EET_HTTPS_PROXY</span> nebo požádej FS o
          whitelist IP <span className="font-mono">178.105.182.205</span>.
        </p>
        <form action={probeAction}>
          <CsrfField token={csrf} />
          <SubmitButton
            label="Otestovat spojení EET"
            pendingLabel="Testuji…"
          />
        </form>
        {probeState.probeMessage ? (
          <p className="text-sm text-muted-foreground" role="status">
            {probeState.probeMessage}
          </p>
        ) : null}
      </section>

      <section className="space-y-3 rounded-lg border border-border p-4">
        <h2 className="text-sm font-medium">Certifikát (.p12)</h2>
        <p className="text-xs text-muted-foreground">
          {environment === "production"
            ? "Pro ostrý provoz musí být nahrán pokladní certifikát z DIS+. Playground s tímto certem nefunguje."
            : "Pro Playground je potřeba testovací .p12 z dokumentace EET na eet.gov.cz — ne ostrý certifikát z DIS+."}
        </p>
        {hasCert ? (
          <dl className="space-y-1 text-sm">
            <div>
              <dt className="text-muted-foreground">Stav</dt>
              <dd>Nahrán</dd>
            </div>
            {settings.eetCertSubject ? (
              <div>
                <dt className="text-muted-foreground">Vlastník (CN)</dt>
                <dd className="break-all font-mono text-xs">
                  {settings.eetCertSubject}
                </dd>
              </div>
            ) : null}
            {settings.eetTaxpayerId ? (
              <div>
                <dt className="text-muted-foreground">EIC</dt>
                <dd className="font-mono">{settings.eetTaxpayerId}</dd>
              </div>
            ) : null}
            {settings.eetCertValidTo ? (
              <div>
                <dt className="text-muted-foreground">Platnost do</dt>
                <dd>{settings.eetCertValidTo}</dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Certifikát zatím není nahrán.</p>
        )}

        <form action={uploadAction} className="space-y-3" encType="multipart/form-data">
          <CsrfField token={csrf} />
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Soubor .p12</span>
            <input
              type="file"
              name="certFile"
              accept=".p12,.pfx"
              className="block w-full text-sm"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Heslo k certifikátu</span>
            <input
              type="password"
              name="certPassword"
              autoComplete="new-password"
              className={fieldClass}
            />
          </label>
          <SubmitButton label="Nahrát certifikát" pendingLabel="Nahrávám…" />
        </form>

        {hasCert && (
          <form action={removeAction}>
            <CsrfField token={csrf} />
            <button
              type="submit"
              className="text-sm text-destructive hover:underline"
            >
              Odebrat certifikát ze serveru
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
