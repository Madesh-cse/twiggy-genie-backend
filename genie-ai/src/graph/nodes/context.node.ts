
import { z } from "zod";

import type {
  ConversationLanguage,
  ConversationMessage,
  GenieGraphState,
  PendingConfirmation,
  UserProfile,
} from "../state.js";

import { env } from "../../config/env.js";

import {
  getPendingOrderConfirmation,
  savePendingOrderConfirmation,
  clearPendingOrderConfirmation,
} from "../../services/conversation.service.js";

type ApprovalIntent = "approve" | "reject" | "none";

const profileSchema = z.object({
  diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]),
  allergens: z.array(z.string()),
  city: z.string().min(1),
  budget: z.number().optional(),
  address: z.string().optional(),
});

const currentUserResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    profile: profileSchema,
  }),
});

// --------------------------------------------------
// LANGUAGE DETECTION
// --------------------------------------------------

export const detectMessageLanguage = (
  message: string,
): ConversationLanguage | null => {
  const text = message.trim();

  if (!text) return null;

  if (/[\u0900-\u097F]/.test(text)) {
    return "Hindi";
  }

  const hinglishPatterns =
    /\b(haan|han|nahi|nahin|mujhe|chahiye|karo|kar|do|hai|hoon|hun|mera|meri|mere|aur|ek|thoda|kitna|rupaye|ke andar|wala|wali|batao|dikhao|bhejo|khana|khane|order kar|add karo|kar do)\b/i;

  if (hinglishPatterns.test(text)) {
    return "Hinglish";
  }

  return "English";
};

export const getConversationLanguage = (
  message: string,
  history: ConversationMessage[],
): ConversationLanguage => {
  const currentLanguage = detectMessageLanguage(message);

  if (currentLanguage) {
    return currentLanguage;
  }

  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role !== "user") continue;

    const previousLanguage = detectMessageLanguage(
      history[i].content,
    );

    if (previousLanguage) {
      return previousLanguage;
    }
  }

  return "English";
};

// --------------------------------------------------
// APPROVAL NORMALIZATION
// --------------------------------------------------

const normalizeApprovalMessage = (message: string): string => {
  return message
    .trim()
    .toLowerCase()

    // Normalize common Hindi variations.
    .replace(/हां/g, "हाँ")
    .replace(/नही/g, "नहीं")
    .replace(/आर्डर/g, "ऑर्डर")

    // Remove currency amount AND its Hindi connector.
    // Example: ₹315.60 का -> ""
    .replace(
      /₹\s*[\d,]+(?:\.\d{1,2})?\s*(?:का|की|के|में)?/g,
      " ",
    )

    // Normalize punctuation.
    .replace(/[.!?,।]/g, " ")

    // Normalize spaces.
    .replace(/\s+/g, " ")
    .trim();
};

// --------------------------------------------------
// APPROVAL INTENT DETECTION
// --------------------------------------------------

