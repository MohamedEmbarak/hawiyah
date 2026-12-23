/** Display copy only: this component does not verify a domain or registration.
 * Every label is supplied by the application. `domainLabel` and `domainDescription` are used
 * only with a domain, `registrationLabel` and `externalLabel` only with a registration link. */
export interface SiteVerificationLabels {
  label: string;
  detailsLabel: string;
  domainLabel: string;
  domainDescription: string;
  httpsLabel: string;
  httpsDescription: string;
  registrationLabel: string;
  externalLabel: string;
}
/** The texts of a part are required together with the value that shows it: those of the domain with `domain`,
 * `registrationLabel` with `registrationHref`. */
export type SiteVerificationOptions = Pick<SiteVerificationLabels, 'label' | 'detailsLabel' | 'httpsLabel' | 'httpsDescription'>
  & { registrationNumber?: string; registrationExternal?: boolean; externalLabel?: string }
  & ({ domain?: undefined; domainLabel?: string; domainDescription?: string } | { domain?: string; domainLabel: string; domainDescription: string })
  & ({ registrationHref?: undefined; registrationLabel?: string } | { registrationHref?: string; registrationLabel: string });
