
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
    CheckCircle,
    XCircle,
    LoaderCircle,
} from "lucide-react";

import {
    verifySubscriptionPayment,
    getMySubscription,
} from "../services/api";

function PaymentVerify() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const hasVerified = useRef(false);

    const [status, setStatus] = useState("verifying");
    const [message, setMessage] = useState(
        "Please wait while we confirm your payment."
    );

    const [movieId, setMovieId] = useState("");

    useEffect(() => {
        let cancelled = false;

        const verifyPayment = async () => {
            if (hasVerified.current) return;

            hasVerified.current = true;

            const reference =
                searchParams.get("reference") ||
                searchParams.get("trxref");

            // Retrieve the movie selected before payment.
            const pendingMovieId =
                sessionStorage.getItem("pendingMovieId");

            if (pendingMovieId) {
                setMovieId(pendingMovieId);
            }

            if (!reference) {
                if (!cancelled) {
                    setStatus("error");
                    setMessage("Payment reference was not found.");
                }
                return;
            }

            try {
                // Step 1: Verify payment with your backend.
                const paymentResponse =
                    await verifySubscriptionPayment(reference);

                const paymentResult =
                    paymentResponse?.data ?? paymentResponse;

                if (
                    paymentResult?.success === false ||
                    paymentResult?.status === "failed"
                ) {
                    throw new Error(
                        paymentResult?.message ||
                        "Payment verification failed."
                    );
                }

                // Step 2: Confirm subscription is active.
                const subscriptionResponse =
                    await getMySubscription();

                const subscriptionData =
                    subscriptionResponse?.data ?? subscriptionResponse;

                const subscription =
                    subscriptionData?.subscription ||
                    subscriptionData?.data?.subscription;

                const isActive =
                    subscription?.status === "active" &&
                    subscription?.endDate &&
                    new Date(subscription.endDate).getTime() > Date.now();

                if (!isActive) {
                    throw new Error(
                        "Payment was received, but your subscription is not active yet. Please contact support if this continues."
                    );
                }

                if (cancelled) return;

                setStatus("success");

                setMessage(
                    "Your payment was successful and your Crown Pass is now active. You can start watching."
                );
            } catch (error) {
                if (cancelled) return;

                setStatus("error");

                setMessage(
                    error.response?.data?.message ||
                    error.message ||
                    "We could not verify your payment. Please try again."
                );
            }
        };

        verifyPayment();

        return () => {
            cancelled = true;
        };
    }, [searchParams]);

    // Go directly to the movie selected before payment.
    const handleWatchNow = () => {
        if (movieId) {
            sessionStorage.removeItem("pendingMovieId");
            navigate(`/watch/${movieId}`, { replace: true });
        } else {
            navigate("/", { replace: true });
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#0d0907] px-4">
            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1d160f] p-8 text-center shadow-2xl">

                {status === "verifying" && (
                    <>
                        <LoaderCircle
                            size={60}
                            className="mx-auto mb-5 animate-spin text-[#f5b81c]"
                        />

                        <h1 className="text-2xl font-bold text-white">
                            Verifying payment
                        </h1>
                    </>
                )}

                {status === "success" && (
                    <>
                        <CheckCircle
                            size={65}
                            className="mx-auto mb-5 text-green-500"
                        />

                        <h1 className="text-2xl font-bold text-white">
                            Payment successful!
                        </h1>
                    </>
                )}

                {status === "error" && (
                    <>
                        <XCircle
                            size={65}
                            className="mx-auto mb-5 text-red-500"
                        />

                        <h1 className="text-2xl font-bold text-white">
                            Payment verification failed
                        </h1>
                    </>
                )}

                <p className="mt-4 text-sm leading-6 text-gray-400">
                    {message}
                </p>

                {status === "success" && (
                    <button
                        type="button"
                        onClick={handleWatchNow}
                        className="mt-7 w-full rounded-lg bg-[#f5b81c] px-6 py-3 font-semibold text-crown-ink transition hover:bg-[#d99a0b]"
                    >
                        {movieId ? "Watch Now" : "Return Home"}
                    </button>
                )}

                {status === "error" && (
                    <button
                        type="button"
                        onClick={() => navigate("/", { replace: true })}
                        className="mt-7 w-full rounded-lg bg-[#f5b81c] px-6 py-3 font-semibold text-crown-ink transition hover:bg-[#d99a0b]"
                    >
                        Return Home
                    </button>
                )}
            </div>
        </div>
    );
}

export default PaymentVerify;
