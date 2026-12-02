---
title: Teaching Wazuh three log formats it has never seen
summary: Custom decoders and rules for a syslog auth log, a header-less web access log and JSON inside syslog, each proven with wazuh-logtest.
kind: lab
stack: [Wazuh 4.14.9, PCRE2, Docker]
repo: https://github.com/celestial-zenny/BOYCODE_AFRICA/tree/main/Wazuh-Decoders-and-Rules
order: 2
---

Each exercise gave me a log format Wazuh doesn't understand. The job: write a decoder that pulls the fields out, write rules that turn those fields into alerts, and prove each rule fires. I wrote and tested my own first and only opened the reference solutions afterwards, while debugging one rule.

All three exercises pass: every sample log fires exactly the rule ID and level expected.

| Exercise | Log format | Rules | Result |
|---|---|---|---|
| `gatekeeper` | Syslog auth log | 100200–100204 | 4/4 |
| `edgeproxy` | Web access log, no syslog header | 100300–100304 | 5/5 |
| `vaultsync` | JSON inside a syslog header | 100400–100403 | 4/4 |

## gatekeeper: negation is risky

A parent decoder keyed on the program name, and a child with one PCRE2 regex whose six capture groups map to six fields.

My first version used `<srcip>!10.20.30.40</srcip>` to mean "any login except from the trusted jump host". The trusted login still fired the untrusted rule. So I restructured: one rule catches every successful login, and a **child** rule overrides it down to level 3 when the source is the jump host. Wazuh always checks a child after its parent matches, so it can't misfire whatever order the rules are in.

## edgeproxy: when grouping by IP silently fails

No syslog header means no program name to key on, so the parent decoder prematches on `edgeproxy src=` instead. Rules flag scanner user agents (`sqlmap`, `nikto`, `nmap`, `masscan`), probes for `/admin`, `/.env` and `/.git`, single 404s, and 8+ 404s in a minute as forced browsing.

That last rule grouped by attacker with `<same_source_ip />`, as the exercise suggests. I sent 8 probes from one IP in about 10 seconds: the single-404 rule fired every time, the forced-browsing rule never did. The reference solution was identical to mine, and its README says it was never run on a live manager. Removing only that line made it fire on exactly the 8th 404.

| Log | Syslog header? | Per-IP grouping |
|---|---|---|
| `gatekeeper` | Yes | worked |
| `edgeproxy` | No | never fired |
| My Cowrie lab (JSON) | No | never fired |

On this lab manager, per-IP grouping only worked for the log with a syslog header. I haven't found the root cause, so I report it as an observation, not a confirmed bug.

## vaultsync: JSON inside syslog

A parent keyed on the program name, and a child that hands everything from the `{` onwards to Wazuh's JSON plugin. Nested keys come out flattened (`actor.name`, `actor.type`). Several `<field>` tags in one rule are ANDed, so "a human, not a service account, successfully read a `prod/` secret" is one rule. Disabling audit logging or deleting a policy is the highest-level alert in the lab.

## What I took away

- Capture groups must match the names in `<order>`, or the decoder silently stops working.
- Parent/child overrides are safer than negation.
- Test the failure case. Sending nine 404s and seeing *no* alert is what exposed the grouping behaviour.
- Reference solutions can be wrong too. Only a real manager shows what Wazuh actually does.
