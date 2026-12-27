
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


const detectApprovalIntent = (
  message: string,
): ApprovalIntent => {
  const text = message
    .trim()
    .toLowerCase()
    .replace(/[.!?।]+$/g, "")
    .replace(/\s+/g, " ")
    // Normalize common Hindi/Hinglish spelling variations.
    .replace(/हां/g, "हाँ")
    .replace(/नही/g, "नहीं")
    .replace(/आर्डर/g, "ऑर्डर");

  const rejectionPatterns = [
    /^(no|nope|cancel|reject|don't place|do not place|not now|stop)$/,
    /^(nahi|nahin|mat karo|cancel karo|order mat karo|nahi chahiye)$/,
    /^(नहीं|मत करो|रद्द करो|ऑर्डर मत करो)$/,
  ];

  if (rejectionPatterns.some((pattern) => pattern.test(text))) {
    return "reject";
  }

  const approvalPatterns = [
  // English
  /^(yes|yeah|yep|sure|okay|ok|confirm|confirmed|approve|approved|proceed|go ahead|do it)$/,
  /^(confirm order|confirm the order|place order|place the order|approve order|approve the order|submit order|submit the order)$/,
  /^(yes|yeah|yep|sure|okay|ok),?\s+(please\s+)?(place|confirm|submit|proceed with)\s+(the\s+)?order$/,
  /^(yes|yeah|yep|sure),?\s+i\s+(approve|confirm|accept)\s+(the\s+)?order$/,
  /^(everything is good|everything looks good|everything is fine|all good),?\s*(please\s+)?(place|confirm|submit)\s+(the\s+)?order$/,

  // Hinglish
  /^(haan|han|ha|kar do|kardo|confirm karo|order kar do|theek hai|thik hai)$/,
  /^(haan|han|ha),?\s+(order|place order|order place kar do)$/,
  /^(haan|han|ha),?\s+(please\s+)?(order confirm|order place|order kar do|confirm order)$/,
  /^(haan|han|ha),?\s*(please\s*)?(order\s*)?(place\s+kar\s+do|kar\s+do|kar\s+dena|confirm\s+kar\s+do)$/,

  // Hindi: standalone confirmations
  /^(हाँ|जी हाँ|ठीक है|कर दो|ऑर्डर कर दो|पुष्टि करता हूँ|पुष्टि करें)$/,

  // Hindi: explicit order approval
  /^(हाँ|जी हाँ|जी),?\s*(कृपया\s*)?(ऑर्डर\s*)?(प्लेस करें|करें|कर दो|कर दीजिए|कर दीजिये|कर दें|पक्का करें)$/,

  // Hindi: explicit order approval without initial "हाँ"
  /^(ऑर्डर\s*)?(प्लेस करें|कर दो|कर दीजिए|कर दीजिये|कर दें|पक्का करें)$/,
  // Hindi: confirmation with price and complete sentences
 /^(हाँ|जी हाँ|जी),?\s*(कृपया\s*)?(₹\s*[\d,]+(?:\.\d{1,2})?\s*(में\s*)?)?(मेरा\s*)?ऑर्डर\s*(कन्फर्म|पक्का)\s*(करके\s*)?(प्लेस|कर)\s*(करें|कर दीजिए|कर दें|कर दो)$/,

 // Hindi: confirmation without price
 /^(हाँ|जी हाँ|जी),?\s*(कृपया\s*)?(मेरा\s*)?ऑर्डर\s*(कन्फर्म|पक्का)\s*(करके\s*)?(प्लेस|कर)\s*(करें|कर दीजिए|कर दें|कर दो)$/,

 // Hindi: shorter explicit confirmations
 /^(हाँ|जी हाँ|जी),?\s*(कृपया\s*)?(ऑर्डर\s*)?(प्लेस करें|कर दीजिए|कर दें|कर दो)$/,
];

  if (approvalPatterns.some((pattern) => pattern.test(text))) {
    return "approve";
  }

  return "none";
};


/**
 * Retrieves the authenticated user's profile from Commerce API.
 * The Bearer token is forwarded without exposing it to the LLM.
 */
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

export const contextNode = async (
  state: GenieGraphState,
): Promise<Partial<GenieGraphState>> => {
  const language = getConversationLanguage(
    state.userMessage,
    state.history,
  );

  try {
    // Load the profile once when entering the graph.
    const userProfile = await getAuthenticatedUserProfile(
      state.authToken,
    );

    const pending = await getPendingOrderConfirmation(
      state.userId,
      state.conversationId,
    );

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
  pendingConfirmationExists: Boolean(pending),
  standardApproved: pending?.standardApproved,
  requiresHighValueApproval:
    pending?.requiresHighValueApproval,
  highValueApproved: pending?.highValueApproved,
});

    if (intent === "reject") {
      await clearPendingOrderConfirmation(
        state.userId,
        state.conversationId,
      );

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

      console.log("[APPROVAL DEBUG] Updated confirmation:", {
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

    return {
      language,
      userProfile,
      pendingConfirmation: confirmation,
      requiresApproval,
      error: null,
    };
  } catch (error) {
    console.error(
      "Context node failed:",
      error instanceof Error ? error.message : "Unknown error",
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
