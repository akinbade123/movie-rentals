const express = require("express");
const crypto = require("crypto");
const mongoose = require("mongoose");

const router = express.Router();

const auth = require("../middleware/auth");
const User = require("../models/users");
const Subscription = require("../models/Subscription");

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const SUBSCRIPTION_AMOUNT = 230000; // ₦2,300 in kobo
const SUBSCRIPTION_DURATION = 30; // days
const DAY_MS = 24 * 60 * 60 * 1000;

// Get authenticated user's ID.
const getUserId = (req) => req.user?._id || req.user?.id || req.user?.userId;

// Make a Paystack API request.
const paystackRequest = async (url, options = {}) => {
  if (!PAYSTACK_SECRET_KEY) {
    throw new Error("Payment configuration is missing.");
  }

  const response = await fetch(`https://api.paystack.co${url}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.status) {
    throw new Error(data.message || "Paystack request failed.");
  }

  return data;
};

class PaymentError extends Error {}

const parseMetadata = (metadata) => {
  if (!metadata) return {};
  if (typeof metadata === "string") {
    try {
      return JSON.parse(metadata);
    } catch {
      return {};
    }
  }
  return metadata;
};

// Activate a subscription from a Paystack transaction that has already been
// fetched from Paystack's API (never trust client-supplied transaction data).
//
// Safe to call repeatedly and from several places at once (verify endpoint,
// webhook): each reference can activate a subscription only once, and the
// access period is counted from when the payment was made, so replaying an
// old payment grants nothing.
async function activateFromTransaction(transaction, expectedUserId) {
  if (
    transaction.status !== "success" ||
    Number(transaction.amount) !== SUBSCRIPTION_AMOUNT ||
    transaction.currency !== "NGN"
  ) {
    throw new PaymentError("Payment could not be verified.");
  }

  const reference = transaction.reference;
  const metadata = parseMetadata(transaction.metadata);

  if (
    !mongoose.Types.ObjectId.isValid(metadata.subscriptionId) ||
    !mongoose.Types.ObjectId.isValid(metadata.userId)
  ) {
    throw new PaymentError("Payment details are incomplete.");
  }

  if (expectedUserId && String(metadata.userId) !== String(expectedUserId)) {
    throw new PaymentError("Payment details do not match this account.");
  }

  // Already processed? Return the current state (idempotent).
  const alreadyProcessed = await Subscription.findOne({
    _id: metadata.subscriptionId,
    user: metadata.userId,
    paidReferences: reference,
  });

  if (alreadyProcessed) {
    return alreadyProcessed;
  }

  const paidAt = new Date(
    transaction.paid_at || transaction.paidAt || Date.now(),
  );
  const endDate = new Date(paidAt.getTime() + SUBSCRIPTION_DURATION * DAY_MS);

  if (endDate.getTime() <= Date.now()) {
    throw new PaymentError("This payment has already expired.");
  }

  // Atomic update: only apply if this reference has not been used and it
  // does not shorten an existing, later access period.
  const subscription = await Subscription.findOneAndUpdate(
    {
      _id: metadata.subscriptionId,
      user: metadata.userId,
      paidReferences: { $ne: reference },
      $or: [{ endDate: null }, { endDate: { $lt: endDate } }],
    },
    {
      $set: {
        status: "active",
        startDate: paidAt,
        endDate,
        lastPaymentDate: paidAt,
      },
      $push: { paidReferences: reference },
    },
    { returnDocument: "after" },
  );

  if (subscription) {
    return subscription;
  }

  // Either processed concurrently or a newer period already exists.
  const existing = await Subscription.findOne({
    _id: metadata.subscriptionId,
    user: metadata.userId,
  });

  if (!existing) {
    throw new PaymentError("Subscription not found for this payment.");
  }

  return existing;
}

const subscriptionSummary = (subscription) => ({
  _id: subscription._id,
  plan: subscription.plan,
  status: subscription.status,
  amount: subscription.amount,
  currency: subscription.currency,
  startDate: subscription.startDate,
  endDate: subscription.endDate,
  lastPaymentDate: subscription.lastPaymentDate,
});

// GET /api/subscriptions/me
// Get the logged-in user's subscription.
router.get("/me", auth, async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).send("Authentication required.");
    }

    const subscription = await Subscription.findOne({
      user: userId,
    });

    if (!subscription) {
      return res.status(200).json({
        subscribed: false,
        status: "none",
        subscription: null,
        message: "No subscription found.",
      });
    }

    // Automatically expire subscriptions past their end date.
    if (
      subscription.status === "active" &&
      (!subscription.endDate || subscription.endDate.getTime() <= Date.now())
    ) {
      subscription.status = "expired";
      await subscription.save();
    }

    const active = subscription.isActive();

    return res.status(200).json({
      subscribed: active,
      status: subscription.status,
      subscription: subscriptionSummary(subscription),
      message: active
        ? "Your subscription is active."
        : "You do not have an active subscription.",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Unable to check subscription.",
    });
  }
});

// POST /api/subscriptions/initialize
// Initialize a Paystack payment.
router.post("/initialize", auth, async (req, res) => {
  let subscription;

  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).send("Authentication required.");
    }

    if (!PAYSTACK_SECRET_KEY) {
      return res.status(500).send("Payment configuration is missing.");
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).send("User account not found.");
    }

    if (!user.email) {
      return res
        .status(400)
        .send("Your account does not have an email address.");
    }

    subscription = await Subscription.findOne({
      user: userId,
    });

    // Do not charge users who already have an active subscription.
    if (subscription?.isActive()) {
      return res.status(409).json({
        success: true,
        subscribed: true,
        message: "You already have an active subscription.",
        endDate: subscription.endDate,
      });
    }

    const reference = `PV-${Date.now()}-${crypto
      .randomUUID()
      .replace(/-/g, "")}`;

    if (!subscription) {
      subscription = new Subscription({
        user: userId,
      });
    }

    subscription.plan = "monthly";
    subscription.status = "pending";
    subscription.amount = SUBSCRIPTION_AMOUNT;
    subscription.currency = "NGN";
    subscription.paymentProvider = "paystack";
    // Latest attempt only. Earlier attempts can still be verified because
    // verification checks the payment metadata, not this field.
    subscription.paymentReference = reference;

    await subscription.save();

    const payment = await paystackRequest("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: user.email,
        amount: SUBSCRIPTION_AMOUNT,
        currency: "NGN",
        reference,
        callback_url: `${FRONTEND_URL}/payment/verify`,
        metadata: {
          userId: String(userId),
          subscriptionId: String(subscription._id),
          plan: "monthly",
        },
      }),
    });

    return res.status(200).json({
      success: true,
      message: "Payment initialized successfully.",
      authorizationUrl: payment.data.authorization_url,
      reference: payment.data.reference,
    });
  } catch (error) {
    // Do not leave a failed initialization marked as pending.
    if (subscription && subscription.status === "pending") {
      subscription.status = "cancelled";
      await subscription.save().catch(() => {});
    }

    return res.status(500).json({
      success: false,
      message: "Unable to initialize payment.",
    });
  }
});

// POST /api/subscriptions/verify
// Verify the payment directly with Paystack.
router.post("/verify", auth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { reference } = req.body;

    if (!userId) {
      return res.status(401).send("Authentication required.");
    }

    if (!reference || typeof reference !== "string" || reference.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Payment reference is required.",
      });
    }

    if (!PAYSTACK_SECRET_KEY) {
      return res.status(500).json({
        success: false,
        message: "Payment configuration is missing.",
      });
    }

    const verification = await paystackRequest(
      `/transaction/verify/${encodeURIComponent(reference)}`,
    );

    const subscription = await activateFromTransaction(
      verification.data,
      userId,
    );

    if (!subscription.isActive()) {
      return res.status(400).json({
        success: false,
        message: "Payment could not be verified.",
      });
    }

    return res.status(200).json({
      success: true,
      subscribed: true,
      status: "active",
      message: "Your Crown Pass is now active.",
      startDate: subscription.startDate,
      endDate: subscription.endDate,
    });
  } catch (error) {
    if (error instanceof PaymentError) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment.",
    });
  }
});

// POST /api/subscriptions/webhook
// Paystack server-to-server notification. Activates subscriptions even if the
// user closes the browser before returning to /payment/verify.
// Configure this URL in the Paystack dashboard → Settings → API Keys & Webhooks.
router.post("/webhook", async (req, res) => {
  if (!PAYSTACK_SECRET_KEY || !req.rawBody) {
    return res.sendStatus(400);
  }

  const expected = crypto
    .createHmac("sha512", PAYSTACK_SECRET_KEY)
    .update(req.rawBody)
    .digest("hex");
  const received = String(req.get("x-paystack-signature") || "");

  const valid =
    received.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));

  if (!valid) {
    return res.sendStatus(401);
  }

  // Acknowledge quickly; Paystack retries on non-2xx responses.
  res.sendStatus(200);

  if (req.body?.event !== "charge.success") return;

  try {
    const reference = req.body.data?.reference;
    if (!reference) return;

    // Re-fetch from Paystack rather than trusting the payload alone.
    const verification = await paystackRequest(
      `/transaction/verify/${encodeURIComponent(reference)}`,
    );

    await activateFromTransaction(verification.data);
  } catch (error) {
    console.error("[Paystack webhook]", error.message);
  }
});

module.exports = router;
module.exports.activateFromTransaction = activateFromTransaction;
module.exports.PaymentError = PaymentError;
