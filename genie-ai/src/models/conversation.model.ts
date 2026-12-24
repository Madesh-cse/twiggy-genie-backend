
import { Schema, model, Types } from "mongoose";

export type MessageRole = "user" | "assistant";

export interface IPendingOrderConfirmation {
  confirmationId: string;
  expiresAt: Date;
  standardApproved: boolean;
  requiresHighValueApproval: boolean;
  highValueApproved: boolean;
}

interface IConversationMessage {
  role: MessageRole;
  content: string;
  createdAt: Date;
}

interface IConversation {
  user: Types.ObjectId;
  title: string;
  messages: IConversationMessage[];
  pendingOrderConfirmation?: IPendingOrderConfirmation | null;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IConversationMessage>(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const pendingOrderConfirmationSchema =
  new Schema<IPendingOrderConfirmation>(
    {
      confirmationId: {
        type: String,
        required: true,
      },
      expiresAt: {
        type: Date,
        required: true,
      },
      standardApproved: {
        type: Boolean,
        default: false,
      },
      requiresHighValueApproval: {
        type: Boolean,
        default: false,
      },
      highValueApproved: {
        type: Boolean,
        default: false,
      },
    },
    { _id: false },
  );

const conversationSchema = new Schema<IConversation>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: "New conversation",
      trim: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    pendingOrderConfirmation: {
      type: pendingOrderConfirmationSchema,
      default: null,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

conversationSchema.index({ user: 1, lastActivityAt: -1 });

const Conversation = model<IConversation>("Conversation",conversationSchema,);

export default Conversation;
