const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
    {
        user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        },

        plan: {
        type: String,
        enum: ["monthly"],
        default: "monthly",
        },

        status: {
        type: String,
        enum: ["pending", "active", "expired", "cancelled"],
        default: "pending",
        },

        amount: {
        type: Number,
        required: true,
        default: 230000,
        },

        currency: {
        type: String,
        default: "NGN",
        },

        paymentProvider: {
        type: String,
        default: "paystack",
        },

        paymentReference: {
        type: String,
        unique: true,
        sparse: true,
        },

        startDate: {
        type: Date,
        default: null,
        },

        endDate: {
        type: Date,
        default: null,
        },

        lastPaymentDate: {
        type: Date,
        default: null,
        },

        // Paystack references that have already activated this
        // subscription. Prevents replaying an old payment.
        paidReferences: {
        type: [String],
        default: [],
        },
    },
    {
        timestamps: true,
    },
);

// Automatically determine whether a subscription is active.
subscriptionSchema.methods.isActive = function () {
  return (
    this.status === "active" &&
    this.endDate &&
    this.endDate.getTime() > Date.now()
  );
};

module.exports = mongoose.model("Subscription", subscriptionSchema);
