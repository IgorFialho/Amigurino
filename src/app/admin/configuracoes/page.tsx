import { getSettings } from "@/lib/settings";
import { paymentsMode } from "@/lib/payments";
import { PageHeader, Panel } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { melhorEnvioStatus } from "@/lib/shipping";

export const metadata = { title: "Configurações" };

export default async function AdminSettingsPage() {
  const settings = await getSettings();
  const mode = paymentsMode();
  return (
    <>
      <PageHeader title="Configurações" subtitle="Textos da loja, contatos e frete." />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <SettingsForm settings={settings} melhorEnvio={melhorEnvioStatus(settings)} />
        <Panel title="Pagamentos" className="h-fit">
          {mode === "MERCADOPAGO" ? (
            <p className="text-sm">
              <span className="chip mb-2 bg-mint-100 text-mint-700">Mercado Pago ativo</span>
              <br />
              Os pagamentos são confirmados automaticamente via webhook em <code className="text-xs">/api/webhooks/mercadopago</code>.
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              <span className="chip bg-pink-100 text-pink-700">Modo demonstração</span>
              <p>Para receber pagamentos de verdade:</p>
              <ol className="list-decimal space-y-1 pl-5 text-plum-soft">
                <li>Crie uma aplicação em mercadopago.com.br/developers</li>
                <li>Copie o <strong>Access Token</strong> de produção</li>
                <li>
                  Cole em <code>MERCADOPAGO_ACCESS_TOKEN</code> no arquivo <code>.env</code>
                </li>
                <li>
                  Defina <code>SITE_URL</code> com o endereço público do site
                </li>
                <li>Reinicie o servidor</li>
              </ol>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
