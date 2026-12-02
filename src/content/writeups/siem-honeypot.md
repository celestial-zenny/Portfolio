---
title: Catching an SSH attack end to end with Wazuh and a Cowrie honeypot
summary: I put a Cowrie honeypot in front of a Wazuh manager, attacked it myself, and wrote nine rules until the SIEM could narrate the whole attack.
kind: lab
stack: [Wazuh 4.14.9, Cowrie, Hydra, Docker, Parrot OS]
repo: https://github.com/celestial-zenny/BOYCODE_AFRICA/tree/main/Wazuh-SIEM-Cowrie-Detection
order: 1
---

The assignment was to deploy a SIEM and expand what it can detect. The easy way is to paste a few made-up log lines into the rule tester and call it done. I wanted to see the whole thing work for real: an attacker brute-forcing SSH, getting in, poking around, pulling down a payload and running it, with the SIEM calling out every step as it happens.

Everything ran on my own laptop. Cowrie is a fake SSH server, so nothing the "attacker" typed ever ran on a real system, and every attack came from `127.0.0.1`.

## The setup

| Piece | What I used |
|---|---|
| Host | Parrot Security 7.4, i5-7200U, 8 GB RAM |
| SIEM | Wazuh manager 4.14.9 in Docker, manager only |
| Honeypot | Cowrie on port 2222 |
| Attacker | Hydra 9.5 and a manual SSH session |

```
Hydra / ssh  ->  Cowrie :2222  ->  cowrie.json  ->  Wazuh manager
(attacker)       (fake SSH)        (JSON log)       logcollector -> analysisd -> alerts
```

The full Wazuh stack wants 4 to 6 GB of free RAM and I had about 2. All the detection logic lives in the manager anyway, so I ran just that, with Cowrie's log folder mounted read-only so Wazuh could read the honeypot's logs but never touch them. Wazuh ships no Cowrie rules at all, so every detection here is mine.

## A problem I didn't expect

My first Hydra run found **24 valid passwords**. Cowrie's default config lets almost any login through, which is what a honeypot wants and useless for testing brute-force detection: there are no failures to detect. I locked Cowrie down to a single weak account and put the real password last in the list. Result: 42 attempts, 41 failures, 1 success. Then I played the attacker who just got in: `whoami`, `uname -a`, `cat /etc/passwd`, `wget` a payload, `chmod +x`, run it.

## The rules

Cowrie logs JSON and Wazuh has a JSON decoder built in, so my work was the rules.

| Rule | Fires on | Level | ATT&CK |
|---|---|---|---|
| 100500 | Any Cowrie event (silent parent) | 0 | |
| 100501 | One failed login | 5 | T1110.001 |
| 100502 | 8 failed logins within 60s | 10 | T1110 |
| 100503 | Any successful login | 8 | T1078 |
| 100504 | Login within 5 min of a brute force | 12 | T1110, T1078 |
| 100505 | Discovery commands | 6 | T1082, T1087.001 |
| 100506 | `wget`, `curl`, `tftp`, `ftpget` | 10 | T1105 |
| 100507 | `chmod +x` or running `./something` | 10 | T1059.004 |
| 100508 | Cowrie captured a downloaded file | 12 | T1105 |

The one I'm proudest of is 100504. "Someone logged in" and "someone logged in right after brute-forcing" are very different things. The second means the attack worked, so it looks back for a recent 100502 and raises the highest level.

## When the brute-force rule wouldn't fire

My first 100502 grouped failures per attacker IP with `same_field`. I sent the same failed login 14 times inside a minute: 100501 fired every time, 100502 never did. `wazuh-logtest -v` showed Wazuh *was* trying the rule, so the link between rules was fine and the problem was in the counting. Removing `same_field` made it fire on exactly the 8th failure.

The trade-off: the rule now counts failures from all IPs together. Later I saw the same behaviour on another header-less log format, so the log format looks like the common factor. Per-IP grouping is the first thing I'd revisit.

## Running it live, and tuning it

Watching the live `alerts.json` while attacking again, Wazuh told the whole story on its own: brute force, access, discovery, payload, execution, each with the attacker's IP, username, command and file hash.

It also exposed alert fatigue: one attack produced five brute-force alerts. Adding `ignore="120"` to 100502 cut the same attack down to one, with nothing lost, because every individual failure is still recorded under 100501.

## What I took away

- A SIEM only knows what you teach it.
- Correlation beats single events. A failed login is noise; eight in a minute is an attack; eight followed by a success is an incident.
- "It works in the tester" isn't the finish line. The live run is what showed me the fatigue problem.
- Verbose mode is the debugger.
