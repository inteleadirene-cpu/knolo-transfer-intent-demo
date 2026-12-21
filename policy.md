# Transfer approval after OTP
A passed OTP alone does not authorize a transfer. Require a separate, trusted transaction confirmation. Compare the payee, amount, and currency exactly. If every value matches, allow the transfer. If confirmation is missing or any value differs, pause the transfer and record the reason and differing fields. If the policy cannot be verified, produce no allow result.
