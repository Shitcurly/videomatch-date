"use client";

import { FormEvent, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

// Stripe recommends creating the Stripe object once outside component render;
// cache it per publishable key so we never call loadStripe() more than once.
const stripePromiseCache = new Map<string, Promise<Stripe | null>>();
function getStripe(publishableKey: string): Promise<Stripe | null> {
  let cached = stripePromiseCache.get(publishableKey);
  if (!cached) {
    cached = loadStripe(publishableKey);
    stripePromiseCache.set(publishableKey, cached);
  }
  return cached;
}

const elementStyle = {
  base: {
    fontSize: "15px",
    color: "var(--ink)",
    fontFamily: "inherit",
    "::placeholder": { color: "var(--ink-muted)" },
  },
  invalid: { color: "var(--danger, #dc2626)" },
};

const fieldClass =
  "rounded-xl border border-accent-soft bg-surface/50 px-3 py-2.5 focus-within:border-accent";

function PaymentForm({
  clientSecret,
  amountLabel,
  onSuccess,
  onCancel,
}: {
  clientSecret: string;
  amountLabel: string;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) return;

    setSubmitting(true);
    setError(null);

    const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: cardNumberElement },
    });

    if (stripeError) {
      setError(stripeError.message ?? "Your card was declined.");
      setSubmitting(false);
      return;
    }

    if (paymentIntent?.status === "succeeded") {
      try {
        await api.confirmBookingPayment(paymentIntent.id);
      } catch (e) {
        // The payment_intent.succeeded webhook is the source-of-truth fallback
        // if this confirmation call fails (e.g. flaky network right after payment).
        void e;
      }
      onSuccess();
      return;
    }

    setError("Payment was not completed. Please try again.");
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-medium text-ink-muted">Card number</label>
        <div className={fieldClass}>
          <CardNumberElement options={{ style: elementStyle }} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-muted">Expiry</label>
          <div className={fieldClass}>
            <CardExpiryElement options={{ style: elementStyle }} />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-muted">CVC</label>
          <div className={fieldClass}>
            <CardCvcElement options={{ style: elementStyle }} />
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-2 pt-1">
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          disabled={submitting}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" className="flex-1" disabled={!stripe || submitting}>
          {submitting ? "Processing…" : `Pay ${amountLabel}`}
        </Button>
      </div>

      <p className="text-center text-xs text-ink-muted">
        Card details are encrypted and sent directly to Stripe — they never touch our servers.
      </p>
    </form>
  );
}

export function CardPaymentModal({
  open,
  onOpenChange,
  clientSecret,
  publishableKey,
  amountLabel,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientSecret: string | null;
  publishableKey: string | null;
  amountLabel: string;
  onSuccess: () => void;
}) {
  if (!clientSecret || !publishableKey) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            "glass-panel fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2",
            "rounded-2xl p-6 shadow-xl outline-none",
          )}
        >
          <DialogPrimitive.Title className="font-display text-lg text-ink">
            Reserve your seat
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-1 text-sm text-ink-muted">
            Enter your card details to complete the booking.
          </DialogPrimitive.Description>
          <DialogPrimitive.Close className="absolute right-4 top-4 rounded-md p-1 text-ink-muted transition-colors hover:bg-accent-soft/50 hover:text-ink">
            <X size={16} />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>

          <div className="mt-5">
            <Elements stripe={getStripe(publishableKey)}>
              <PaymentForm
                clientSecret={clientSecret}
                amountLabel={amountLabel}
                onSuccess={onSuccess}
                onCancel={() => onOpenChange(false)}
              />
            </Elements>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
