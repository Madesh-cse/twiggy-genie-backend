import type { ConversationLanguage, ConversationMessage, GenieGraphState, PendingConfirmation,} from "../state.js";
import {getPendingOrderConfirmation,savePendingOrderConfirmation,clearPendingOrderConfirmation,} from "../../services/conversation.service.js";

type ApprovalIntent = "approve" | "reject" | "none";

export const detectMessageLanguage = ( message: string,): ConversationLanguage | null => {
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

export const getConversationLanguage = (message: string,history: ConversationMessage[],): ConversationLanguage => {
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

// Detect explicit approval or rejection.
// Approval is considered only when a pending confirmation exists.

const detectApprovalIntent = (
  message: string,
): ApprovalIntent => {
  const text = message
    .trim()
    .toLowerCase()
    .replace(/[.!?।]+$/g, "")
    .replace(/\s+/g, " ");

  const rejectionPatterns = [
    /^(no|nope|cancel|reject|don't place|do not place|not now|stop)$/,
    /^(nahi|nahin|mat karo|cancel karo|order mat karo|nahi chahiye)$/,
    /^(नहीं|नही|मत करो|रद्द करो|ऑर्डर मत करो)$/,
  ];

  if (rejectionPatterns.some((pattern) => pattern.test(text))) {
    return "reject";
  }

 const approvalPatterns = [
  /^(yes|yeah|yep|sure|okay|ok|confirm|confirmed|approve|approved|proceed|go ahead|do it)$/,
  /^(confirm order|confirm the order|place order|place the order|approve order|approve the order|submit order|submit the order)$/,
  /^(yes|yeah|yep|sure|okay|ok),?\s+(please\s+)?(place|confirm|submit|proceed with)\s+(the\s+)?order$/,
  /^(yes|yeah|yep|sure),?\s+i\s+(approve|confirm|accept)\s+(the\s+)?order$/,
  /^(haan|han|ha|kar do|kardo|confirm karo|order kar do|theek hai|thik hai)$/,
  /^(haan|han|ha),?\s+(order|place order|order place kar do)$/,
  /^(haan|han|ha),?\s+(please\s+)?(order confirm|order place|order kar do|confirm order)$/,
  /^(हाँ|हां|जी हाँ|ठीक है|कर दो|ऑर्डर कर दो|पुष्टि करता हूँ|पुष्टि करें)$/,
  /^(हाँ|हां|जी हाँ),?\s+(ऑर्डर पक्का करें|ऑर्डर कर दो|ऑर्डर प्लेस करें)$/,
];

  if (approvalPatterns.some((pattern) => pattern.test(text))) {
    return "approve";
  }

  return "none";
};


export const contextNode = async ( state: GenieGraphState,): Promise<Partial<GenieGraphState>> => {
  const language = getConversationLanguage(state.userMessage, state.history,);
  const pending = await getPendingOrderConfirmation( state.userId, state.conversationId, );
  if (!pending) {
    return {
      language,
      pendingConfirmation: null,
      requiresApproval: false,
      error: null,
    };
  }
  const intent = detectApprovalIntent(state.userMessage);
  console.log("========== APPROVAL DEBUG ==========");
console.log("User message:", state.userMessage);
console.log("Detected intent:", intent);
console.log("Stored confirmation:", pending);
console.log("====================================");

  if (intent === "reject") {
    await clearPendingOrderConfirmation(
      state.userId,
      state.conversationId,
    );
    return {
      language,
      pendingConfirmation: null,
      requiresApproval: false,
      error: null,
    };
  }

  const confirmation: PendingConfirmation = {
    confirmationId: pending.confirmationId,
    expiresAt: pending.expiresAt.toISOString(),
    standardApproved: pending.standardApproved,
    requiresHighValueApproval: pending.requiresHighValueApproval,
    highValueApproved: pending.highValueApproved,
  };
  console.log("Updated confirmation:", confirmation);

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
        highValueApproved: confirmation.highValueApproved,
      },
    );
  }

  const requiresApproval =
    !confirmation.standardApproved ||
    (confirmation.requiresHighValueApproval &&
      !confirmation.highValueApproved);

  return {
    language,
    pendingConfirmation: confirmation,
    requiresApproval,
    error: null,
  };
};