const detectApprovalIntent = (
  message: string,
): ApprovalIntent => {
  const text = normalizeApprovalMessage(message);

  console.log("[APPROVAL NORMALIZATION]", {
    originalMessage: message,
    normalizedMessage: text,
  });

  const rejectionPatterns = [
    /^(no|nope|cancel|reject|don't place|do not place|not now|stop)$/,
    /^(nahi|nahin|mat karo|cancel karo|order mat karo|nahi chahiye)$/,
    /^(नहीं|मत करो|रद्द करो|ऑर्डर मत करो)$/,
  ];

  if (rejectionPatterns.some((pattern) => pattern.test(text))) {
    console.log("[APPROVAL MATCH]", {
      intent: "reject",
      normalizedMessage: text,
    });

    return "reject";
  }

  const approvalPatterns = [
    // English - unchanged
    /^(yes|yeah|yep|sure|okay|ok|confirm|confirmed|approve|approved|proceed|go ahead|do it)$/,
    /^(confirm order|confirm the order|place order|place the order|approve order|approve the order|submit order|submit the order)$/,
    /^(yes|yeah|yep|sure|okay|ok),?\s+(please\s+)?(place|confirm|submit|proceed with)\s+(the\s+)?order$/,
    /^(yes|yeah|yep|sure),?\s+i\s+(approve|confirm|accept)\s+(the\s+)?order$/,
    /^(everything is good|everything looks good|everything is fine|all good),?\s*(please\s+)?(place|confirm|submit)\s+(the\s+)?order$/,

    // Hinglish - unchanged
    /^(haan|han|ha|kar do|kardo|confirm karo|order kar do|theek hai|thik hai)$/,
    /^(haan|han|ha),?\s+(order|place order|order place kar do)$/,
    /^(haan|han|ha),?\s+(please\s+)?(order confirm|order place|order kar do|confirm order)$/,
    /^(haan|han|ha),?\s*(please\s*)?(order\s*)?(place\s+kar\s+do|kar\s+do|kar\s+dena|confirm\s+kar\s+do)$/,

    // Hindi: standalone confirmations
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल|कर दो|पक्का)$/,

    // Hindi: order confirmation
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल),?\s*(मेरा\s*)?ऑर्डर\s*(प्लेस करें|प्लेस कर दें|करें|कर दो|कर दीजिए|कर दें|कन्फर्म करें|कंफर्म करें|कन्फर्म कर दें|कंफर्म कर दें|पक्का करें)$/,

    // Hindi: order confirmation with an amount.
    // Currency amount and connector are removed during normalization.
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल)\s*(मेरा\s*)?ऑर्डर\s*(प्लेस करें|प्लेस कर दें|करें|कर दो|कर दीजिए|कर दें|कन्फर्म करें|कंफर्म करें|कन्फर्म कर दें|कंफर्म कर दें|पक्का करें)$/,

    // Hindi: order confirmation with quantity
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल)\s*(एक|दो|तीन|चार|पाँच)?\s*प्लेटों?\s*(का|की|के)\s*ऑर्डर\s*(प्लेस|कन्फर्म|कंफर्म)\s*(करें|कर दीजिए|कर दें|कर दो)$/,

    // Hindi: order confirmation with "इस ऑर्डर"
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल)\s*(इस\s*)?ऑर्डर\s*(को\s*)?(प्लेस|कन्फर्म|कंफर्म)\s*(करें|कर दीजिए|कर दें|कर दो)$/,

    // Hindi: explicit permission
    /^(हाँ|जी|जी हाँ),?\s*(मैं\s*)?(इस\s*)?ऑर्डर\s*(प्लेस करने की अनुमति देता हूँ|प्लेस करने की पुष्टि करता हूँ)$/,

    // Hindi: conversational confirmation
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल),?\s*(कृपया\s*)?(ऑर्डर कर दीजिए|ऑर्डर कर दें|ऑर्डर कर दो|ऑर्डर प्लेस कर दीजिए)$/,

    // Hindi: conversational confirmation with quantity
    /^(हाँ|जी|जी हाँ|ठीक है|बिल्कुल)\s*(कृपया\s*)?(एक|दो|तीन|चार|पाँच)?\s*प्लेटों?\s*ऑर्डर\s*प्लेस\s*(करें|कर दीजिए|कर दें|कर दो)$/,

    // Hindi: short confirmation command
    /^(ऑर्डर कन्फर्म करें|ऑर्डर कंफर्म करें|ऑर्डर प्लेस करें)$/,

  ];

  const matchedPattern = approvalPatterns.find(
    (pattern) => pattern.test(text),
  );

  if (matchedPattern) {
    console.log("[APPROVAL MATCH]", {
      intent: "approve",
      normalizedMessage: text,
      matchedPattern: matchedPattern.toString(),
    });

    return "approve";
  }

  console.log("[APPROVAL NO MATCH]", {
    normalizedMessage: text,
    availableLanguage: detectMessageLanguage(message),
  });

  return "none";
};

// --------------------------------------------------
// AUTHENTICATED USER PROFILE
// --------------------------------------------------

