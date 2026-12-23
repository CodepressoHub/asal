# Security policy

Asal is a **proof of concept** and has had a self-review only, not a
professional audit. It is not meant for production use as shipped. The known
limitations are listed in the [README](README.md#security).

## Reporting a vulnerability

Please report privately through GitHub: open the **Security** tab of this
repository and choose **Report a vulnerability** (a private security advisory).
Do not open a public issue for something exploitable.

Helpful details: what you found, steps to reproduce, and the impact. This is a
spare-time project, so there is no guaranteed response time, but reports are
read and credited if you wish.

## Scope

In scope: the code in this repository, for example tenant isolation bugs
(one organisation reading another's documents), authentication or authorisation
bypass, upload handling, and injection.

Out of scope: the documented limitations (open signup, no email verification,
the development-only `docker-compose.yml`, token kept in `localStorage`),
prompt injection that is already described in the README, third-party services,
and demo credentials that only exist for local development.

Please never test against data or accounts that are not yours.
