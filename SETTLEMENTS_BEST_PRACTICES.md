# Settlements Best Practices

This repository now supports a manual settlement workflow that moves funds from the merchant `UNSETTLED_FUNDS` ledger account to the `SETTLED_FUNDS` ledger account.

## Recommended settlement flow

1. Receive deposit
   - Confirm blockchain deposit for an invoice.
   - Credit the merchant `UNSETTLED_FUNDS` liability account.
   - Keep the deposit amount in the system treasury asset account.

2. Validate and reconcile
   - Confirm that the deposit is fully cleared and matches the invoice amount.
   - Use webhook receipts or internal auditing to ensure deposit integrity.

3. Create settlement
   - Move a settlement request from `UNSETTLED_FUNDS` to `SETTLED_FUNDS`.
   - Record the destination address for payout reconciliation.
   - Use an atomic double-entry ledger transaction to preserve accounting integrity.

4. External payout
   - After settlement, perform the actual payout outside of this gateway.
   - Use `SETTLED_FUNDS` balance as the source for withdrawals or partner transfers.

## Best-practice rules

- Always keep unsettled and settled balances separate.
- Never mark funds as settled until they are confirmed on-chain and reconciled.
- Use `SETTLEMENTS` records to capture payout instructions and preserve audit history.
- Charge settlement fees only in a dedicated revenue account.
- Keep fees transparent and avoid modifying invoice-level balances directly.
- Perform each ledger move with balancing entries and idempotent reference checks.

## Implementation details

- `UNSETTLED_FUNDS` is the merchant liability account representing cleared deposits awaiting payout.
- `SETTLED_FUNDS` is the merchant liability account representing withdrawal-ready balance.
- `Settlement` records store:
  - requested amount
  - fee
  - net amount
  - destination address
  - status and optional transaction hash

## What was added

- Backend service and controller for `POST /api/settlements` and `GET /api/settlements`
- New frontend merchant page at `/settlements`
- Merchant stats now include `unsettledBalance` and `withdrawable` balances
- Best-practice guidance in this file

## Future improvements

- Add an external withdrawal pipeline to execute actual bank or crypto transfers.
- Add automated settlement rules, e.g. daily batch settlement or minimum payout thresholds.
- Add fee configuration and explicit revenue account initialization.
