import { apiListRequest, apiRequest } from "./http-client";
import type {
  AssistantConversation,
  AssistantConversationDetail,
  AssistantConversationListParams,
  AssistantReply,
  AssistantService,
  SendAssistantMessagePayload,
} from "@/types";

function assistantPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/assistant${suffix}`;
}

export const assistantApiService: AssistantService = {
  listConversations(businessId, params?: AssistantConversationListParams) {
    return apiListRequest<AssistantConversation>(assistantPath(businessId, "/conversations"), {
      query: { page: params?.page, page_size: params?.page_size, search: params?.search },
    });
  },
  getConversation(businessId, conversationId) {
    return apiRequest<AssistantConversationDetail>(
      assistantPath(businessId, `/conversations/${encodeURIComponent(conversationId)}`),
    );
  },
  sendMessage(businessId, payload: SendAssistantMessagePayload) {
    return apiRequest<AssistantReply>(assistantPath(businessId, "/messages"), {
      method: "POST",
      body: payload,
    });
  },
  deleteConversation(businessId, conversationId) {
    return apiRequest<void>(
      assistantPath(businessId, `/conversations/${encodeURIComponent(conversationId)}`),
      { method: "DELETE" },
    );
  },
};
