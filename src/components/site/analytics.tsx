import Script from "next/script";

/**
 * Optional, cookieless analytics (Plausible). Loaded only when
 * NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set. Events never include prompts, contact
 * details, files or other customer content. See lib/analytics.
 */
export function Analytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!domain) return null;
  const src = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC ?? "https://plausible.io/js/script.manual.js";
  return (
    <>
      <Script id="plausible-queue" strategy="afterInteractive">
        {`window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)};
        (function(){var p=location.pathname;var priv=/^\\/(workspace|dashboard|admin|proposal|checkout|submit-project|auth|dev)/.test(p);
        window.plausible('pageview',{u: location.origin + (priv ? p.split('/').slice(0,2).join('/') : p)});})();`}
      </Script>
      <Script src={src} data-domain={domain} strategy="afterInteractive" />
    </>
  );
}
