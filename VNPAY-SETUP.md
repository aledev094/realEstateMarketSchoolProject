# VNPay Sandbox - LandVista

This code is disabled by default. Do not enable Demo Pay alongside VNPay.
No production or real-money VNPay endpoint is implemented.

## Configuration (after the backend is deployed)

Use an ignored server environment file or secret manager. Never commit credentials.

```dotenv
PAYMENT_DEMO_ENABLED=false
VNPAY_ENABLED=false
VNPAY_TMN_CODE=
VNPAY_HASH_SECRET=
VNPAY_RETURN_URL=https://<api-domain>/api/payments/vnpay/return
VNPAY_FRONTEND_RETURN_URL=https://<frontend-domain>/upgrade-account.html
VNPAY_QUERY_IP=
```

Register the actual HTTPS `https://<api-domain>/api/payments/vnpay/ipn` with VNPay.
Set the merchant credentials and `VNPAY_QUERY_IP` to the server IP used for querydr
(confirm with the hosting provider and VNPay). Both callback endpoints must be
reachable via the public HTTPS gateway without a user JWT. All user payment and
reconciliation operations still require an authenticated account. Never use a
browser callback to credit the wallet. Once configured, enable Sandbox only in
the designated test environment and perform the acceptance checks below.

## Before declaring the integration complete

- Test with the real Sandbox merchant and test-bank credentials, not real money.
- Verify correct amount, signed IPN, exactly-once credit, wallet history and VIP purchase.
- Verify a bad signature, wrong amount, unknown reference and other user's transaction cannot credit.
- Verify duplicate IPN and an IPN arriving after a successful querydr do not credit twice.
- Verify the browser return page never writes to the wallet.
- Verify a pending transaction can be checked using the owner-only **Tra cuu ket qua tu VNPay** button.
- Verify an unresolved query or network failure leaves the transaction pending.
- Verify a signed query reports the correct status, amount, and reference before settling it.
- If querydr returns an unexpected format or status, do not change the balance manually;
  consult the provider dashboard/support and reconcile with the merchant records.

Reconciliation is manual/on demand, not a scheduled background job. The request
is throttled per account and instance. It makes an HTTPS request from the backend,
not from the browser. It uses the exact original GMT+7 payment timestamp, stored
as tagged internal metadata in the existing `qr_payload` column for VNPay only;
that metadata is not returned in the transaction DTO. Old VNPay records without
the tag require manual review; no new database column is required by this patch.

Protocol references:
- https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html
- https://sandbox.vnpayment.vn/apis/docs/truy-van-hoan-tien/querydr&refund.html
