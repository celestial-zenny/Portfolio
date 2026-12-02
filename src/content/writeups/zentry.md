---
title: "Zentry: who can freeze, seize or mint behind a Solana token"
summary: Token checkers ask whether the mint authority is null and stop. Zentry follows every authority to who actually holds it, including Token-2022 extensions and upgradeable transfer hooks.
kind: project
project: zentry
stack: [Python, FastAPI, Solana RPC, Helius]
repo: https://github.com/celestial-zenny/Zentry
order: 4
---

Most token checkers ask one question: is `mintAuthority` null? That question is too shallow, for two reasons.

1. **It ignores who holds the authority.** An authority on a bare keypair is one stolen key away from a drain. The same authority behind a multisig is a governance process. A null-check scores them the same.
2. **It ignores Token-2022.** Token Extensions added privileges with no EVM equivalent. `PermanentDelegate` can move *anyone's* tokens. A `TransferHook` runs arbitrary code on every transfer and can reject sells, and that hook program is usually upgradeable itself, so a hook that allows sells today can be swapped tomorrow.

Zentry resolves the whole chain: mint, then every authority, then what kind of account holds it, and for hook programs, onward to the program's upgrade authority.

## It disagrees with null-checkers on real tokens

```
Token    Score    Why
BONK       0/100  mint + freeze authority both revoked
USDC      44/100  both authorities active, held by program-owned multisigs
PYUSD    100/100  seven authorities on one bare keypair, incl. PermanentDelegate
```

USDC and PYUSD both carry full issuer privileges, and a null-check rates them the same. Zentry shows that one keeps them behind multisigs and the other doesn't.

A high score is not an accusation. PYUSD is a regulated stablecoin, and its freeze and clawback powers are compliance features it's required to have. The score measures what authorities *can do to a holder* and how concentrated they are: a capability map, never a verdict on legitimacy.

## Deriving risk instead of trusting a list

Rather than ship an allowlist of "known good" multisigs I couldn't verify, Zentry derives concentration from who owns the authority account: a single keypair is highest risk, an unfunded keypair can still sign, a program-owned account means program logic is in control.

## No SDK, just bytes

Everything is parsed from raw account data, with no ABI, IDL or indexer:

- **SPL Mint**: the 82-byte layout with optional mint and freeze authorities.
- **Token-2022**: the base mint padded to 165 bytes, then type-length-value extensions.
- **Upgradeable loader**: the program account points at its ProgramData account, whose header holds the upgrade authority.

I verified the extension IDs against live mainnet accounts: the walk over PYUSD's extensions lands exactly on the end of its 866-byte account, which a wrong table would not do. The 33 tests run offline, replaying real mainnet accounts captured as fixtures.

## Two front ends

The CLI exits with 0, 1 or 2, so it can gate a CI job. There's also a FastAPI service and a single-file web page that turns the findings into four questions a buyer actually has: can anyone create more of this token, freeze my wallet, take my tokens, or block my sells?

## Limits

It reports what authorities *can* do, not what a hook's current code does, and nothing about liquidity or market behaviour. Telling a compliance control from a rug pull is still a human judgement; Zentry just shows who holds what.