const getAuthenticatedUserProfile = async (
  authToken: string,
): Promise<UserProfile> => {
  const endpoint = new URL(
    "/api/v1/auth/me",
    env.COMMERCE_API_URL,
  );

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(
      `Unable to retrieve user profile. Commerce API returned ${response.status}.`,
    );
  }

  const responseBody: unknown = await response.json();

  const parsed = currentUserResponseSchema.safeParse(responseBody);

  if (!parsed.success) {
    throw new Error(
      "Commerce API returned an invalid user profile response.",
    );
  }

  return parsed.data.data.profile;
};

// --------------------------------------------------
// CONTEXT NODE
// --------------------------------------------------

export const contextNode = async (
  state: GenieGraphState,
): Promise<Partial<GenieGraphState>> => {
  const language = getConversationLanguage(
    state.userMessage,
    state.history,
  );

  try {
    const userProfile = await getAuthenticatedUserProfile(
      state.authToken,
    );

    const pending = await getPendingOrderConfirmation(
      state.userId,
      state.conversationId,
    );

    console.log("[CONTEXT NODE]", {
      userId: state.userId,
      conversationId: state.conversationId,
      language,
      pendingConfirmationExists: Boolean(pending),
    });

    if (!pending) {
      return {
        language,
        userProfile,
        pendingConfirmation: null,
        requiresApproval: false,
        error: null,
      };
    }

    const intent = detectApprovalIntent(state.userMessage);

    console.log("[APPROVAL DEBUG]", {
      originalMessage: state.userMessage,
      detectedLanguage: language,
      detectedIntent: intent,
      pendingConfirmationExists: true,
      standardApproved: pending.standardApproved,
      requiresHighValueApproval:
        pending.requiresHighValueApproval,
      highValueApproved: pending.highValueApproved,
    });

    if (intent === "reject") {
      await clearPendingOrderConfirmation(
        state.userId,
        state.conversationId,
      );

      console.log("[APPROVAL REJECTED]", {
        message: "Pending confirmation cleared.",
      });

      return {
        language,
        userProfile,
        pendingConfirmation: null,
        requiresApproval: false,
        error: null,
      };
    }

    const confirmation: PendingConfirmation = {
      confirmationId: pending.confirmationId,
      expiresAt: pending.expiresAt.toISOString(),
      standardApproved: pending.standardApproved,
      requiresHighValueApproval:
        pending.requiresHighValueApproval,
      highValueApproved: pending.highValueApproved,
    };

    if (intent === "approve") {
      if (!confirmation.standardApproved) {
        confirmation.standardApproved = true;
      } else if (
        confirmation.requiresHighValueApproval &&
        !confirmation.highValueApproved
      ) {
        confirmation.highValueApproved = true;
      }

      await savePendingOrderConfirmation(
        state.userId,
        state.conversationId,
        {
          confirmationId: confirmation.confirmationId,
          expiresAt: new Date(confirmation.expiresAt),
          standardApproved: confirmation.standardApproved,
          requiresHighValueApproval:
            confirmation.requiresHighValueApproval,
          highValueApproved:
            confirmation.highValueApproved,
        },
      );

      console.log("[APPROVAL UPDATED]", {
        confirmationId: confirmation.confirmationId,
        standardApproved: confirmation.standardApproved,
        requiresHighValueApproval:
          confirmation.requiresHighValueApproval,
        highValueApproved: confirmation.highValueApproved,
      });
    }

    const requiresApproval =
      !confirmation.standardApproved ||
      (confirmation.requiresHighValueApproval &&
        !confirmation.highValueApproved);

    console.log("[APPROVAL FINAL STATE]", {
      standardApproved: confirmation.standardApproved,
      requiresHighValueApproval:
        confirmation.requiresHighValueApproval,
      highValueApproved: confirmation.highValueApproved,
      requiresApproval,
    });

    return {
      language,
      userProfile,
      pendingConfirmation: confirmation,
      requiresApproval,
      error: null,
    };
  } catch (error) {
    console.error(
      "[CONTEXT NODE ERROR]",
      error instanceof Error ? error.stack : error,
    );

    return {
      language,
      error:
        error instanceof Error
          ? error.message
          : "Unable to load user context.",
      assistantResponse:
        "I couldn't retrieve your account information. Please try again.",
      isComplete: true,
    };
  }
};
