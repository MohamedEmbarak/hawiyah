# Security policy

## Reporting a vulnerability

Do not open a public issue for a vulnerability. On GitHub, open the
**Security** tab of this repository and choose **Report a vulnerability**. The
report stays private between you and the maintainers.

Please include:

- the package, its version and the adapter (vanilla, React, Vue or Angular);
- the smallest example that shows the problem;
- what an attacker can do with it, and what they need for it.

Do not include real personal data, credentials or the address of a production
service. A maintainer answers in the report, agrees a date for the fix with you
and credits you in the changelog if you wish.

## Which versions receive fixes

[Versions, support and deprecation](docs/versioning.md) states which releases
receive security fixes. Before 1.0.0 only the latest release does.

## What the packages do and do not do

- They send no data, load no remote script and store nothing in the browser. An
  application that wants to keep a cookie choice or a draft stores it itself.
- Text props are written as text. Content that an application passes as HTML or
  as a template is the application's responsibility, and so is the target of a
  link.
- Checks in the browser help the person who fills a form. They are not a security
  boundary: the server checks every value, date, identifier and file again.
- Uploading, authentication, authorization and rate limits belong to the
  application.
