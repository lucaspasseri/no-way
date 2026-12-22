# AI Lab free routing

The recovery investigation found a strict-schema endpoint for
`nvidia/nemotron-3.5-super-vl:free` tagged `nvidia` advertising numeric status
`-2`. The zero-only filter excluded it despite a direct request reaching
candidate screening. The provider-side meaning of this value is undocumented.
A response demonstrates reachability at one point in time and gives no
availability guarantee. The earlier live check swallowed screening exceptions,
so its rejection cannot be attributed to any specific validation rule.

Automatic discovery ranks healthy (status zero) strict routes first, then this
exact exception, then Lightning only with development compatibility enabled.
Both catalog and endpoint must still support strict output and disabling
reasoning for the exception. Pricing, capacity, expiry, provider pinning,
cooldowns and dispatch limits still apply. Reassess if provider semantics
become available. No other negative status qualifies.

Private request traces retain validation.failures with stage, category,
reason and safe message. Unexpected exceptions have category application
and suppress raw text. The single-request diagnostic uses the same classifier.
